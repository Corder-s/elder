BEGIN;

ALTER TABLE expenses
    DROP COLUMN IF EXISTS source_draft_id,
    DROP COLUMN IF EXISTS receipt_document_id;

ALTER TABLE document_extraction_results
    DROP COLUMN IF EXISTS detected_language,
    DROP COLUMN IF EXISTS prompt_version,
    DROP COLUMN IF EXISTS translated_summary_json,
    DROP COLUMN IF EXISTS uncertainty_flags;

DROP POLICY IF EXISTS platform_ai_metadata_policy ON ai_usage_logs;
DROP TABLE IF EXISTS ai_assistant_logs;
DROP TABLE IF EXISTS ai_usage_logs;

COMMIT;
