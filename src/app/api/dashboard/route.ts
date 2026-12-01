import { NextRequest, NextResponse } from 'next/server';
import { withTenantContext, getDbPool } from '@/lib/db';
import { requireTenantPermission, isFamilyRole, getFamilyResidentLinks } from '@/lib/rbac';

export async function GET(req: NextRequest) {
  try {
    const authz = await requireTenantPermission(req, [
      'resident:read',
      'family:resident:view_own',
      'finance:donation:read',
    ]);
    if (!authz.authorized) return authz.errorResponse;
    const { session } = authz;

    if (session.isPlatformAdmin) {
      return NextResponse.json({ error: 'Forbidden: Platform Owners use /api/platform/metrics' }, { status: 403 });
    }

    const orgId = session.activeOrgId!;
    const familyMode = isFamilyRole(session.roleSlug);
    const branchId = session.branchId && session.roleSlug !== 'admin' ? session.branchId : null;

    if (familyMode) {
      const links = await getFamilyResidentLinks(orgId, session.userId);
      const ids = links.map((l) => l.residentId);
      if (ids.length === 0) {
        return NextResponse.json({ roleSlug: session.roleSlug, linkedResidents: [], upcomingSchedules: [] });
      }
      const famData = await withTenantContext(orgId, async (client) => {
        const resRows = await client.query(
          `SELECT id, resident_number, full_name, resident_status, room_number, bed_code FROM residents WHERE id = ANY($1::uuid[]) AND is_deleted = false`,
          [ids]
        );
        const schedRows = await client.query(
          `SELECT ms.id, ms.scheduled_for, ms.status, p.medicine_name, r.full_name AS resident_name
           FROM medication_schedules ms
           JOIN prescriptions p ON ms.prescription_id = p.id
           JOIN residents r ON ms.resident_id = r.id
           WHERE ms.resident_id = ANY($1::uuid[])
           ORDER BY ms.scheduled_for DESC LIMIT 10`,
          [ids]
        );
        return { linkedResidents: resRows.rows, upcomingSchedules: schedRows.rows };
      });
      return NextResponse.json({ roleSlug: session.roleSlug, ...famData });
    }

    const pool = getDbPool();
    const orgRes = await pool.query('SELECT name, setup_completed FROM organizations WHERE id = $1', [orgId]);

    const canClinical = session.permissions.includes('medical:record:read') || session.permissions.includes('medical:vitals:read') || session.roleSlug === 'admin';
    const canFinance = session.permissions.includes('finance:donation:read') || session.permissions.includes('finance:expense:read');

    const data = await withTenantContext(orgId, async (client) => {
      const bParams = branchId ? [branchId] : [];
      const resBranchWhere = branchId ? ` AND (branch_id = $1 OR branch_id IS NULL)` : '';
      const roomBranchWhere = branchId ? ` WHERE (rm.branch_id = $1 OR rm.branch_id IS NULL)` : '';

      const resStats = (
        await client.query(
          `SELECT
             COUNT(*) FILTER (WHERE resident_status IN ('active', 'admitted'))::int AS active_residents,
             COUNT(*) FILTER (WHERE resident_status = 'admission_pending')::int AS pending_residents,
             COUNT(*) FILTER (WHERE resident_status = 'temporarily_hospitalized')::int AS hospitalized_residents,
             COUNT(*)::int AS total_residents
           FROM residents WHERE is_deleted = false ${resBranchWhere}`,
          bParams
        )
      ).rows[0];

      const admStats = (
        await client.query(
          `SELECT COUNT(*) FILTER (WHERE approval_status = 'pending_review')::int AS pending_admissions FROM admissions WHERE 1=1 ${resBranchWhere}`,
          bParams
        )
      ).rows[0];

      const rescueStats = (
        await client.query(
          `SELECT COUNT(*) FILTER (WHERE status NOT IN ('admitted', 'closed', 'referred'))::int AS active_rescue_cases FROM rescue_cases WHERE 1=1 ${resBranchWhere}`,
          bParams
        )
      ).rows[0];

      const bedStats = (
        await client.query(
          `SELECT
             COUNT(*)::int AS total_beds,
             COUNT(*) FILTER (WHERE bd.current_resident_id IS NOT NULL OR bd.status = 'occupied')::int AS occupied_beds,
             COUNT(*) FILTER (WHERE bd.current_resident_id IS NULL AND bd.status = 'available')::int AS available_beds
           FROM beds bd JOIN rooms rm ON bd.room_id = rm.id ${roomBranchWhere}`,
          bParams
        )
      ).rows[0];

      const staffCount = (
        await client.query(`SELECT COUNT(*)::int AS cnt FROM organization_memberships WHERE status = 'active'`)
      ).rows[0].cnt;

      const taskStats = (
        await client.query(
          `SELECT COUNT(*) FILTER (WHERE status IN ('pending', 'in_progress'))::int AS pending_tasks FROM tasks WHERE 1=1 ${resBranchWhere}`,
          bParams
        )
      ).rows[0];

      const upcomingEvents = (
        await client.query(
          `SELECT id, title, start_time AS event_date, location, event_type AS category FROM events WHERE start_time >= CURRENT_DATE AND status <> 'cancelled' ORDER BY start_time ASC LIMIT 5`
        )
      ).rows;

      const pendingTasksList = (
        await client.query(
          `SELECT id, title, priority, status, task_category, due_date, resident_id FROM tasks WHERE status IN ('pending', 'in_progress') ${resBranchWhere} ORDER BY created_at DESC LIMIT 8`,
          bParams
        )
      ).rows;

      const recentActivity = (
        await client.query(
          `SELECT id, action, entity_name, created_at FROM tenant_audit_logs ORDER BY created_at DESC LIMIT 8`
        )
      ).rows;

      const clinicalAlerts = canClinical
        ? (
            await client.query(
              `SELECT id, title, description, priority, resident_id, created_at FROM tasks WHERE task_category = 'medication_alert' AND status = 'pending' ORDER BY created_at DESC LIMIT 6`
            )
          ).rows
        : [];

      const pendingMedCount = canClinical
        ? (
            await client.query(`SELECT COUNT(*)::int AS cnt FROM medication_schedules WHERE status = 'pending'`)
          ).rows[0].cnt
        : 0;

      const finance = canFinance
        ? (
            await client.query(
              `SELECT
                 COALESCE((SELECT SUM(amount)::numeric FROM donations WHERE status = 'completed'), 0) AS total_donations,
                 COALESCE((SELECT SUM(amount)::numeric FROM expenses), 0) AS approved_expenses`
            )
          ).rows[0]
        : null;

      return {
        organization: orgRes.rows[0] || null,
        stats: {
          activeResidents: resStats.active_residents,
          pendingAdmissions: admStats.pending_admissions || resStats.pending_residents,
          hospitalizedResidents: resStats.hospitalized_residents,
          rescueCases: rescueStats.active_rescue_cases,
          totalBeds: bedStats.total_beds,
          occupiedBeds: bedStats.occupied_beds,
          availableBeds: bedStats.available_beds,
          employeeCount: staffCount,
          pendingTasks: taskStats.pending_tasks,
          pendingMedications: pendingMedCount,
        },
        upcomingEvents,
        pendingTasksList,
        recentActivity,
        clinicalAlerts,
        finance,
      };
    });

    return NextResponse.json({
      roleSlug: session.roleSlug,
      branchId,
      ...data,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to load dashboard telemetry' }, { status: 500 });
  }
}
