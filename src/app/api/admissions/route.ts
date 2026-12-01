import { NextRequest, NextResponse } from 'next/server';
import { withTenantContext } from '@/lib/db';
import { requireTenantPermission, isFamilyRole, getFamilyResidentLinks } from '@/lib/rbac';
import { logTenantAudit } from '@/lib/audit';
import { getClientMetadata } from '@/lib/security';
import { enforceResidentQuotaTx } from '@/lib/billing/quota-service';

export async function GET(req: NextRequest) {
  try {
    const authz = await requireTenantPermission(req, ['resident:read', 'family:resident:view_own']);
    if (!authz.authorized) return authz.errorResponse;
    const { session } = authz;

    const orgId = session.activeOrgId!;
    const familyMode = isFamilyRole(session.roleSlug);
    let linkedIds: string[] | null = null;

    if (familyMode) {
      const links = await getFamilyResidentLinks(orgId, session.userId);
      linkedIds = links.map((l) => l.residentId);
      if (linkedIds.length === 0) {
        return NextResponse.json({ admissions: [] });
      }
    }

    const admissions = await withTenantContext(orgId, async (client) => {
      const params: any[] = [];
      let whereClause = 'WHERE 1=1';

      if (linkedIds) {
        params.push(linkedIds);
        whereClause += ` AND a.resident_id = ANY($${params.length}::uuid[])`;
      }

      if (session.branchId && session.roleSlug !== 'admin') {
        params.push(session.branchId);
        whereClause += ` AND (a.branch_id = $${params.length} OR a.branch_id IS NULL)`;
      }

      const res = await client.query(
        `
        SELECT 
          a.id,
          a.admission_number,
          a.admission_type,
          a.approval_status,
          a.admitted_at,
          a.approved_at,
          a.room_number,
          a.bed_code,
          a.bed_id,
          a.rescue_case_id,
          a.initial_condition_notes,
          r.id AS resident_id,
          r.full_name AS resident_name,
          r.resident_number,
          r.resident_status,
          r.identity_status
        FROM admissions a
        JOIN residents r ON a.resident_id = r.id
        ${whereClause}
        ORDER BY a.admitted_at DESC;
      `,
        params
      );
      return res.rows;
    });

    return NextResponse.json({ admissions });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const authz = await requireTenantPermission(req, 'resident:create');
    if (!authz.authorized) return authz.errorResponse;
    const { session } = authz;
    const orgId = session.activeOrgId!;

    const body = await req.json();
    const {
      fullName,
      gender = 'Other',
      ageEstimate,
      identityStatus = 'verified',
      admissionType = 'direct',
      approvalMode = 'pending_review',
      initialConditionNotes,
      emergencyContact,
      primaryDiagnosis,
      rescueCaseId,
      bedId,
      branchId,
      idempotencyKey,
      confirmDuplicate = false,
      existingResidentId,
    } = body;

    if (!fullName && !existingResidentId) {
      return NextResponse.json({ error: 'Resident fullName (or placeholder identifier) is required' }, { status: 400 });
    }

    const validApproval = approvalMode === 'approved' ? 'approved' : 'pending_review';
    const cleanIdStatus = ['verified', 'approximate', 'unknown'].includes(String(identityStatus).toLowerCase())
      ? String(identityStatus).toLowerCase()
      : 'verified';
    const { ipAddress } = getClientMetadata(req);

    const result = await withTenantContext(orgId, async (client) => {
      // 1. Idempotency guard against retry duplicate admissions
      if (idempotencyKey && String(idempotencyKey).trim()) {
        const dup = await client.query(
          `
          SELECT a.*, r.resident_number, r.full_name AS resident_name, r.resident_status
          FROM admissions a
          JOIN residents r ON a.resident_id = r.id
          WHERE a.idempotency_key = $1
          `,
          [String(idempotencyKey).trim()]
        );
        if (dup.rows.length > 0) {
          return {
            status: 200,
            deduplicated: true,
            admission: dup.rows[0],
            residentId: dup.rows[0].resident_id,
          };
        }
      }

      // 2. Duplicate resident detection unless confirmed or linking explicit resident
      let residentId = existingResidentId || null;
      if (!residentId && !confirmDuplicate) {
        const dupRes = await client.query(
          `
          SELECT id, resident_number, full_name, gender, age_estimate, resident_status
          FROM residents
          WHERE is_deleted = false AND lower(full_name) = lower($1)
          LIMIT 3;
          `,
          [String(fullName).trim()]
        );
        if (dupRes.rows.length > 0) {
          return {
            status: 409,
            error: 'Potential duplicate resident detected. Pass confirmDuplicate=true or existingResidentId to proceed.',
            potentialDuplicates: dupRes.rows,
          };
        }
      }

      // 3. Optional bed lock & verification
      let assignedRoom: string | null = null;
      let assignedBedCode: string | null = null;
      let resolvedBranchId: string | null = branchId || session.branchId || null;

      if (bedId) {
        const bedRes = await client.query(
          `SELECT bd.*, rm.room_number, rm.branch_id FROM beds bd JOIN rooms rm ON bd.room_id = rm.id WHERE bd.id = $1 FOR UPDATE OF bd`,
          [bedId]
        );
        if (bedRes.rows.length === 0) return { status: 404, error: 'Target bed not found' };
        if (bedRes.rows[0].current_resident_id) {
          return { status: 409, error: 'Selected bed is already occupied' };
        }
        assignedRoom = bedRes.rows[0].room_number;
        assignedBedCode = bedRes.rows[0].bed_code;
        if (bedRes.rows[0].branch_id) resolvedBranchId = bedRes.rows[0].branch_id;
      }

      // 4. Create new resident if not linking existing
      if (!residentId) {
        const quota = await enforceResidentQuotaTx(client, orgId);
        if (!quota.allowed) {
          return { status: 403, error: quota.errorMessage || 'Resident quota exceeded' };
        }
        const numRes = await client.query(
          `SELECT COALESCE(MAX(SUBSTRING(resident_number FROM '[0-9]+')::integer), 0) + 1 AS next_num FROM residents`
        );
        const residentNumber = `RES-${String(numRes.rows[0].next_num).padStart(3, '0')}`;
        const initialResStatus = validApproval === 'approved' ? 'active' : 'admission_pending';

        const rIns = await client.query(
          `
          INSERT INTO residents (
            organization_id, branch_id, resident_number, full_name, age_estimate,
            date_of_birth_is_estimated, gender, identity_status, resident_status,
            room_number, bed_code, primary_diagnosis, emergency_contact, admitted_at
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, CURRENT_TIMESTAMP)
          RETURNING *;
          `,
          [
            orgId,
            resolvedBranchId,
            residentNumber,
            String(fullName).trim(),
            ageEstimate ? parseInt(String(ageEstimate), 10) || null : null,
            cleanIdStatus !== 'verified',
            gender,
            cleanIdStatus,
            initialResStatus,
            assignedRoom,
            assignedBedCode,
            primaryDiagnosis || null,
            emergencyContact || null,
          ]
        );
        residentId = rIns.rows[0].id;

        await client.query(
          `INSERT INTO resident_lifecycle_events (organization_id, resident_id, previous_status, new_status, reason, changed_by)
           VALUES ($1, $2, NULL, $3, $4, $5)`,
          [orgId, residentId, initialResStatus, `Intake (${admissionType})`, session.userId]
        );
      }

      if (bedId && validApproval === 'approved') {
        await client.query(
          `UPDATE beds SET current_resident_id = $1, status = 'occupied' WHERE id = $2`,
          [residentId, bedId]
        );
      }

      const admNumRes = await client.query(
        `SELECT COALESCE(MAX(SUBSTRING(admission_number FROM '[0-9]+')::integer), 0) + 1 AS next_num FROM admissions`
      );
      const admissionNumber = `ADM-${String(admNumRes.rows[0].next_num).padStart(4, '0')}`;

      const admIns = await client.query(
        `
        INSERT INTO admissions (
          organization_id, branch_id, resident_id, admission_number, admission_type,
          approval_status, approved_by, approved_at, idempotency_key, rescue_case_id, bed_id,
          admitted_by, room_number, bed_code, initial_condition_notes
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
        RETURNING *;
        `,
        [
          orgId,
          resolvedBranchId,
          residentId,
          admissionNumber,
          admissionType,
          validApproval,
          validApproval === 'approved' ? session.userId : null,
          validApproval === 'approved' ? new Date().toISOString() : null,
          idempotencyKey ? String(idempotencyKey).trim() : null,
          rescueCaseId || null,
          bedId || null,
          session.userId,
          assignedRoom,
          assignedBedCode,
          initialConditionNotes || null,
        ]
      );

      if (rescueCaseId) {
        await client.query(
          `UPDATE rescue_cases SET status = 'admitted', admitted_resident_id = $1 WHERE id = $2`,
          [residentId, rescueCaseId]
        );
      }

      await client.query(
        `UPDATE usage_records SET metric_value = (SELECT COUNT(*)::int FROM residents WHERE organization_id = $1 AND is_deleted = false AND resident_status IN ('active','temporarily_hospitalized','admitted')) WHERE organization_id = $1 AND metric_name = 'residents_count'`,
        [orgId]
      );

      await logTenantAudit(client, {
        organizationId: orgId,
        actorId: session.userId,
        action: 'admission_created',
        entityName: 'admissions',
        entityId: admIns.rows[0].id,
        newData: { residentId, approvalStatus: validApproval, bedId: bedId || null },
        ipAddress,
      });

      return { status: 201, deduplicated: false, admission: admIns.rows[0], residentId };
    });

    if ('error' in result) {
      return NextResponse.json(
        { error: result.error, potentialDuplicates: (result as any).potentialDuplicates },
        { status: result.status }
      );
    }
    return NextResponse.json({ success: true, ...result }, { status: result.status });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Admission creation failed' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const authz = await requireTenantPermission(req, 'resident:update');
    if (!authz.authorized) return authz.errorResponse;
    const { session } = authz;
    const orgId = session.activeOrgId!;

    const { admissionId, action, bedId, notes } = await req.json();
    if (!admissionId || !['approve', 'reject'].includes(action)) {
      return NextResponse.json({ error: 'admissionId and action (approve|reject) are required' }, { status: 400 });
    }

    const { ipAddress } = getClientMetadata(req);

    const result = await withTenantContext(orgId, async (client) => {
      const admRes = await client.query('SELECT * FROM admissions WHERE id = $1 FOR UPDATE', [admissionId]);
      if (admRes.rows.length === 0) return { status: 404, error: 'Admission not found' };
      const adm = admRes.rows[0];

      if (adm.approval_status === 'approved' && action === 'approve') {
        return { status: 200, alreadyApproved: true, admission: adm };
      }

      if (action === 'reject') {
        const rej = await client.query(
          `UPDATE admissions SET approval_status = 'rejected', initial_condition_notes = COALESCE($1, initial_condition_notes) WHERE id = $2 RETURNING *`,
          [notes || null, admissionId]
        );
        await client.query(
          `UPDATE residents SET resident_status = 'discharged', updated_at = CURRENT_TIMESTAMP WHERE id = $1 AND resident_status = 'admission_pending'`,
          [adm.resident_id]
        );
        return { status: 200, admission: rej.rows[0] };
      }

      // Approve admission + optionally allocate bed atomically
      const targetBedId = bedId || adm.bed_id || null;
      let roomNumber = adm.room_number;
      let bedCode = adm.bed_code;

      if (targetBedId) {
        const bedCheck = await client.query(
          `SELECT bd.*, rm.room_number FROM beds bd JOIN rooms rm ON bd.room_id = rm.id WHERE bd.id = $1 FOR UPDATE OF bd`,
          [targetBedId]
        );
        if (bedCheck.rows.length === 0) return { status: 404, error: 'Target bed not found' };
        if (bedCheck.rows[0].current_resident_id && bedCheck.rows[0].current_resident_id !== adm.resident_id) {
          return { status: 409, error: 'Selected bed is already occupied' };
        }
        roomNumber = bedCheck.rows[0].room_number;
        bedCode = bedCheck.rows[0].bed_code;
        await client.query(
          `UPDATE beds SET current_resident_id = $1, status = 'occupied' WHERE id = $2`,
          [adm.resident_id, targetBedId]
        );
      }

      const updAdm = await client.query(
        `
        UPDATE admissions
        SET approval_status = 'approved',
            approved_by = $1,
            approved_at = CURRENT_TIMESTAMP,
            bed_id = COALESCE($2, bed_id),
            room_number = COALESCE($3, room_number),
            bed_code = COALESCE($4, bed_code),
            initial_condition_notes = COALESCE($5, initial_condition_notes)
        WHERE id = $6
        RETURNING *;
        `,
        [session.userId, targetBedId, roomNumber, bedCode, notes || null, admissionId]
      );

      await client.query(
        `UPDATE residents SET resident_status = 'active', room_number = COALESCE($1, room_number), bed_code = COALESCE($2, bed_code), updated_at = CURRENT_TIMESTAMP WHERE id = $3`,
        [roomNumber, bedCode, adm.resident_id]
      );

      await client.query(
        `INSERT INTO resident_lifecycle_events (organization_id, resident_id, previous_status, new_status, reason, changed_by)
         VALUES ($1, $2, 'admission_pending', 'active', 'Admission approved', $3)`,
        [orgId, adm.resident_id, session.userId]
      );

      await logTenantAudit(client, {
        organizationId: orgId,
        actorId: session.userId,
        action: 'admission_approved',
        entityName: 'admissions',
        entityId: admissionId,
        newData: { residentId: adm.resident_id, bedId: targetBedId },
        ipAddress,
      });

      return { status: 200, admission: updAdm.rows[0] };
    });

    if ('error' in result) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ success: true, ...result });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update admission' }, { status: 500 });
  }
}
