import { NextRequest, NextResponse } from 'next/server';
import { withTenantContext } from '@/lib/db';
import { requireTenantPermission } from '@/lib/rbac';
import { logTenantAudit } from '@/lib/audit';
import { getClientMetadata } from '@/lib/security';
import {
  cancelFuturePendingSchedulesTx,
  createMissedMedicationAlertTx,
  generateMedicationSchedulesForPrescriptionTx,
} from '@/lib/workflow-automation';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const { actionType, status, notes, isActive, dosage, frequency, instructions } = body;
    const { ipAddress } = getClientMetadata(req);

    // 1. Administer / Miss / Refused scheduled dose
    if (actionType === 'administer_schedule') {
      const authz = await requireTenantPermission(req, 'medical:schedule:administer');
      if (!authz.authorized) return authz.errorResponse;
      const { session } = authz;

      if (session.isPlatformAdmin) {
        return NextResponse.json({ error: 'Forbidden for Platform Owners' }, { status: 403 });
      }

      if (!['administered', 'missed', 'refused'].includes(status)) {
        return NextResponse.json({ error: 'Status must be administered, missed, or refused' }, { status: 400 });
      }

      const result = await withTenantContext(session.activeOrgId!, async (client) => {
        const existing = await client.query(
          'SELECT * FROM medication_schedules WHERE id = $1 FOR UPDATE',
          [id]
        );
        if (existing.rows.length === 0) return { status: 404, error: 'Medication schedule not found' };

        if (existing.rows[0].status !== 'pending') {
          return {
            status: 409,
            error: `Dose already recorded as ${existing.rows[0].status}; duplicate administration prevented`,
          };
        }

        const res = await client.query(
          `
          UPDATE medication_schedules
          SET status = $1,
              administered_at = CURRENT_TIMESTAMP,
              administered_by = $2,
              notes = COALESCE($3, notes)
          WHERE id = $4
          RETURNING *;
          `,
          [status, session.userId, notes || null, id]
        );

        await logTenantAudit(client, {
          organizationId: session.activeOrgId!,
          actorId: session.userId,
          action: 'medication_dose_recorded',
          entityName: 'medication_schedules',
          entityId: id,
          newData: { status, residentId: res.rows[0].resident_id },
          ipAddress,
        });

        if (status === 'missed' || status === 'refused') {
          const rxMeta = await client.query('SELECT medicine_name FROM prescriptions WHERE id = $1', [
            res.rows[0].prescription_id,
          ]);
          const resMeta = await client.query('SELECT branch_id FROM residents WHERE id = $1', [
            res.rows[0].resident_id,
          ]);
          await createMissedMedicationAlertTx(client, {
            organizationId: session.activeOrgId!,
            branchId: resMeta.rows[0]?.branch_id || null,
            residentId: res.rows[0].resident_id,
            scheduleId: id,
            status: status as 'missed' | 'refused',
            medicineName: rxMeta.rows[0]?.medicine_name || null,
            recordedBy: session.userId,
          });
        }

        return { status: 200, schedule: res.rows[0] };
      });

      if ('error' in result) return NextResponse.json({ error: result.error }, { status: result.status });
      return NextResponse.json({ success: true, schedule: result.schedule });
    }

    // 2. Update / Activate / Deactivate Prescription (Doctor only)
    const authz = await requireTenantPermission(req, 'medical:prescription:create');
    if (!authz.authorized) return authz.errorResponse;
    const { session } = authz;

    if (session.isPlatformAdmin) {
      return NextResponse.json({ error: 'Forbidden for Platform Owners' }, { status: 403 });
    }

    const result = await withTenantContext(session.activeOrgId!, async (client) => {
      const existing = await client.query('SELECT * FROM prescriptions WHERE id = $1 FOR UPDATE', [id]);
      if (existing.rows.length === 0) return { status: 404, error: 'Prescription not found' };
      const oldRx = existing.rows[0];

      // Immutable revision workflow: supersede old prescription, cancel ONLY future pending schedules, preserve historical records
      if (actionType === 'revise_prescription') {
        await client.query(
          `UPDATE prescriptions SET is_active = false, approval_status = 'discontinued', updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
          [id]
        );
        const cancelled = await cancelFuturePendingSchedulesTx(client, id);

        const nextDosage = dosage || oldRx.dosage;
        const nextFreq = frequency || oldRx.frequency;
        const revIns = await client.query(
          `
          INSERT INTO prescriptions (
            organization_id, resident_id, prescribed_by, medicine_name, dosage,
            frequency, route, start_date, end_date, instructions, is_active,
            approval_status, approved_by, approved_at, revision_number, previous_prescription_id
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_DATE, $8, $9, true, 'approved', $3, CURRENT_TIMESTAMP, $10, $11)
          RETURNING *;
          `,
          [
            session.activeOrgId,
            oldRx.resident_id,
            session.userId,
            oldRx.medicine_name,
            nextDosage,
            nextFreq,
            oldRx.route,
            oldRx.end_date,
            instructions ?? oldRx.instructions,
            Number(oldRx.revision_number || 1) + 1,
            id,
          ]
        );
        const createdCount = await generateMedicationSchedulesForPrescriptionTx(client, {
          organizationId: session.activeOrgId!,
          prescriptionId: revIns.rows[0].id,
          residentId: oldRx.resident_id,
          frequency: nextFreq,
          startDate: new Date().toISOString().split('T')[0],
          days: 3,
        });

        await logTenantAudit(client, {
          organizationId: session.activeOrgId!,
          actorId: session.userId,
          action: 'prescription_revised',
          entityName: 'prescriptions',
          entityId: revIns.rows[0].id,
          oldData: { previousId: id, cancelledPendingSchedules: cancelled },
          newData: { revisionNumber: revIns.rows[0].revision_number, schedulesGenerated: createdCount },
          ipAddress,
        });

        return { status: 200, prescription: revIns.rows[0], schedulesGenerated: createdCount, cancelledPendingSchedules: cancelled };
      }

      const res = await client.query(
        `
        UPDATE prescriptions
        SET is_active = COALESCE($1, is_active),
            dosage = COALESCE($2, dosage),
            frequency = COALESCE($3, frequency),
            instructions = COALESCE($4, instructions),
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $5
        RETURNING *;
        `,
        [
          typeof isActive === 'boolean' ? isActive : null,
          dosage || null,
          frequency || null,
          instructions || null,
          id,
        ]
      );

      if (isActive === false) {
        await cancelFuturePendingSchedulesTx(client, id);
      }

      await logTenantAudit(client, {
        organizationId: session.activeOrgId!,
        actorId: session.userId,
        action: 'prescription_updated',
        entityName: 'prescriptions',
        entityId: id,
        oldData: { isActive: oldRx.is_active },
        newData: { isActive: res.rows[0].is_active },
        ipAddress,
      });

      return { status: 200, prescription: res.rows[0] };
    });

    if ('error' in result) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ success: true, ...result });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
