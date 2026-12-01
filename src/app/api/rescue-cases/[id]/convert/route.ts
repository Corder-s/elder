import { NextRequest, NextResponse } from 'next/server';
import { withTenantContext } from '@/lib/db';
import { requireTenantPermission } from '@/lib/rbac';
import { logTenantAudit } from '@/lib/audit';
import { getClientMetadata } from '@/lib/security';
import { enforceResidentQuotaTx } from '@/lib/billing/quota-service';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authz = await requireTenantPermission(req, 'rescue:convert');
    if (!authz.authorized) return authz.errorResponse;
    const { session } = authz;

    if (!session.permissions.includes('resident:create')) {
      return NextResponse.json(
        { error: 'Forbidden: Missing resident:create permission for rescue conversion' },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const { fullName, roomNumber, bedCode, bedId } = body;
    const { ipAddress } = getClientMetadata(req);

    const result = await withTenantContext(session.activeOrgId!, async (client) => {
      // Lock rescue case row to prevent concurrent double conversion
      const caseRes = await client.query('SELECT * FROM rescue_cases WHERE id = $1 FOR UPDATE', [id]);
      if (caseRes.rows.length === 0) {
        return { status: 404, error: 'Rescue case not found' };
      }

      const rc = caseRes.rows[0];
      if (session.branchId && session.roleSlug !== 'admin' && rc.branch_id && rc.branch_id !== session.branchId) {
        return { status: 403, error: 'Forbidden: Outside your assigned branch' };
      }
      if (rc.admitted_resident_id || rc.status === 'admitted') {
        return { status: 409, error: 'Rescue case has already been converted to a resident admission' };
      }

      const quota = await enforceResidentQuotaTx(client, session.activeOrgId!);
      if (!quota.allowed) {
        return { status: 403, error: quota.errorMessage || 'Resident quota exceeded' };
      }

      const resNumQuery = await client.query(
        `SELECT COALESCE(MAX(SUBSTRING(resident_number FROM '[0-9]+')::integer), 0) + 1 AS next_num FROM residents`
      );
      const residentNumber = `RES-${String(resNumQuery.rows[0].next_num).padStart(3, '0')}`;

      let assignedRoom = roomNumber || null;
      let assignedBedCode = bedCode || null;
      if (bedId) {
        const bedCheck = await client.query(
          `SELECT bd.*, rm.room_number FROM beds bd JOIN rooms rm ON bd.room_id = rm.id WHERE bd.id = $1 FOR UPDATE OF bd`,
          [bedId]
        );
        if (bedCheck.rows.length === 0) return { status: 404, error: 'Selected bed not found' };
        if (bedCheck.rows[0].current_resident_id) return { status: 409, error: 'Selected bed is already occupied' };
        assignedRoom = bedCheck.rows[0].room_number;
        assignedBedCode = bedCheck.rows[0].bed_code;
      }

      const residentRes = await client.query(
        `
        INSERT INTO residents (
          organization_id, branch_id, resident_number, full_name, age_estimate, gender,
          resident_status, room_number, bed_code, primary_diagnosis, admitted_at
        ) VALUES ($1, $2, $3, $4, $5, $6, 'active', $7, $8, $9, CURRENT_TIMESTAMP)
        RETURNING *;
        `,
        [
          session.activeOrgId,
          rc.branch_id || session.branchId || null,
          residentNumber,
          (fullName || rc.person_identifier).trim(),
          rc.approximate_age || null,
          rc.gender,
          assignedRoom,
          assignedBedCode,
          rc.current_health_status || null,
        ]
      );
      const resident = residentRes.rows[0];

      if (bedId) {
        await client.query(`UPDATE beds SET current_resident_id = $1, status = 'occupied' WHERE id = $2`, [
          resident.id,
          bedId,
        ]);
      }

      const admNumQuery = await client.query(
        `SELECT COALESCE(MAX(SUBSTRING(admission_number FROM '[0-9]+')::integer), 0) + 1 AS next_num FROM admissions`
      );
      const admissionNumber = `ADM-${String(admNumQuery.rows[0].next_num).padStart(4, '0')}`;

      const admRes = await client.query(
        `
        INSERT INTO admissions (
          organization_id, branch_id, resident_id, admission_number, admission_type,
          approval_status, approved_by, approved_at, rescue_case_id, bed_id,
          admitted_by, room_number, bed_code, initial_condition_notes
        ) VALUES ($1, $2, $3, $4, 'rescue_conversion', 'approved', $5, CURRENT_TIMESTAMP, $6, $7, $5, $8, $9, $10)
        RETURNING *;
        `,
        [
          session.activeOrgId,
          rc.branch_id || session.branchId || null,
          resident.id,
          admissionNumber,
          session.userId,
          id,
          bedId || null,
          assignedRoom,
          assignedBedCode,
          rc.current_health_status || rc.notes || null,
        ]
      );

      await client.query(
        `INSERT INTO resident_lifecycle_events (organization_id, resident_id, previous_status, new_status, reason, changed_by)
         VALUES ($1, $2, NULL, 'active', 'Rescue conversion admission', $3)`,
        [session.activeOrgId, resident.id, session.userId]
      );

      await client.query(
        `UPDATE rescue_cases SET status = 'admitted', admitted_resident_id = $1 WHERE id = $2`,
        [resident.id, id]
      );

      await client.query(
        `UPDATE usage_records SET metric_value = metric_value + 1 WHERE organization_id = $1 AND metric_name = 'residents_count'`,
        [session.activeOrgId]
      );

      await logTenantAudit(client, {
        organizationId: session.activeOrgId!,
        actorId: session.userId,
        action: 'rescue_case_converted',
        entityName: 'rescue_cases',
        entityId: id,
        newData: { residentId: resident.id, admissionId: admRes.rows[0].id },
        ipAddress,
      });

      return { status: 201, resident, admission: admRes.rows[0] };
    });

    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json(
      { success: true, resident: result.resident, admission: result.admission },
      { status: 201 }
    );
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Conversion failed' }, { status: 500 });
  }
}
