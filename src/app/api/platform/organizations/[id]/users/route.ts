import { NextRequest, NextResponse } from 'next/server';
import { verifyServerSession } from '@/lib/auth';
import { withPlatformContext } from '@/lib/db';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Platform Governance Summary for a provisioned customer workspace.
 * Exposes ONLY aggregated telemetry and platform audit metadata — never NGO member PII or resident/medical records.
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await verifyServerSession(req);
    if (!session || !session.isPlatformAdmin || !session.mfaVerified) {
      return NextResponse.json({ error: 'Unauthorized: MFA-verified Platform Owner required' }, { status: 403 });
    }

    const { id } = await context.params;
    if (!UUID_REGEX.test(id)) {
      return NextResponse.json({ error: 'Invalid organization ID' }, { status: 400 });
    }

    const data = await withPlatformContext(session, async (client) => {
      const orgRes = await client.query(
        'SELECT id, name, slug, status, setup_completed, created_at FROM organizations WHERE id = $1',
        [id]
      );
      if (orgRes.rows.length === 0) return null;

      const countsRes = await client.query(
        `
        SELECT
          COALESCE((SELECT COUNT(*)::int FROM organization_memberships WHERE organization_id = $1 AND status = 'active'), 0) AS active_members,
          COALESCE((SELECT COUNT(*)::int FROM branches WHERE organization_id = $1), 0) AS branches_count,
          COALESCE((SELECT SUM(file_size_bytes)::bigint FROM documents WHERE organization_id = $1), 0) AS storage_bytes
        `,
        [id]
      );

      const auditRes = await client.query(
        `
        SELECT id, action, resource_type, created_at
        FROM platform_audit_logs
        WHERE target_organization_id = $1
        ORDER BY created_at DESC
        LIMIT 20;
        `,
        [id]
      );

      return {
        organization: orgRes.rows[0],
        summary: countsRes.rows[0],
        platformAuditLogs: auditRes.rows,
      };
    });

    if (!data) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
    }

    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to load workspace telemetry' }, { status: 500 });
  }
}
