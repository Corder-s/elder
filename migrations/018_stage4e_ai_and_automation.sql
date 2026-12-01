-- =============================================================================
-- Migration 018: Stage 4E AI Intelligence & Smart Workflow Automation
-- Safe, additive-only migration; preserves all previous data and FORCE RLS
-- =============================================================================

BEGIN;

-- 1. Central AI Usage, Latency, Cost & Retry Telemetry (Tenant-Isolated)
CREATE TABLE IF NOT EXISTS ai_usage_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    feature_type VARCHAR(64) NOT NULL, -- 'ocr', 'extraction', 'assistant', 'report_summary', 'translation', 'transcription', 'search'
    provider_name VARCHAR(64) NOT NULL DEFAULT 'builtin_deterministic',
    model_name VARCHAR(100) NOT NULL DEFAULT 'deterministic-v2',
    prompt_version VARCHAR(32) NOT NULL DEFAULT '1.0',
    status VARCHAR(32) NOT NULL DEFAULT 'success', -- 'success', 'fallback', 'timeout', 'failed', 'blocked'
    input_tokens INTEGER NOT NULL DEFAULT 0,
    output_tokens INTEGER NOT NULL DEFAULT 0,
    estimated_cost_usd NUMERIC(10, 6) NOT NULL DEFAULT 0,
    latency_ms INTEGER NOT NULL DEFAULT 0,
    retry_count INTEGER NOT NULL DEFAULT 0,
    error_code VARCHAR(80),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ai_usage_org_created
    ON ai_usage_logs(organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_usage_org_feature_month
    ON ai_usage_logs(organization_id, feature_type, created_at DESC);

-- 2. AI Assistant Metadata & Intent Audit Log (Strict Privacy: no raw sensitive answers stored)
CREATE TABLE IF NOT EXISTS ai_assistant_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_slug VARCHAR(64) NOT NULL,
    intent VARCHAR(80) NOT NULL,
    language VARCHAR(16) NOT NULL DEFAULT 'en',
    status VARCHAR(32) NOT NULL DEFAULT 'answered', -- 'answered', 'denied', 'unavailable', 'blocked'
    sources_count INTEGER NOT NULL DEFAULT 0,
    prompt_version VARCHAR(32) NOT NULL DEFAULT 'assistant-v1',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ai_assistant_org_created
    ON ai_assistant_logs(organization_id, created_at DESC);

-- 3. Extend Extraction Results with Multilingual & Prompt Versioning Metadata
ALTER TABLE document_extraction_results
    ADD COLUMN IF NOT EXISTS detected_language VARCHAR(32),
    ADD COLUMN IF NOT EXISTS prompt_version VARCHAR(32) DEFAULT 'doc-extract-v2',
    ADD COLUMN IF NOT EXISTS translated_summary_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS uncertainty_flags JSONB NOT NULL DEFAULT '[]'::jsonb;

-- 4. Optional Traceability Link from Expenses & Drafts back to Source Documents
ALTER TABLE expenses
    ADD COLUMN IF NOT EXISTS source_draft_id UUID REFERENCES generated_form_drafts(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS receipt_document_id UUID REFERENCES documents(id) ON DELETE SET NULL;

-- 5. Enable Fail-Closed FORCE RLS on all Stage 4E tenant tables
DO $$
DECLARE
    tbl TEXT;
    tables TEXT[] := ARRAY['ai_usage_logs', 'ai_assistant_logs'];
BEGIN
    FOREACH tbl IN ARRAY tables LOOP
        EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', tbl);
        EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY;', tbl);
        EXECUTE format('DROP POLICY IF EXISTS tenant_isolation_policy ON %I;', tbl);
        EXECUTE format(
            'CREATE POLICY tenant_isolation_policy ON %I
             FOR ALL
             USING (organization_id = NULLIF(current_setting(''app.current_organization_id'', true), '''')::uuid)
             WITH CHECK (organization_id = NULLIF(current_setting(''app.current_organization_id'', true), '''')::uuid);',
            tbl
        );
        EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON %I TO eldercare_app;', tbl);
    END LOOP;
END $$;

-- Allow MFA-verified Platform Owners to aggregate non-content AI telemetry metadata ONLY
DROP POLICY IF EXISTS platform_ai_metadata_policy ON ai_usage_logs;
CREATE POLICY platform_ai_metadata_policy ON ai_usage_logs
    FOR SELECT
    USING (NULLIF(current_setting('app.is_platform_admin', true), '') = 'true');

COMMIT;
