/**
 * ElderCare OS — Deterministic Smart Reminders Engine (Stage 4E)
 * Pure database business rules (no LLM dependency for safety-critical alerts).
 * Deduplication enforced via `tasks.dedupe_key`.
 */

import type { PoolClient } from 'pg';

export interface SmartReminderItem {
  category:
    | 'pending_admission'
    | 'overdue_task'
    | 'document_review'
    | 'upcoming_event'
    | 'pending_employee'
    | 'clinical_followup'
    | 'subscription';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  title: string;
  detail: string;
  href: string;
  count: number;
  entityIds?: string[];
  deterministicRule: string;
}

export async function collectSmartRemindersForSessionTx(
  client: PoolClient,
  params: {
    organizationId: string;
    branchId?: string | null;
    roleSlug: string;
    permissions: string[];
  }
): Promise<SmartReminderItem[]> {
  const reminders: SmartReminderItem[] = [];
  const bParam = params.branchId && params.roleSlug !== 'admin' ? [params.branchId] : [];
  const bWhere = bParam.length ? ' AND (branch_id = $1 OR branch_id IS NULL)' : '';

  // 1. Pending Admissions
  if (params.permissions.includes('resident:read')) {
    const admRes = await client.query(
      `SELECT id FROM admissions WHERE approval_status = 'pending_review' ${bWhere} LIMIT 25`,
      bParam
    );
    if (admRes.rows.length > 0) {
      reminders.push({
        category: 'pending_admission',
        priority: 'high',
        title: `${admRes.rows.length} Pending Admission Review(s)`,
        detail: 'Admissions awaiting bed allocation or NGO Admin approval.',
        href: '/admissions',
        count: admRes.rows.length,
        entityIds: admRes.rows.map((r) => r.id),
        deterministicRule: "admissions.approval_status = 'pending_review'",
      });
    }
  }

  // 2. Overdue Operational Tasks
  if (params.permissions.includes('task:read')) {
    const overdueRes = await client.query(
      `SELECT id, title FROM tasks
       WHERE status IN ('pending', 'in_progress') AND due_date IS NOT NULL AND due_date < CURRENT_TIMESTAMP ${bWhere}
       LIMIT 25`,
      bParam
    );
    if (overdueRes.rows.length > 0) {
      reminders.push({
        category: 'overdue_task',
        priority: 'high',
        title: `${overdueRes.rows.length} Overdue Task(s)`,
        detail: `First overdue item: ${overdueRes.rows[0].title}`,
        href: '/tasks',
        count: overdueRes.rows.length,
        entityIds: overdueRes.rows.map((r) => r.id),
        deterministicRule: 'tasks.due_date < CURRENT_TIMESTAMP AND status open',
      });
    }
  }

  // 3. Document Review Requests
  if (params.permissions.includes('document:review') || params.permissions.includes('document:extraction:read')) {
    const docRes = await client.query(
      `SELECT id FROM document_processing_jobs WHERE status IN ('needs_review', 'extracted') LIMIT 25`
    );
    if (docRes.rows.length > 0) {
      reminders.push({
        category: 'document_review',
        priority: 'medium',
        title: `${docRes.rows.length} Document Extraction(s) Awaiting Review`,
        detail: 'Verify OCR extracted fields against source documents before approval.',
        href: '/documents/intelligence',
        count: docRes.rows.length,
        entityIds: docRes.rows.map((r) => r.id),
        deterministicRule: "document_processing_jobs.status IN ('needs_review','extracted')",
      });
    }
  }

  // 4. Upcoming Scheduled Appointments & Events (next 7 days)
  if (params.permissions.includes('event:read')) {
    const evRes = await client.query(
      `SELECT id, title FROM events
       WHERE start_time >= CURRENT_TIMESTAMP AND start_time <= CURRENT_TIMESTAMP + INTERVAL '7 days'
         AND status <> 'cancelled' ${bWhere}
       ORDER BY start_time ASC LIMIT 10`,
      bParam
    );
    if (evRes.rows.length > 0) {
      reminders.push({
        category: 'upcoming_event',
        priority: 'medium',
        title: `${evRes.rows.length} Upcoming Scheduled Event(s)`,
        detail: `Next: ${evRes.rows[0].title}`,
        href: '/events',
        count: evRes.rows.length,
        entityIds: evRes.rows.map((r) => r.id),
        deterministicRule: 'events.start_time within 7 days',
      });
    }
  }

  // 5. Pending Employee Join Approvals (Admin)
  if (params.roleSlug === 'admin' || params.permissions.includes('org:member:manage')) {
    const regRes = await client.query(
      `SELECT id FROM registration_requests WHERE status = 'pending_approval' LIMIT 25`
    );
    if (regRes.rows.length > 0) {
      reminders.push({
        category: 'pending_employee',
        priority: 'medium',
        title: `${regRes.rows.length} Pending Employee Approval(s)`,
        detail: 'Review staff join requests and assign verified roles.',
        href: '/staff',
        count: regRes.rows.length,
        entityIds: regRes.rows.map((r) => r.id),
        deterministicRule: "registration_requests.status = 'pending_approval'",
      });
    }
  }

  // 6. Authorized Clinical Follow-ups & Alerts
  if (params.permissions.includes('medical:record:read') || params.permissions.includes('medical:vitals:read')) {
    const clinRes = await client.query(
      `SELECT id, title FROM tasks
       WHERE status = 'pending' AND task_category IN ('follow_up', 'medication_alert') ${bWhere}
       ORDER BY created_at DESC LIMIT 25`,
      bParam
    );
    if (clinRes.rows.length > 0) {
      reminders.push({
        category: 'clinical_followup',
        priority: 'urgent',
        title: `${clinRes.rows.length} Authorized Clinical Follow-up / Alert(s)`,
        detail: clinRes.rows[0].title,
        href: '/medical-records',
        count: clinRes.rows.length,
        entityIds: clinRes.rows.map((r) => r.id),
        deterministicRule: "tasks.task_category IN ('follow_up','medication_alert') AND pending",
      });
    }
  }

  // 7. Subscription Reminders (NGO Admin only)
  if (params.roleSlug === 'admin') {
    const subRes = await client.query(
      `SELECT status, trial_end, current_period_end FROM tenant_subscriptions WHERE organization_id = $1 LIMIT 1`,
      [params.organizationId]
    );
    const sub = subRes.rows[0];
    if (sub && ['past_due', 'grace_period', 'suspended'].includes(sub.status)) {
      reminders.push({
        category: 'subscription',
        priority: 'urgent',
        title: `Subscription Action Required (${sub.status.replace('_', ' ')})`,
        detail: 'Update billing status to avoid interruption to non-clinical SaaS features.',
        href: '/settings/billing',
        count: 1,
        deterministicRule: "tenant_subscriptions.status IN ('past_due','grace_period','suspended')",
      });
    } else if (sub?.status === 'trial' && sub.trial_end) {
      const daysLeft = Math.ceil((new Date(sub.trial_end).getTime() - Date.now()) / 86400000);
      if (daysLeft <= 7) {
        reminders.push({
          category: 'subscription',
          priority: 'medium',
          title: `Trial Ends in ${Math.max(0, daysLeft)} Day(s)`,
          detail: 'Select an eligible plan in Workspace Billing to continue uninterrupted service.',
          href: '/settings/billing',
          count: 1,
          deterministicRule: 'trial_end <= 7 days',
        });
      }
    }
  }

  return reminders;
}

export async function materializeReminderTasksTx(
  client: PoolClient,
  params: {
    organizationId: string;
    branchId?: string | null;
    createdBy: string;
    reminders: SmartReminderItem[];
  }
): Promise<number> {
  const today = new Date().toISOString().split('T')[0];
  let created = 0;

  for (const rem of params.reminders) {
    // Only materialize actionable operational reminders into tasks idempotently per day
    if (!['pending_admission', 'document_review', 'pending_employee', 'subscription'].includes(rem.category)) {
      continue;
    }
    const dedupeKey = `smartrem:${rem.category}:${today}`;
    const ins = await client.query(
      `
      INSERT INTO tasks (
        organization_id, branch_id, created_by, title, description,
        priority, status, due_date, task_category, dedupe_key
      )
      VALUES ($1, $2, $3, $4, $5, $6, 'pending', CURRENT_DATE + INTERVAL '1 day', $7, $8)
      ON CONFLICT (organization_id, dedupe_key) WHERE dedupe_key IS NOT NULL
      DO NOTHING
      RETURNING id;
      `,
      [
        params.organizationId,
        params.branchId || null,
        params.createdBy,
        rem.title,
        `${rem.detail} [Rule: ${rem.deterministicRule}]`,
        rem.priority,
        rem.category,
        dedupeKey,
      ]
    );
    if (ins.rows.length > 0) created++;
  }

  return created;
}
