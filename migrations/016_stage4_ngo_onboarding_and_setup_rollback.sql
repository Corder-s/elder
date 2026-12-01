-- Rollback for Migration 016
ALTER TABLE organizations
  DROP COLUMN IF EXISTS setup_completed_at,
  DROP COLUMN IF EXISTS setup_completed_steps,
  DROP COLUMN IF EXISTS setup_completed;

DROP TABLE IF EXISTS ngo_departments;
DROP TABLE IF EXISTS ngo_application_documents;
DROP TABLE IF EXISTS ngo_applications;
