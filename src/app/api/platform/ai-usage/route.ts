import { NextRequest, NextResponse } from 'next/server';
import { verifyServerSession } from '@/lib/auth';
import { withPlatformContext } from '@/lib/db';

/**
 * Platform Owner AI Usage, Cost & Service Health Telemetry (Metadata Only).
 * Strictly excludes all private NGO prompts, extracted document text, or assistant contents.
 */
export async function GET(req: NextRequest) {
  try {
    const session = await verifyServerSession(req);
    if (!session || !session.isPlatformAdmin || !session.mfaVerified) {
      return NextResponse.json(
        { error: 'Unauthorized: MFA-verified Platform Owner privilege required' },
        { status: 403 }
      );
    }

    const telemetry = await withPlatformContext(session, async (client) => {
      const [summaryRes, byOrgRes, byFeatureRes, docTelemetryRes] = await Promise.all([
        client.query(`
          SELECT
            COUNT(*)::int AS total_calls,
            COUNT(*) FILTER (WHERE status = 'success')::int AS success_calls,
            COUNT(*) FILTER (WHERE status = 'fallback')::int AS fallback_calls,
            COUNT(*) FILTER (WHERE status = 'timeout')::int AS timeout_calls,
            COUNT(*) FILTER (WHERE status IN ('failed', 'blocked'))::int AS blocked_or_failed,
            COALESCE(SUM(input_tokens + output_tokens), 0)::bigint AS total_tokens,
            COALESCE(SUM(estimated_cost_usd), 0)::numeric(12,6) AS total_estimated_cost_usd,
            COALESCE(AVG(latency_ms), 0)::int AS avg_latency_ms
          FROM ai_usage_logs
          WHERE created_at >= CURRENT_TIMESTAMP - INTERVAL '30 days'
        `),
        client.query(`
          SELECT
            o.id AS organization_id,
            o.name AS organization_name,
            COUNT(a.id)::int AS calls_30d,
            COALESCE(SUM(a.input_tokens + a.output_tokens), 0)::bigint AS tokens_30d,
            COALESCE(SUM(a.estimated_cost_usd), 0)::numeric(12,6) AS cost_usd_30d,
            COUNT(*) FILTER (WHERE a.status IN ('timeout', 'failed'))::int AS error_count
          FROM organizations o
          LEFT JOIN ai_usage_logs a
            ON a.organization_id = o.id AND a.created_at >= CURRENT_TIMESTAMP - INTERVAL '30 days'
          GROUP BY o.id, o.name
          ORDER BY calls_30d DESC, o.name ASC
          LIMIT 50
        `),
        client.query(`
          SELECT
            feature_type,
            provider_name,
            COUNT(*)::int AS calls,
            COALESCE(AVG(latency_ms), 0)::int AS avg_latency_ms,
            COALESCE(SUM(estimated_cost_usd), 0)::numeric(12,6) AS cost_usd
          FROM ai_usage_logs
          WHERE created_at >= CURRENT_TIMESTAMP - INTERVAL '30 days'
          GROUP BY feature_type, provider_name
          ORDER BY calls DESC
        `),
        client.query(`
          SELECT
            COUNT(*) FILTER (WHERE status = 'success')::int AS completed_jobs,
            COUNT(*) FILTER (WHERE status = 'blocked')::int AS flagged_jobs,
            COUNT(*) FILTER (WHERE status = 'failed')::int AS failed_jobs
          FROM ai_usage_logs
          WHERE feature_type IN ('ocr', 'extraction')
            AND created_at >= CURRENT_TIMESTAMP - INTERVAL '30 days'
        `),
      ]);

      return {
        summary30d: summaryRes.rows[0],
        organizationUsage: byOrgRes.rows,
        byFeature: byFeatureRes.rows,
        documentQueueHealth: docTelemetryRes.rows[0],
      };
    });

    return NextResponse.json({
      privacyMode: 'metadata_only_no_ngo_content',
      ...telemetry,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to load AI telemetry' }, { status: 500 });
  }
}
