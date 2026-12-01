BEGIN;

DROP INDEX IF EXISTS idx_residents_org_status_created;
DROP INDEX IF EXISTS idx_admissions_org_approval_admitted;
DROP INDEX IF EXISTS idx_tasks_org_status_due;
DROP INDEX IF EXISTS idx_med_sched_org_status_time;
DROP INDEX IF EXISTS idx_doc_jobs_org_status_lock;
DROP INDEX IF EXISTS idx_export_jobs_org_status_lock;

COMMIT;
