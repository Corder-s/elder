import { NextRequest, NextResponse } from 'next/server';
import { withTenantContext } from '@/lib/db';
import { requireTenantPermission, isFamilyRole } from '@/lib/rbac';
import { collectSmartRemindersForSessionTx, materializeReminderTasksTx } from '@/lib/reminders';

export async function GET(req: NextRequest) {
  try {
    const authz = await requireTenantPermission(req, [
      'resident:read',
      'task:read',
      'document:read',
      'event:read',
      'family:resident:view_own',
    ]);
    if (!authz.authorized) return authz.errorResponse;
    const { session } = authz;

    if (session.isPlatformAdmin || !session.activeOrgId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (isFamilyRole(session.roleSlug)) {
      return NextResponse.json({ reminders: [], totalAlerts: 0, deterministic: true });
    }

    const reminders = await withTenantContext(session.activeOrgId, async (client) => {
      return collectSmartRemindersForSessionTx(client, {
        organizationId: session.activeOrgId!,
        branchId: session.branchId,
        roleSlug: session.roleSlug || '',
        permissions: session.permissions || [],
      });
    });

    return NextResponse.json({
      reminders,
      totalAlerts: reminders.reduce((acc, r) => acc + r.count, 0),
      deterministic: true,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to compute smart reminders' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const authz = await requireTenantPermission(req, ['task:create', 'task:read']);
    if (!authz.authorized) return authz.errorResponse;
    const { session } = authz;

    if (session.isPlatformAdmin || !session.activeOrgId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const result = await withTenantContext(session.activeOrgId, async (client) => {
      const reminders = await collectSmartRemindersForSessionTx(client, {
        organizationId: session.activeOrgId!,
        branchId: session.branchId,
        roleSlug: session.roleSlug || '',
        permissions: session.permissions || [],
      });
      const materializedCount = await materializeReminderTasksTx(client, {
        organizationId: session.activeOrgId!,
        branchId: session.branchId,
        createdBy: session.userId,
        reminders,
      });
      return { reminders, materializedCount };
    });

    return NextResponse.json({
      success: true,
      deterministic: true,
      ...result,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to sync reminders' }, { status: 500 });
  }
}
