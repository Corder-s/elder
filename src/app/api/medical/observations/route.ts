import { NextRequest, NextResponse } from 'next/server';
import { withTenantContext } from '@/lib/db';
import { requireTenantPermission, isFamilyRole, getFamilyResidentLinks } from '@/lib/rbac';
import { logTenantAudit } from '@/lib/audit';
import { getClientMetadata } from '@/lib/security';

export async function GET(req: NextRequest) {
  try {
    const authz = await requireTenantPermission(req, ['medical:vitals:read', 'medical:record:read', 'family:resident:view_own']);
    if (!authz.authorized) return authz.errorResponse;
    const { session } = authz;

    if (session.isPlatformAdmin) {
      return NextResponse.json({ error: 'Forbidden: Medical vitals are restricted from Platform Owners' }, { status: 403 });
    }

    const orgId = session.activeOrgId!;
    const residentId = new URL(req.url).searchParams.get('residentId');
    const familyMode = isFamilyRole(session.roleSlug);
    let allowedIds: string[] | null = null;
    if (familyMode) {
      const links = await getFamilyResidentLinks(orgId, session.userId);
      allowedIds = links.filter((l) => l.canViewRecords).map((l) => l.residentId);
      if (residentId && !allowedIds.includes(residentId)) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      if (allowedIds.length === 0) return NextResponse.json({ observations: [] });
    }

    const observations = await withTenantContext(orgId, async (client) => {
      const params: any[] = [];
      let where = 'WHERE 1=1';
      if (residentId) {
        params.push(residentId);
        where += ` AND mo.resident_id = $${params.length}`;
      }
      if (allowedIds) {
        params.push(allowedIds);
        where += ` AND mo.resident_id = ANY($${params.length}::uuid[])`;
      }
      if (session.branchId && session.roleSlug !== 'admin') {
        params.push(session.branchId);
        where += ` AND (r.branch_id = $${params.length} OR r.branch_id IS NULL)`;
      }
      const res = await client.query(
        `
        SELECT mo.*, r.full_name AS resident_name, r.resident_number, u.full_name AS recorded_by_name
        FROM medical_observations mo
        JOIN residents r ON mo.resident_id = r.id
        LEFT JOIN users u ON mo.recorded_by = u.id
        ${where}
        ORDER BY mo.recorded_at DESC
        LIMIT 100;
        `,
        params
      );
      return res.rows;
    });

    return NextResponse.json({ observations });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to load observations' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const authz = await requireTenantPermission(req, ['medical:vitals:create', 'medical:record:write']);
    if (!authz.authorized) return authz.errorResponse;
    const { session } = authz;

    if (session.isPlatformAdmin) {
      return NextResponse.json({ error: 'Forbidden for Platform Owners' }, { status: 403 });
    }

    const body = await req.json();
    const {
      residentId,
      bloodPressureSystolic,
      bloodPressureDiastolic,
      pulseRate,
      bloodGlucose,
      spo2Percentage,
      temperatureF,
      weightKg,
      notes,
    } = body;

    if (!residentId) {
      return NextResponse.json({ error: 'residentId is required' }, { status: 400 });
    }

    const { ipAddress } = getClientMetadata(req);

    const created = await withTenantContext(session.activeOrgId!, async (client) => {
      const resCheck = await client.query(
        'SELECT id, branch_id, full_name FROM residents WHERE id = $1 AND is_deleted = false',
        [residentId]
      );
      if (resCheck.rows.length === 0) return { status: 404, error: 'Resident not found' };
      const resRow = resCheck.rows[0];
      if (session.branchId && session.roleSlug !== 'admin' && resRow.branch_id && resRow.branch_id !== session.branchId) {
        return { status: 403, error: 'Forbidden: Outside your assigned branch' };
      }

      const ins = await client.query(
        `
        INSERT INTO medical_observations (
          organization_id, resident_id, recorded_by,
          blood_pressure_systolic, blood_pressure_diastolic, pulse_rate,
          blood_glucose, spo2_percentage, temperature_f, weight_kg, notes
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        RETURNING *;
        `,
        [
          session.activeOrgId,
          residentId,
          session.userId,
          bloodPressureSystolic ?? null,
          bloodPressureDiastolic ?? null,
          pulseRate ?? null,
          bloodGlucose ?? null,
          spo2Percentage ?? null,
          temperatureF ?? null,
          weightKg ?? null,
          notes || null,
        ]
      );

      // Clinical escalation notification for abnormal vitals
      const isAbnormal =
        (spo2Percentage && Number(spo2Percentage) < 90) ||
        (temperatureF && Number(temperatureF) >= 101.5) ||
        (bloodPressureSystolic && Number(bloodPressureSystolic) >= 180);

      if (isAbnormal) {
        await client.query(
          `
          INSERT INTO tasks (
            organization_id, branch_id, resident_id, created_by, title, description,
            priority, status, task_category, dedupe_key
          )
          VALUES ($1, $2, $3, $4, $5, $6, 'high', 'pending', 'medication_alert', $7)
          ON CONFLICT (organization_id, dedupe_key) WHERE dedupe_key IS NOT NULL DO NOTHING;
          `,
          [
            session.activeOrgId,
            resRow.branch_id || null,
            residentId,
            session.userId,
            `Clinical Escalation: Abnormal Vitals (${resRow.full_name})`,
            `SpO2: ${spo2Percentage ?? '-'}%, Temp: ${temperatureF ?? '-'}F, BP: ${bloodPressureSystolic ?? '-'}/${bloodPressureDiastolic ?? '-'}. Doctor review required.`,
            `vitalalert:${ins.rows[0].id}`,
          ]
        );
      }

      await logTenantAudit(client, {
        organizationId: session.activeOrgId!,
        actorId: session.userId,
        action: 'nursing_vitals_recorded',
        entityName: 'medical_observations',
        entityId: ins.rows[0].id,
        newData: { residentId, isAbnormal },
        ipAddress,
      });

      return { status: 201, observation: ins.rows[0], clinicalEscalationCreated: Boolean(isAbnormal) };
    });

    if ('error' in created) return NextResponse.json({ error: created.error }, { status: created.status });
    return NextResponse.json({ success: true, ...created }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to record vitals' }, { status: 500 });
  }
}
