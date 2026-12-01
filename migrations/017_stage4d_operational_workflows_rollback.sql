-- Rollback for Migration 017
DROP TABLE IF EXISTS resident_lifecycle_events;

ALTER TABLE daily_diary
  DROP COLUMN IF EXISTS entry_type,
  DROP COLUMN IF EXISTS resident_id;

DROP INDEX IF EXISTS idx_tasks_org_dedupe;
ALTER TABLE tasks
  DROP COLUMN IF EXISTS dedupe_key,
  DROP COLUMN IF EXISTS task_category,
  DROP COLUMN IF EXISTS resident_id;

DROP INDEX IF EXISTS idx_med_sched_org_resident;
DROP INDEX IF EXISTS idx_med_sched_org_key;
ALTER TABLE medication_schedules
  DROP COLUMN IF EXISTS schedule_key;

ALTER TABLE prescriptions
  DROP COLUMN IF EXISTS previous_prescription_id,
  DROP COLUMN IF EXISTS revision_number,
  DROP COLUMN IF EXISTS approved_at,
  DROP COLUMN IF EXISTS approved_by,
  DROP COLUMN IF EXISTS approval_status;

DROP INDEX IF EXISTS idx_admissions_org_idem;
ALTER TABLE admissions
  DROP COLUMN IF EXISTS bed_id,
  DROP COLUMN IF EXISTS rescue_case_id,
  DROP COLUMN IF EXISTS idempotency_key,
  DROP COLUMN IF EXISTS approved_at,
  DROP COLUMN IF EXISTS approved_by,
  DROP COLUMN IF EXISTS approval_status;
