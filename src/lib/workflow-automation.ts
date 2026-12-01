/**
 * ElderCare OS — Idempotent Operational Workflow Automation Service
 * Runs inside caller's tenant-scoped database transaction (`withTenantContext`).
 * Safe to retry; never alters historical administration records.
 */

import type { PoolClient } from 'pg';

function getDailyHoursFromFrequency(frequency: string): number[] {
  const f = (frequency || '').toLowerCase();
  if (f.includes('thrice') || f.includes('3') || f.includes('tds') || f.includes('tid')) {
    return [8, 14, 20];
  }
  if (f.includes('twice') || f.includes('2') || f.includes('bd') || f.includes('bid')) {
    return [8, 20];
  }
  return [9];
}

export async function generateMedicationSchedulesForPrescriptionTx(
  client: PoolClient,
  params: {
    organizationId: string;
    prescriptionId: string;
    residentId: string;
    frequency: string;
    startDate?: string | Date | null;
    days?: number;
  }
): Promise<number> {
  const hours = getDailyHoursFromFrequency(params.frequency);
  const days = Math.min(7, Math.max(1, params.days ?? 3));
  const baseDate = params.startDate ? new Date(params.startDate) : new Date();
  if (Number.isNaN(baseDate.getTime())) {
    return 0;
  }

  let createdCount = 0;
  for (let d = 0; d < days; d++) {
    for (const hr of hours) {
      const slot = new Date(baseDate);
      slot.setUTCDate(slot.getUTCDate() + d);
      slot.setUTCHours(hr, 0, 0, 0);
      const dayIso = slot.toISOString().split('T')[0];
      const scheduleKey = `rx:${params.prescriptionId}:${dayIso}:h${hr}`;

      const ins = await client.query(
        `
        INSERT INTO medication_schedules (
          organization_id, prescription_id, resident_id, scheduled_for, status, schedule_key
        )
        VALUES ($1, $2, $3, $4, 'pending', $5)
        ON CONFLICT (organization_id, schedule_key) WHERE schedule_key IS NOT NULL
        DO NOTHING
        RETURNING id;
        `,
        [params.organizationId, params.prescriptionId, params.residentId, slot.toISOString(), scheduleKey]
      );
      if (ins.rows.length > 0) createdCount++;
    }
  }

  return createdCount;
}

export async function cancelFuturePendingSchedulesTx(
  client: PoolClient,
  prescriptionId: string
): Promise<number> {
  const res = await client.query(
    `
    UPDATE medication_schedules
    SET status = 'cancelled',
        notes = COALESCE(notes || ' | ', '') || 'Superseded by prescription revision'
    WHERE prescription_id = $1
      AND status = 'pending'
      AND scheduled_for >= CURRENT_TIMESTAMP
    RETURNING id;
    `,
    [prescriptionId]
  );
  return res.rows.length;
}

export async function createFollowUpReminderTx(
  client: PoolClient,
  params: {
    organizationId: string;
    branchId?: string | null;
    residentId: string;
    residentName?: string | null;
    medicalRecordId: string;
    diagnosis: string;
    followUpDate: string;
    createdBy: string;
  }
): Promise<void> {
  const dedupeKey = `followup:${params.medicalRecordId}`;
  const title = `Doctor Follow-up: ${params.residentName || 'Resident'} (${params.diagnosis.slice(0, 40)})`;
  await client.query(
    `
    INSERT INTO tasks (
      organization_id, branch_id, resident_id, created_by, title, description,
      priority, status, due_date, task_category, dedupe_key
    )
    VALUES ($1, $2, $3, $4, $5, $6, 'medium', 'pending', $7, 'follow_up', $8)
    ON CONFLICT (organization_id, dedupe_key) WHERE dedupe_key IS NOT NULL
    DO NOTHING;
    `,
    [
      params.organizationId,
      params.branchId || null,
      params.residentId,
      params.createdBy,
      title,
      `Scheduled follow-up consultation for diagnosis: ${params.diagnosis}`,
      params.followUpDate,
      dedupeKey,
    ]
  );
}

export async function createMissedMedicationAlertTx(
  client: PoolClient,
  params: {
    organizationId: string;
    branchId?: string | null;
    residentId: string;
    scheduleId: string;
    status: 'missed' | 'refused';
    medicineName?: string | null;
    recordedBy: string;
  }
): Promise<void> {
  const dedupeKey = `medalert:${params.scheduleId}`;
  const title = `Clinical Alert: Medication ${params.status.toUpperCase()} (${params.medicineName || 'Dose'})`;
  await client.query(
    `
    INSERT INTO tasks (
      organization_id, branch_id, resident_id, created_by, title, description,
      priority, status, due_date, task_category, dedupe_key
    )
    VALUES ($1, $2, $3, $4, $5, $6, 'high', 'pending', CURRENT_TIMESTAMP + INTERVAL '2 hours', 'medication_alert', $7)
    ON CONFLICT (organization_id, dedupe_key) WHERE dedupe_key IS NOT NULL
    DO NOTHING;
    `,
    [
      params.organizationId,
      params.branchId || null,
      params.residentId,
      params.recordedBy,
      title,
      `Resident dose status recorded as "${params.status}". Authorized clinical review required.`,
      dedupeKey,
    ]
  );
}

export async function handleResidentExitLifecycleTx(
  client: PoolClient,
  params: {
    organizationId: string;
    branchId?: string | null;
    residentId: string;
    residentName: string;
    previousStatus: string;
    newStatus: string;
    reason?: string | null;
    changedBy: string;
  }
): Promise<{ bedsReleased: number; schedulesCancelled: number }> {
  // 1. Atomically release occupied beds
  const releasedBeds = await client.query(
    `
    UPDATE beds
    SET current_resident_id = NULL,
        status = 'available'
    WHERE current_resident_id = $1
    RETURNING id;
    `,
    [params.residentId]
  );

  await client.query(
    `UPDATE residents SET room_number = NULL, bed_code = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
    [params.residentId]
  );

  // 2. Cancel future pending medication schedules (never altering historical administered/missed/refused records)
  const cancelledSched = await client.query(
    `
    UPDATE medication_schedules
    SET status = 'cancelled',
        notes = COALESCE(notes || ' | ', '') || $2
    WHERE resident_id = $1 AND status = 'pending'
    RETURNING id;
    `,
    [params.residentId, `Auto-cancelled on resident transition to ${params.newStatus}`]
  );

  // 3. Create exit / care review task (idempotent per transition day)
  const today = new Date().toISOString().split('T')[0];
  const dedupeKey = `exitreview:${params.residentId}:${params.newStatus}:${today}`;
  await client.query(
    `
    INSERT INTO tasks (
      organization_id, branch_id, resident_id, created_by, title, description,
      priority, status, task_category, dedupe_key
    )
    VALUES ($1, $2, $3, $4, $5, $6, 'medium', 'pending', 'discharge_review', $7)
    ON CONFLICT (organization_id, dedupe_key) WHERE dedupe_key IS NOT NULL
    DO NOTHING;
    `,
    [
      params.organizationId,
      params.branchId || null,
      params.residentId,
      params.changedBy,
      `Exit Review (${params.newStatus}): ${params.residentName}`,
      params.reason || `Review belongings, final clinical notes, and accommodation release after ${params.newStatus}.`,
      dedupeKey,
    ]
  );

  // 4. Refresh residents_count metric accurately
  await client.query(
    `
    UPDATE usage_records
    SET metric_value = (
      SELECT COUNT(*)::int FROM residents
      WHERE organization_id = $1 AND is_deleted = false
        AND resident_status IN ('active', 'temporarily_hospitalized', 'admitted')
    )
    WHERE organization_id = $1 AND metric_name = 'residents_count';
    `,
    [params.organizationId]
  );

  return {
    bedsReleased: releasedBeds.rows.length,
    schedulesCancelled: cancelledSched.rows.length,
  };
}
