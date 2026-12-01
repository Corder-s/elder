-- =============================================================================
-- Migration 019: Stage 4F Composite Performance Indexes
-- Additive, non-destructive index additions for hot multi-tenant queries
-- =============================================================================

BEGIN;

CREATE INDEX IF NOT EXISTS idx_residents_org_status_created
    ON residents(organization_id, resident_status, is_deleted, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_admissions_org_approval_admitted
    ON admissions(organization_id, approval_status, admitted_at DESC);

CREATE INDEX IF NOT EXISTS idx_tasks_org_status_due
    ON tasks(organization_id, status, due_date);

CREATE INDEX IF NOT EXISTS idx_med_sched_org_status_time
    ON medication_schedules(organization_id, status, scheduled_for);

CREATE INDEX IF NOT EXISTS idx_doc_jobs_org_status_lock
    ON document_processing_jobs(organization_id, status, locked_at);

CREATE INDEX IF NOT EXISTS idx_export_jobs_org_status_lock
    ON tenant_export_jobs(organization_id, status, locked_at);

COMMIT;
