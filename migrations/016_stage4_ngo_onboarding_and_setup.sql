-- =============================================================================
-- Migration 016: Stage 4 Hybrid NGO Onboarding, Verification Docs, Departments & Setup Wizard
-- Additive, non-destructive migration preserving all existing data and FORCE RLS
-- =============================================================================

CREATE TABLE IF NOT EXISTS ngo_applications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  applicant_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ngo_name VARCHAR(255) NOT NULL,
  ngo_slug VARCHAR(100) NOT NULL,
  registration_number VARCHAR(100) NOT NULL,
  tax_exempt_80g_number VARCHAR(100),
  darpan_id VARCHAR(100),
  official_email VARCHAR(255) NOT NULL,
  official_phone VARCHAR(50) NOT NULL,
  address_line1 VARCHAR(255) NOT NULL,
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  postal_code VARCHAR(30),
  country VARCHAR(100) NOT NULL DEFAULT 'India',
  representative_name VARCHAR(255) NOT NULL,
  representative_designation VARCHAR(120),
  capacity_estimate INTEGER NOT NULL DEFAULT 30,
  status VARCHAR(40) NOT NULL DEFAULT 'submitted'
    CHECK (status IN ('submitted', 'under_review', 'info_requested', 'approved', 'rejected', 'provisioned')),
  reviewer_user_id UUID REFERENCES users(id),
  review_notes TEXT,
  requested_info_message TEXT,
  reviewed_at TIMESTAMPTZ,
  selected_plan_slug VARCHAR(50),
  provisioned_organization_id UUID UNIQUE REFERENCES organizations(id),
  provisioned_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Prevent duplicate active NGO applications by slug or registration number
CREATE UNIQUE INDEX IF NOT EXISTS idx_ngo_applications_active_slug
  ON ngo_applications (lower(ngo_slug))
  WHERE status IN ('submitted', 'under_review', 'info_requested', 'approved', 'provisioned');

CREATE UNIQUE INDEX IF NOT EXISTS idx_ngo_applications_active_reg
  ON ngo_applications (lower(registration_number))
  WHERE status <> 'rejected';

CREATE INDEX IF NOT EXISTS idx_ngo_applications_applicant
  ON ngo_applications (applicant_user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS ngo_application_documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  application_id UUID NOT NULL REFERENCES ngo_applications(id) ON DELETE CASCADE,
  uploaded_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  document_type VARCHAR(80) NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(120) NOT NULL,
  file_size_bytes INTEGER NOT NULL,
  sha256_checksum VARCHAR(64) NOT NULL,
  storage_key VARCHAR(512) NOT NULL,
  verification_status VARCHAR(30) NOT NULL DEFAULT 'pending'
    CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  verification_notes TEXT,
  verified_by UUID REFERENCES users(id),
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ngo_app_docs_app_id
  ON ngo_application_documents (application_id, created_at DESC);

-- Fail-closed FORCE RLS for applications & application verification documents
ALTER TABLE ngo_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE ngo_applications FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS ngo_applications_access_policy ON ngo_applications;
CREATE POLICY ngo_applications_access_policy ON ngo_applications
  FOR ALL
  USING (
    current_setting('app.is_platform_admin', true) = 'true'
    OR applicant_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
  )
  WITH CHECK (
    current_setting('app.is_platform_admin', true) = 'true'
    OR applicant_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
  );

ALTER TABLE ngo_application_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE ngo_application_documents FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS ngo_app_docs_access_policy ON ngo_application_documents;
CREATE POLICY ngo_app_docs_access_policy ON ngo_application_documents
  FOR ALL
  USING (
    current_setting('app.is_platform_admin', true) = 'true'
    OR uploaded_by = NULLIF(current_setting('app.current_user_id', true), '')::uuid
  )
  WITH CHECK (
    current_setting('app.is_platform_admin', true) = 'true'
    OR uploaded_by = NULLIF(current_setting('app.current_user_id', true), '')::uuid
  );

-- Tenant-scoped departments for NGO Workspace Setup Wizard
CREATE TABLE IF NOT EXISTS ngo_departments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  branch_id UUID REFERENCES branches(id) ON DELETE SET NULL,
  name VARCHAR(120) NOT NULL,
  code VARCHAR(40),
  description TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (organization_id, name)
);

ALTER TABLE ngo_departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE ngo_departments FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tenant_isolation_policy ON ngo_departments;
CREATE POLICY tenant_isolation_policy ON ngo_departments
  FOR ALL
  USING (organization_id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid);

-- Setup wizard completion tracking on organizations
ALTER TABLE organizations
  ADD COLUMN IF NOT EXISTS setup_completed BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS setup_completed_steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS setup_completed_at TIMESTAMPTZ;

GRANT SELECT, INSERT, UPDATE, DELETE ON ngo_applications TO eldercare_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ngo_application_documents TO eldercare_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ngo_departments TO eldercare_app;
GRANT SELECT, UPDATE ON organizations TO eldercare_app;
