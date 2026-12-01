import { NextRequest, NextResponse } from 'next/server';
import { buildSessionPayload, setSessionCookie, signToken, verifyServerSession } from '@/lib/auth';
import { getDbPool } from '@/lib/db';
import { getClientMetadata } from '@/lib/security';
import { ProvisioningError, provisionWorkspaceFromApplication } from '@/lib/ngo-provisioning';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await verifyServerSession(req);
    if (!session) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    if (session.isPlatformAdmin) {
      return NextResponse.json(
        { error: 'Forbidden: Platform Owner cannot provision NGO workspaces on behalf of NGOs.' },
        { status: 403 }
      );
    }

    const { id: applicationId } = await context.params;
    let planSlug = 'starter';
    try {
      const body = await req.json();
      if (typeof body?.planSlug === 'string' && body.planSlug.trim()) {
        planSlug = body.planSlug.trim();
      }
    } catch {
      // default to starter trial
    }

    const { ipAddress } = getClientMetadata(req);

    const provResult = await provisionWorkspaceFromApplication({
      applicationId,
      actingUserId: session.userId,
      planSlug,
      ipAddress,
    });

    // Update current persistent session to scope into the newly provisioned NGO workspace
    if (session.sessionId) {
      const pool = getDbPool();
      await pool.query(
        `UPDATE user_sessions SET active_organization_id = $1, last_active_at = CURRENT_TIMESTAMP WHERE id = $2 AND user_id = $3 AND is_revoked = false`,
        [provResult.organizationId, session.sessionId, session.userId]
      );
    }

    const updatedPayload = await buildSessionPayload(session.userId, provResult.organizationId, {
      sessionId: session.sessionId,
      mfaVerified: false,
    });
    const newToken = await signToken(updatedPayload);

    const response = NextResponse.json({
      success: true,
      alreadyProvisioned: provResult.alreadyProvisioned,
      organizationId: provResult.organizationId,
      planSlug: provResult.planSlug,
      session: updatedPayload,
      redirectTo: '/setup',
    });

    setSessionCookie(response, newToken);
    return response;
  } catch (error: any) {
    if (error instanceof ProvisioningError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }
    console.error('NGO workspace provision error:', error);
    return NextResponse.json({ error: error.message || 'Workspace provisioning failed' }, { status: 500 });
  }
}
