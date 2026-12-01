import { NextRequest, NextResponse } from 'next/server';
import { verifyServerSession } from '@/lib/auth';
import { queryPlatform, withPlatformContext } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const session = await verifyServerSession(req);
    if (!session || !session.isPlatformAdmin || !session.mfaVerified) {
      return NextResponse.json({ error: 'Unauthorized: MFA-verified Platform Owner required' }, { status: 403 });
    }

    const query = `
      SELECT 
        o.id,
        o.name,
        o.slug,
        o.city,
        o.state,
        o.status,
        o.setup_completed,
        o.trial_ends_at,
        o.created_at,
        sp.name AS plan_name,
        sp.slug AS plan_slug,
        sp.resident_limit,
        ts.status AS subscription_status,
        ts.billing_interval,
        COALESCE((SELECT COUNT(*)::int FROM organization_memberships m WHERE m.organization_id = o.id AND m.status = 'active'), 0) AS user_count,
        COALESCE((SELECT COUNT(*)::int FROM residents r WHERE r.organization_id = o.id), 0) AS resident_count,
        COALESCE((SELECT COUNT(*)::int FROM branches b WHERE b.organization_id = o.id), 0) AS branch_count,
        COALESCE((SELECT SUM(d.file_size_bytes)::bigint FROM documents d WHERE d.organization_id = o.id), 0) AS storage_bytes
      FROM organizations o
      LEFT JOIN tenant_subscriptions ts ON o.id = ts.organization_id
      LEFT JOIN subscription_plans sp ON ts.plan_id = sp.id
      ORDER BY o.created_at DESC;
    `;
    const result = await queryPlatform(session, query);

    return NextResponse.json({ organizations: result.rows });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await verifyServerSession(req);
  if (!session || !session.isPlatformAdmin || !session.mfaVerified) {
    return NextResponse.json(
      { error: 'Forbidden: Only authorized SaaS governance endpoints are permitted.' },
      { status: 403 }
    );
  }
  return NextResponse.json(
    {
      error:
        'Manual NGO creation by Platform Owner is disabled. NGOs apply via /ngo-application, are verified via /platform/applications, and are auto-provisioned upon approval.',
    },
    { status: 403 }
  );
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await verifyServerSession(req);
    if (!session || !session.isPlatformAdmin || !session.mfaVerified) {
      return NextResponse.json({ error: 'Unauthorized: MFA-verified Platform Owner required' }, { status: 403 });
    }

    const body = await req.json();
    const { organizationId, status } = body;

    if (!organizationId || !['active', 'suspended', 'trial'].includes(status)) {
      return NextResponse.json(
        { error: 'Valid organizationId and governance status (active, suspended, trial) are required' },
        { status: 400 }
      );
    }

    await withPlatformContext(session, async (client) => {
      await client.query(
        `UPDATE organizations SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
        [status, organizationId]
      );

      const subStatus = status === 'suspended' ? 'suspended' : status === 'trial' ? 'trial' : 'active';
      await client.query('UPDATE tenant_subscriptions SET status = $1 WHERE organization_id = $2', [
        subStatus,
        organizationId,
      ]);

      await client.query(
        `
        INSERT INTO platform_audit_logs (actor_user_id, target_organization_id, action, resource_type, resource_id, details)
        VALUES ($1, $2, $3, 'organization', $4, $5::jsonb);
        `,
        [
          session.userId,
          organizationId,
          status === 'suspended' ? 'organization_suspended' : 'organization_activated',
          String(organizationId),
          JSON.stringify({ status }),
        ]
      );
    });

    return NextResponse.json({ success: true, message: `Workspace status updated to ${status}` });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
