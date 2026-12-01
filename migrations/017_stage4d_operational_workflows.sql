-- =============================================================================
-- Migration 017: Stage 4D Connected Operational Workflows & Idempotent Automation
-- Additive, non-destructive migration preserving all existing data and FORCE RLS
-- =============================================================================

-- 1. Direct & rescue admission approval, bed linking, and retry idempotency
ALTER TABLE admissions
  ADD COLUMN IF NOT EXISTS approval_status VARCHAR(30) NOT NULL DEFAULT 'approved',
  ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES users(id),
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(120),
  ADD COLUMN IF NOT EXISTS rescue_case_id UUID REFERENCES rescue_cases(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS bed_id UUID REFERENCES beds(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_admissions_org_idem
  ON admissions (organization_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

-- 2. Prescription approval & revision history
ALTER TABLE prescriptions
  ADD COLUMN IF NOT EXISTS approval_status VARCHAR(30) NOT NULL DEFAULT 'approved',
  ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES users(id),
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS revision_number INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS previous_prescription_id UUID REFERENCES prescriptions(id) ON DELETE SET NULL;

-- 3. Idempotent automated medication schedule generation
ALTER TABLE medication_schedules
  ADD COLUMN IF NOT EXISTS schedule_key VARCHAR(160);

CREATE UNIQUE INDEX IF NOT EXISTS idx_med_sched_org_key
  ON medication_schedules (organization_id, schedule_key)
  WHERE schedule_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_med_sched_org_resident
  ON medication_schedules (organization_id, resident_id, scheduled_for DESC);

-- 4. Automated tasks & clinical alerts with dedupe protection
ALTER TABLE tasks
  ADD COLUMN IF NOT EXISTS resident_id UUID REFERENCES residents(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS task_category VARCHAR(40) NOT NULL DEFAULT 'general',
  ADD COLUMN IF NOT EXISTS dedupe_key VARCHAR(160);

CREATE UNIQUE INDEX IF NOT EXISTS idx_tasks_org_dedupe
  ON tasks (organization_id, dedupe_key)
  WHERE dedupe_key IS NOT NULL;

-- 5. Daily diary resident linkage, shift handover, meals & incidents
ALTER TABLE daily_diary
  ADD COLUMN IF NOT EXISTS resident_id UUID REFERENCES residents(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS entry_type VARCHAR(40) NOT NULL DEFAULT 'shift_note';

-- 6. Resident lifecycle transitions log (tenant-isolated with FORCE RLS)
CREATE TABLE IF NOT EXISTS resident_lifecycle_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  resident_id UUID NOT NULL REFERENCES residents(id) ON DELETE CASCADE,
  previous_status VARCHAR(40),
  new_status VARCHAR(40) NOT NULL,
  reason TEXT,
  changed_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE resident_lifecycle_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE resident_lifecycle_events FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tenant_isolation_policy ON resident_lifecycle_events;
CREATE POLICY tenant_isolation_policy ON resident_lifecycle_events
  FOR ALL
  USING (organization_id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid);

GRANT SELECT, INSERT, UPDATE, DELETE ON resident_lifecycle_events TO eldercare_app;
