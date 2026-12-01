import { NextRequest, NextResponse } from 'next/server';
import { withTenantContext } from '@/lib/db';
import { requireTenantPermission, isFamilyRole, getFamilyResidentLinks } from '@/lib/rbac';
import { detectPromptInjection, recordAiUsage, PROMPT_VERSIONS } from '@/lib/ai/ai-service';

export async function GET(req: NextRequest) {
  const started = Date.now();
  try {
    const authz = await requireTenantPermission(req, [
      'resident:read',
      'family:resident:view_own',
      'document:read',
      'task:read',
      'visitor:read',
    ]);
    if (!authz.authorized) return authz.errorResponse;
    const { session } = authz;

    if (session.isPlatformAdmin || !session.activeOrgId) {
      return NextResponse.json({ error: 'Forbidden: Platform Owners cannot search private NGO records' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const q = (searchParams.get('q') || '').trim();
    if (!q) {
      return NextResponse.json({ results: { residents: [], admissions: [], documents: [], tasks: [], visitors: [], rescues: [] } });
    }

    if (detectPromptInjection(q)) {
      return NextResponse.json({ error: 'Invalid search query pattern blocked.' }, { status: 400 });
    }

    const orgId = session.activeOrgId;
    const familyMode = isFamilyRole(session.roleSlug);
    const branchId = session.branchId && session.roleSlug !== 'admin' ? session.branchId : null;

    // Extract natural-language hints without any dynamic SQL interpolation
    const lower = q.toLowerCase();
    const cleanedTokens = lower
      .replace(/\b(show|find|all|me|list|get|active|pending|completed|female|male|today|residents|tasks|documents|visitors|admissions)\b/g, ' ')
      .trim();
    const likePattern = cleanedTokens.length >= 2 ? `%${cleanedTokens}%` : `%${lower}%`;
    const wantPending = /\bpending\b/i.test(lower);
    const wantActive = /\bactive\b/i.test(lower);
    const wantFemale = /\bfemale\b/i.test(lower);
    const wantMale = /\bmale\b/i.test(lower);

    const results = await withTenantContext(orgId, async (client) => {
      let residents: any[] = [];
      let admissions: any[] = [];
      let documents: any[] = [];
      let tasks: any[] = [];
      let visitors: any[] = [];
      let rescues: any[] = [];

      if (familyMode) {
        const links = await getFamilyResidentLinks(orgId, session.userId);
        const ids = links.map((l) => l.residentId);
        if (ids.length > 0) {
          residents = (
            await client.query(
              `SELECT id, resident_number, full_name, gender, resident_status, room_number
               FROM residents
               WHERE id = ANY($1::uuid[]) AND is_deleted = false
                 AND (LOWER(full_name) LIKE $2 OR LOWER(resident_number) LIKE $2 OR $3 = 'residents')
               LIMIT 10`,
              [ids, likePattern, lower]
            )
          ).rows;
        }
        return { residents, admissions, documents, tasks, visitors, rescues };
      }

      const bParam = branchId ? [branchId] : [];
      const bWhere = branchId ? ` AND (branch_id = $1 OR branch_id IS NULL)` : '';

      if (session.permissions.includes('resident:read')) {
        const rp: any[] = [...bParam, likePattern];
        let cond = `(LOWER(full_name) LIKE $${rp.length} OR LOWER(resident_number) LIKE $${rp.length} OR LOWER(COALESCE(room_number, '')) LIKE $${rp.length}`;
        if (wantActive || wantFemale || wantMale || lower.includes('resident')) {
          cond += ` OR 1=1`;
        }
        cond += `)`;
        if (wantActive) cond += ` AND resident_status IN ('active', 'admitted')`;
        if (wantFemale) cond += ` AND LOWER(gender) = 'female'`;
        if (wantMale) cond += ` AND LOWER(gender) = 'male'`;
        residents = (
          await client.query(
            `SELECT id, resident_number, full_name, gender, resident_status, room_number, bed_code
             FROM residents WHERE is_deleted = false ${bWhere} AND ${cond} ORDER BY created_at DESC LIMIT 8`,
            rp
          )
        ).rows;
      }

      if (session.permissions.includes('resident:read')) {
        const ap: any[] = [...bParam, likePattern];
        admissions = (
          await client.query(
            `SELECT a.id, a.admission_number, a.approval_status, a.admitted_at, r.full_name AS resident_name, a.resident_id
             FROM admissions a JOIN residents r ON a.resident_id = r.id
             WHERE 1=1 ${branchId ? ' AND (a.branch_id = $1 OR a.branch_id IS NULL)' : ''}
               AND (LOWER(a.admission_number) LIKE $${ap.length} OR LOWER(r.full_name) LIKE $${ap.length} ${wantPending ? " OR a.approval_status = 'pending_review'" : ''})
             ORDER BY a.admitted_at DESC LIMIT 8`,
            ap
          )
        ).rows;
      }

      if (session.permissions.includes('document:read')) {
        const dp: any[] = [...bParam, likePattern];
        const confClause = ['staff', 'volunteer'].includes(session.roleSlug || '') ? ' AND is_confidential = false' : '';
        documents = (
          await client.query(
            `SELECT id, title, document_type, file_name, resident_id, created_at
             FROM documents
             WHERE is_deleted = false ${bWhere} ${confClause}
               AND (LOWER(title) LIKE $${dp.length} OR LOWER(file_name) LIKE $${dp.length} OR LOWER(document_type) LIKE $${dp.length})
             ORDER BY created_at DESC LIMIT 8`,
            dp
          )
        ).rows;
      }

      if (session.permissions.includes('task:read')) {
        const tp: any[] = [...bParam, likePattern];
        tasks = (
          await client.query(
            `SELECT id, title, priority, status, task_category, resident_id, due_date
             FROM tasks
             WHERE 1=1 ${bWhere}
               AND (LOWER(title) LIKE $${tp.length} OR LOWER(COALESCE(description, '')) LIKE $${tp.length} ${wantPending ? " OR status IN ('pending', 'in_progress')" : ''})
             ORDER BY created_at DESC LIMIT 8`,
            tp
          )
        ).rows;
      }

      if (session.permissions.includes('visitor:read')) {
        const vp: any[] = [likePattern];
        visitors = (
          await client.query(
            `SELECT v.id, vis.full_name AS visitor_name, vis.relationship, v.checked_in_at, r.full_name AS resident_name, v.resident_id
             FROM visits v
             JOIN visitors vis ON v.visitor_id = vis.id
             LEFT JOIN residents r ON v.resident_id = r.id
             WHERE LOWER(vis.full_name) LIKE $1 OR LOWER(COALESCE(r.full_name, '')) LIKE $1
             ORDER BY v.checked_in_at DESC LIMIT 6`,
            vp
          )
        ).rows;
      }

      if (session.permissions.includes('rescue:read')) {
        const rcp: any[] = [...bParam, likePattern];
        rescues = (
          await client.query(
            `SELECT id, case_number, person_identifier, rescue_location, status, urgency_level
             FROM rescue_cases
             WHERE 1=1 ${bWhere}
               AND (LOWER(case_number) LIKE $${rcp.length} OR LOWER(person_identifier) LIKE $${rcp.length} OR LOWER(rescue_location) LIKE $${rcp.length})
             ORDER BY created_at DESC LIMIT 6`,
            rcp
          )
        ).rows;
      }

      return { residents, admissions, documents, tasks, visitors, rescues };
    });

    await recordAiUsage({
      organizationId: orgId,
      userId: session.userId,
      featureType: 'search',
      providerName: 'builtin_deterministic',
      modelName: 'nl-sql-router-v1',
      promptVersion: PROMPT_VERSIONS.search,
      status: 'success',
      inputTokens: Math.ceil(q.length / 4),
      outputTokens: 32,
      latencyMs: Date.now() - started,
      retryCount: 0,
    });

    return NextResponse.json({ query: q, results });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Natural-language search failed' }, { status: 500 });
  }
}
