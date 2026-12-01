import { NextRequest, NextResponse } from 'next/server';
import { withTenantContext } from '@/lib/db';
import { requireTenantPermission, isFamilyRole, getFamilyResidentLinks } from '@/lib/rbac';
import { logTenantAudit } from '@/lib/audit';
import { getClientMetadata } from '@/lib/security';
import { handleResidentExitLifecycleTx } from '@/lib/workflow-automation';

const LIFECYCLE_STATES = new Set([
  'admission_pending',
  'active',
  'temporarily_hospitalized',
  'transferred',
  'discharged',
  'reunited',
  'deceased',
]);

const EXIT_STATES = new Set(['discharged', 'transferred', 'reunited', 'deceased']);

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authz = await requireTenantPermission(req, ['resident:read', 'family:resident:view_own']);
    if (!authz.authorized) return authz.errorResponse;
    const { session } = authz;
    const orgId = session.activeOrgId!;
    const { id: residentId } = await context.params;

    const familyMode = isFamilyRole(session.roleSlug);
    let familyLink: any = null;
    if (familyMode) {
      const links = await getFamilyResidentLinks(orgId, session.userId);
      familyLink = links.find((l) => l.residentId === residentId);
      if (!familyLink) {
        return NextResponse.json({ error: 'Forbidden: Resident is not linked to your family account' }, { status: 403 });
      }
    }

    const canMedical = !session.isPlatformAdmin && (session.permissions.includes('medical:record:read') || Boolean(familyLink?.canViewRecords));
    const canPrescriptions = !session.isPlatformAdmin && (session.permissions.includes('medical:prescription:read') || Boolean(familyLink?.canViewRecords));
    const canVitals = !session.isPlatformAdmin && (session.permissions.includes('medical:vitals:read') || session.permissions.includes('medical:record:read'));
    const canDocuments = !session.isPlatformAdmin && (session.permissions.includes('document:read') || Boolean(familyLink?.canViewDocuments));
    const canVisitors = session.permissions.includes('visitor:read');
    const canDiary = session.permissions.includes('diary:read');
    const canTasks = session.permissions.includes('task:read');

    const profile = await withTenantContext(orgId, async (client) => {
      const resRow = await client.query(
        `
        SELECT r.*, b.name AS branch_name, bd.id AS bed_id, bd.bed_code AS active_bed_code
        FROM residents r
        LEFT JOIN branches b ON r.branch_id = b.id
        LEFT JOIN beds bd ON bd.current_resident_id = r.id
        WHERE r.id = $1 AND r.is_deleted = false
        `,
        [residentId]
      );
      if (resRow.rows.length === 0) return { status: 404, error: 'Resident not found in this organization' };
      const resident = resRow.rows[0];

      if (session.branchId && session.roleSlug !== 'admin' && resident.branch_id && resident.branch_id !== session.branchId) {
        return { status: 403, error: 'Forbidden: Resident is outside your assigned branch' };
      }

      const admissions = (
        await client.query(
          `SELECT a.*, u.full_name AS admitted_by_name FROM admissions a LEFT JOIN users u ON a.admitted_by = u.id WHERE a.resident_id = $1 ORDER BY a.admitted_at DESC`,
          [residentId]
        )
      ).rows;

      const lifecycleEvents = (
        await client.query(
          `SELECT e.*, u.full_name AS changed_by_name FROM resident_lifecycle_events e LEFT JOIN users u ON e.changed_by = u.id WHERE e.resident_id = $1 ORDER BY e.created_at DESC`,
          [residentId]
        )
      ).rows;

      const medicalRecords = canMedical
        ? (
            await client.query(
              `SELECT m.*, u.full_name AS doctor_name FROM medical_records m LEFT JOIN users u ON m.doctor_id = u.id WHERE m.resident_id = $1 ORDER BY m.record_date DESC, m.created_at DESC`,
              [residentId]
            )
          ).rows
        : null;

      const prescriptions = canPrescriptions
        ? (
            await client.query(
              `SELECT p.*, u.full_name AS prescriber_name FROM prescriptions p LEFT JOIN users u ON p.prescribed_by = u.id WHERE p.resident_id = $1 ORDER BY p.is_active DESC, p.created_at DESC`,
              [residentId]
            )
          ).rows
        : null;

      const medicationSchedules = canPrescriptions
        ? (
            await client.query(
              `SELECT ms.*, p.medicine_name, p.dosage, u.full_name AS administered_by_name FROM medication_schedules ms JOIN prescriptions p ON ms.prescription_id = p.id LEFT JOIN users u ON ms.administered_by = u.id WHERE ms.resident_id = $1 ORDER BY ms.scheduled_for DESC LIMIT 50`,
              [residentId]
            )
          ).rows
        : null;

      const nursingObservations = canVitals
        ? (
            await client.query(
              `SELECT mo.*, u.full_name AS recorded_by_name FROM medical_observations mo LEFT JOIN users u ON mo.recorded_by = u.id WHERE mo.resident_id = $1 ORDER BY mo.recorded_at DESC LIMIT 50`,
              [residentId]
            )
          ).rows
        : null;

      const documents = canDocuments
        ? (
            await client.query(
              `SELECT id, document_type, title, file_name, mime_type, file_size_bytes, is_confidential, created_at FROM documents WHERE resident_id = $1 ${
                session.roleSlug === 'staff' || session.roleSlug === 'volunteer' || familyMode
                  ? 'AND is_confidential = false'
                  : ''
              } ORDER BY created_at DESC`,
              [residentId]
            )
          ).rows
        : null;

      const visitors = canVisitors
        ? (
            await client.query(
              `SELECT v.id, v.visitor_id, v.resident_id, v.checked_in_at, v.checked_out_at, v.purpose,
                      vis.full_name AS visitor_name, vis.relationship
               FROM visits v
               JOIN visitors vis ON v.visitor_id = vis.id
               WHERE v.resident_id = $1
               ORDER BY v.checked_in_at DESC LIMIT 30`,
              [residentId]
            )
          ).rows
        : null;

      const activities = canDiary
        ? (
            await client.query(
              `SELECT d.*, u.full_name AS author_name FROM daily_diary d LEFT JOIN users u ON d.author_id = u.id WHERE d.resident_id = $1 ORDER BY d.entry_date DESC, d.created_at DESC LIMIT 30`,
              [residentId]
            )
          ).rows
        : null;

      const tasks = canTasks
        ? (
            await client.query(
              `SELECT * FROM tasks WHERE resident_id = $1 ORDER BY created_at DESC LIMIT 30`,
              [residentId]
            )
          ).rows
        : null;

      // Chronological authorized timeline
      const timeline: Array<{ type: string; title: string; detail?: string; at: string }> = [];
      for (const a of admissions) {
        timeline.push({
          type: 'admission',
          title: `Admission ${a.admission_number} (${a.approval_status})`,
          detail: a.room_number ? `Room ${a.room_number} • Bed ${a.bed_code || '-'}` : undefined,
          at: a.admitted_at,
        });
      }
      for (const le of lifecycleEvents) {
        timeline.push({
          type: 'lifecycle',
          title: `Status changed to ${le.new_status.replace(/_/g, ' ')}`,
          detail: le.reason || undefined,
          at: le.created_at,
        });
      }
      if (medicalRecords) {
        for (const m of medicalRecords) {
          timeline.push({
            type: 'medical',
            title: `Medical Consultation: ${m.diagnosis}`,
            detail: m.doctor_name ? `Dr. ${m.doctor_name}` : undefined,
            at: m.created_at,
          });
        }
      }
      if (medicationSchedules) {
        for (const ms of medicationSchedules.slice(0, 15)) {
          timeline.push({
            type: 'medication',
            title: `${ms.medicine_name} (${ms.status})`,
            at: ms.administered_at || ms.scheduled_for,
          });
        }
      }
      if (visitors) {
        for (const v of visitors.slice(0, 10)) {
          timeline.push({
            type: 'visitor',
            title: `Visitor: ${v.visitor_name}`,
            at: v.checked_in_at,
          });
        }
      }
      if (activities) {
        for (const act of activities.slice(0, 10)) {
          timeline.push({
            type: 'activity',
            title: `${act.entry_type}: ${act.content.slice(0, 80)}`,
            at: act.created_at,
          });
        }
      }
      timeline.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

      return {
        status: 200,
        resident,
        permissions: {
          canMedical,
          canPrescriptions,
          canVitals,
          canDocuments,
          canVisitors,
          canDiary,
          canTasks,
        },
        admissions,
        lifecycleEvents,
        medicalRecords,
        prescriptions,
        medicationSchedules,
        nursingObservations,
        documents,
        visitors,
        activities,
        tasks,
        timeline,
      };
    });

    if ('error' in profile) {
      return NextResponse.json({ error: profile.error }, { status: profile.status });
    }
    return NextResponse.json(profile);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to load resident profile' }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authz = await requireTenantPermission(req, 'resident:update');
    if (!authz.authorized) return authz.errorResponse;
    const { session } = authz;
    const orgId = session.activeOrgId!;
    const { id: residentId } = await context.params;

    const body = await req.json();
    const { residentStatus, reason, fullName, primaryDiagnosis, emergencyContact } = body;
    const { ipAddress } = getClientMetadata(req);

    if (residentStatus && !LIFECYCLE_STATES.has(residentStatus)) {
      return NextResponse.json({ error: `Invalid resident lifecycle status "${residentStatus}"` }, { status: 400 });
    }

    const result = await withTenantContext(orgId, async (client) => {
      const existing = await client.query(
        'SELECT * FROM residents WHERE id = $1 AND is_deleted = false FOR UPDATE',
        [residentId]
      );
      if (existing.rows.length === 0) return { status: 404, error: 'Resident not found in this organization' };
      const r = existing.rows[0];

      if (session.branchId && session.roleSlug !== 'admin' && r.branch_id && r.branch_id !== session.branchId) {
        return { status: 403, error: 'Forbidden: Resident is outside your assigned branch' };
      }

      if (r.resident_status === 'deceased' && residentStatus && residentStatus !== 'deceased') {
        return { status: 409, error: 'Cannot reactivate a resident record marked as deceased' };
      }

      const upd = await client.query(
        `
        UPDATE residents
        SET resident_status = COALESCE($1, resident_status),
            full_name = COALESCE($2, full_name),
            primary_diagnosis = COALESCE($3, primary_diagnosis),
            emergency_contact = COALESCE($4, emergency_contact),
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $5
        RETURNING *;
        `,
        [residentStatus || null, fullName || null, primaryDiagnosis ?? null, emergencyContact ?? null, residentId]
      );

      let automation: any = null;
      if (residentStatus && residentStatus !== r.resident_status) {
        await client.query(
          `INSERT INTO resident_lifecycle_events (organization_id, resident_id, previous_status, new_status, reason, changed_by)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [orgId, residentId, r.resident_status, residentStatus, reason || null, session.userId]
        );

        if (EXIT_STATES.has(residentStatus)) {
          automation = await handleResidentExitLifecycleTx(client, {
            organizationId: orgId,
            branchId: r.branch_id,
            residentId,
            residentName: upd.rows[0].full_name,
            previousStatus: r.resident_status,
            newStatus: residentStatus,
            reason,
            changedBy: session.userId,
          });
        }
      }

      await logTenantAudit(client, {
        organizationId: orgId,
        actorId: session.userId,
        action: 'resident_updated',
        entityName: 'residents',
        entityId: residentId,
        oldData: { resident_status: r.resident_status },
        newData: { resident_status: upd.rows[0].resident_status, automation },
        ipAddress,
      });

      return { status: 200, resident: upd.rows[0], automation };
    });

    if ('error' in result) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ success: true, ...result });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update resident lifecycle' }, { status: 500 });
  }
}
