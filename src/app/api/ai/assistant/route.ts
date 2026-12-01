import { NextRequest, NextResponse } from 'next/server';
import { withTenantContext } from '@/lib/db';
import { requireTenantPermission, isFamilyRole, getFamilyResidentLinks } from '@/lib/rbac';
import {
  checkAiQuotaForOrg,
  detectPromptInjection,
  executeAiWithFallback,
  formatBilingualResponse,
} from '@/lib/ai/ai-service';

type AssistantIntent =
  | 'residents_active'
  | 'beds_available'
  | 'tasks_pending'
  | 'appointments_events'
  | 'activities_today'
  | 'expenses_monthly'
  | 'documents_find'
  | 'clinical_restricted'
  | 'unsupported';

const CLINICAL_ADVICE_PATTERN =
  /\b(diagnos(e|is)|prescrib(e|ing|ed)|dosage|dose change|suggest medicine|what medicine|medical treatment|recommend drug|change prescription)\b/i;

function classifyIntent(q: string): AssistantIntent {
  const s = q.toLowerCase();
  if (CLINICAL_ADVICE_PATTERN.test(s)) return 'clinical_restricted';
  if (/\b(bed|beds|room|rooms|occupancy|vacant|available bed)\b/i.test(s)) return 'beds_available';
  if (/\b(expense|expenses|spending|spent|donation|finance|budget|kharch)\b/i.test(s) || /खर्च/.test(q)) {
    return 'expenses_monthly';
  }
  if (/\b(task|tasks|todo|reminder|overdue|pending work|follow[- ]?up)\b/i.test(s)) return 'tasks_pending';
  if (/\b(appointment|appointments|event|events|schedule|upcoming|checkup)\b/i.test(s)) return 'appointments_events';
  if (/\b(activity|activities|diary|today|handover|meal|meals|shift note)\b/i.test(s)) return 'activities_today';
  if (/\b(document|documents|doc|file|files|pdf|aadhaar|report|find doc)\b/i.test(s)) return 'documents_find';
  if (/\b(resident|residents|elder|elders|patient|admitted|how many)\b/i.test(s) || /निवासी/.test(q)) {
    return 'residents_active';
  }
  return 'unsupported';
}

export async function POST(req: NextRequest) {
  try {
    const authz = await requireTenantPermission(req, [
      'resident:read',
      'family:resident:view_own',
      'finance:expense:read',
      'task:read',
      'document:read',
    ]);
    if (!authz.authorized) return authz.errorResponse;
    const { session } = authz;

    if (session.isPlatformAdmin || !session.activeOrgId) {
      return NextResponse.json(
        { error: 'Forbidden: Platform Owners cannot query private NGO operational data via workspace AI assistant' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const question = String(body.question || '').trim();
    const language: 'en' | 'hi' = body.language === 'hi' ? 'hi' : 'en';
    const simulateTimeout = body.simulateTimeout === true && process.env.NODE_ENV !== 'production';

    if (!question || question.length > 500) {
      return NextResponse.json({ error: 'Question must be between 1 and 500 characters' }, { status: 400 });
    }

    const orgId = session.activeOrgId;

    // 1. Prompt-injection defense (including any SQL execution / override attempts)
    if (detectPromptInjection(question)) {
      await withTenantContext(orgId, async (client) => {
        await client.query(
          `INSERT INTO ai_assistant_logs (organization_id, user_id, role_slug, intent, language, status, sources_count)
           VALUES ($1, $2, $3, 'prompt_injection_blocked', $4, 'blocked', 0)`,
          [orgId, session.userId, session.roleSlug, language]
        );
      });
      return NextResponse.json(
        {
          error: 'Unsafe instruction detected. AI assistant only supports read-only authorized queries.',
          safetyBlocked: true,
        },
        { status: 400 }
      );
    }

    // 2. Enforce tenant AI quota
    const quota = await checkAiQuotaForOrg(orgId);
    if (!quota.allowed) {
      return NextResponse.json({ error: quota.error, quotaExceeded: true }, { status: 403 });
    }

    const intent = classifyIntent(question);

    // 3. Enforce strict clinical safety boundary (No AI diagnosis / prescription / medication edits)
    if (intent === 'clinical_restricted') {
      await withTenantContext(orgId, async (client) => {
        await client.query(
          `INSERT INTO ai_assistant_logs (organization_id, user_id, role_slug, intent, language, status, sources_count)
           VALUES ($1, $2, $3, 'clinical_restricted', $4, 'blocked', 0)`,
          [orgId, session.userId, session.roleSlug, language]
        );
      });
      const bio = formatBilingualResponse({
        language,
        englishTitle: 'Clinical Boundaries Enforced',
        englishSummary:
          'ElderCare AI does not diagnose medical conditions, prescribe medications, or recommend dosage changes. Consult an authorized Doctor in the Medical & Prescriptions workspace.',
        hindiSummary:
          'ElderCare AI चिकित्सीय निदान नहीं करता, दवाइयाँ नहीं लिखता, और खुराक बदलने की सलाह नहीं देता। कृपया अधिकृत डॉक्टर से परामर्श लें।',
      });
      return NextResponse.json({
        intent,
        safetyBlocked: true,
        readOnly: true,
        ...bio,
        sources: [],
      });
    }

    const familyMode = isFamilyRole(session.roleSlug);
    const branchId = session.branchId && session.roleSlug !== 'admin' ? session.branchId : null;
    const branchParams = branchId ? [branchId] : [];
    const branchClause = branchId ? ' AND (branch_id = $1 OR branch_id IS NULL)' : '';

    // 4. Execute strictly permission-scoped read-only queries
    const queryResult = await withTenantContext(orgId, async (client) => {
      if (intent === 'expenses_monthly') {
        if (!session.permissions.includes('finance:expense:read')) {
          return { permissionDenied: true, requiredPermission: 'finance:expense:read' };
        }
        const rows = await client.query(
          `SELECT COALESCE(SUM(amount), 0)::numeric AS total_month, COUNT(*)::int AS cnt
           FROM expenses
           WHERE incurred_date >= date_trunc('month', CURRENT_DATE)`
        );
        const topCat = await client.query(
          `SELECT category, SUM(amount)::numeric AS total
           FROM expenses
           WHERE incurred_date >= date_trunc('month', CURRENT_DATE)
           GROUP BY category ORDER BY total DESC LIMIT 3`
        );
        const total = Number(rows.rows[0].total_month || 0);
        const cnt = rows.rows[0].cnt;
        const cats = topCat.rows.map((r) => `${r.category}: INR ${Number(r.total).toLocaleString('en-IN')}`).join(', ');
        return {
          title: 'Monthly Financial Expense Summary',
          englishSummary:
            cnt === 0
              ? 'No expenses have been recorded for the current month.'
              : `This month's recorded expenses total INR ${total.toLocaleString('en-IN')} across ${cnt} entries.${cats ? ` Top categories: ${cats}.` : ''}`,
          hindiSummary:
            cnt === 0
              ? 'इस माह कोई व्यय दर्ज नहीं हुआ है।'
              : `इस माह कुल ${cnt} प्रविष्टियों में INR ${total.toLocaleString('en-IN')} का व्यय दर्ज है।${cats ? ` प्रमुख श्रेणियाँ: ${cats}।` : ''}`,
          metrics: { totalExpensesInr: total, count: cnt, topCategories: topCat.rows },
          sources: [{ module: 'Finance & Expenses', query: 'expenses (current month)', count: cnt }],
        };
      }

      if (intent === 'beds_available') {
        if (!session.permissions.includes('facility:read') || familyMode) {
          return { permissionDenied: true, requiredPermission: 'facility:read' };
        }
        const rows = await client.query(
          `SELECT
             COUNT(*)::int AS total_beds,
             COUNT(*) FILTER (WHERE bd.current_resident_id IS NULL AND bd.status = 'available')::int AS available_beds,
             COUNT(*) FILTER (WHERE bd.current_resident_id IS NOT NULL OR bd.status = 'occupied')::int AS occupied_beds
           FROM beds bd JOIN rooms rm ON bd.room_id = rm.id
           WHERE 1=1 ${branchId ? ' AND (rm.branch_id = $1 OR rm.branch_id IS NULL)' : ''}`,
          branchParams
        );
        const b = rows.rows[0];
        return {
          title: 'Bed Availability & Occupancy',
          englishSummary: `${b.available_beds} of ${b.total_beds} total beds are currently available (${b.occupied_beds} occupied).`,
          hindiSummary: `कुल ${b.total_beds} बिस्तरों में से ${b.available_beds} बिस्तर अभी उपलब्ध हैं (${b.occupied_beds} उपयोग में हैं)।`,
          metrics: b,
          sources: [{ module: 'Facilities & Beds', query: 'beds/rooms occupancy', count: b.total_beds }],
        };
      }

      if (intent === 'tasks_pending') {
        if (!session.permissions.includes('task:read') || familyMode) {
          return { permissionDenied: true, requiredPermission: 'task:read' };
        }
        const rows = await client.query(
          `SELECT id, title, priority, task_category, due_date
           FROM tasks
           WHERE status IN ('pending', 'in_progress') ${branchClause}
           ORDER BY priority = 'urgent' DESC, priority = 'high' DESC, due_date ASC NULLS LAST
           LIMIT 5`,
          branchParams
        );
        const cntRes = await client.query(
          `SELECT COUNT(*)::int AS cnt FROM tasks WHERE status IN ('pending', 'in_progress') ${branchClause}`,
          branchParams
        );
        const cnt = cntRes.rows[0].cnt;
        const preview = rows.rows.map((t) => `${t.title} [${t.priority}]`).join('; ');
        return {
          title: 'Pending Tasks Summary',
          englishSummary:
            cnt === 0
              ? 'There are currently 0 pending tasks.'
              : `There are ${cnt} pending tasks.${preview ? ` Top items: ${preview}.` : ''}`,
          hindiSummary:
            cnt === 0
              ? 'वर्तमान में कोई लंबित कार्य नहीं है।'
              : `वर्तमान में ${cnt} कार्य लंबित हैं।${preview ? ` मुख्य कार्य: ${preview}।` : ''}`,
          metrics: { pendingCount: cnt, topTasks: rows.rows },
          sources: [{ module: 'Tasks & Reminders', query: 'tasks (pending/in_progress)', count: cnt }],
        };
      }

      if (intent === 'appointments_events') {
        if (!session.permissions.includes('event:read') || familyMode) {
          return { permissionDenied: true, requiredPermission: 'event:read' };
        }
        const rows = await client.query(
          `SELECT id, title, start_time, location
           FROM events
           WHERE start_time >= CURRENT_TIMESTAMP AND status <> 'cancelled' ${branchClause}
           ORDER BY start_time ASC LIMIT 5`,
          branchParams
        );
        const list = rows.rows.map((e) => `${e.title} (${new Date(e.start_time).toLocaleDateString()})`).join('; ');
        return {
          title: 'Upcoming Appointments & Events',
          englishSummary:
            rows.rows.length === 0
              ? 'No upcoming events or scheduled appointments found.'
              : `${rows.rows.length} upcoming scheduled items: ${list}.`,
          hindiSummary:
            rows.rows.length === 0
              ? 'कोई आगामी कार्यक्रम या अपॉइंटमेंट निर्धारित नहीं है।'
              : `${rows.rows.length} आगामी कार्यक्रम निर्धारित हैं: ${list}।`,
          metrics: { events: rows.rows },
          sources: [{ module: 'Events & Schedule', query: 'events (upcoming)', count: rows.rows.length }],
        };
      }

      if (intent === 'activities_today') {
        if (!session.permissions.includes('diary:read') || familyMode) {
          return { permissionDenied: true, requiredPermission: 'diary:read' };
        }
        const rows = await client.query(
          `SELECT id, entry_type, shift, content, created_at
           FROM daily_diary
           WHERE entry_date = CURRENT_DATE ${branchClause}
           ORDER BY created_at DESC LIMIT 6`,
          branchParams
        );
        const notes = rows.rows.map((d) => `[${d.entry_type}] ${d.content.slice(0, 80)}`).join(' | ');
        return {
          title: "Today's Daily Activities",
          englishSummary:
            rows.rows.length === 0
              ? 'No daily diary or activity entries recorded today.'
              : `${rows.rows.length} entries recorded today: ${notes}`,
          hindiSummary:
            rows.rows.length === 0
              ? 'आज कोई दैनिक गतिविधि या डायरी प्रविष्टि दर्ज नहीं हुई है।'
              : `आज ${rows.rows.length} दैनिक गतिविधियाँ दर्ज की गईं: ${notes}`,
          metrics: { entries: rows.rows },
          sources: [{ module: 'Daily Care Diary', query: 'daily_diary (CURRENT_DATE)', count: rows.rows.length }],
        };
      }

      if (intent === 'documents_find') {
        if (!session.permissions.includes('document:read')) {
          return { permissionDenied: true, requiredPermission: 'document:read' };
        }
        const searchTokens = question
          .replace(/\b(find|show|get|relevant|authorized|document|documents|doc|files?)\b/gi, '')
          .trim();
        const params: any[] = [];
        let where = `is_deleted = false`;
        if (familyMode) {
          const links = await getFamilyResidentLinks(orgId, session.userId);
          const linkedIds = links.filter((l) => l.canViewRecords).map((l) => l.residentId);
          if (linkedIds.length === 0) return { permissionDenied: true, requiredPermission: 'family_document_link' };
          params.push(linkedIds);
          where += ` AND resident_id = ANY($${params.length}::uuid[]) AND is_confidential = false`;
        } else {
          if (branchId) {
            params.push(branchId);
            where += ` AND (branch_id = $${params.length} OR branch_id IS NULL)`;
          }
          if (['staff', 'volunteer'].includes(session.roleSlug || '')) {
            where += ` AND is_confidential = false`;
          }
        }
        if (searchTokens.length >= 2) {
          params.push(`%${searchTokens.toLowerCase()}%`);
          where += ` AND (LOWER(title) LIKE $${params.length} OR LOWER(file_name) LIKE $${params.length} OR LOWER(document_type) LIKE $${params.length})`;
        }
        const rows = await client.query(
          `SELECT id, title, document_type, file_name, created_at FROM documents WHERE ${where} ORDER BY created_at DESC LIMIT 6`,
          params
        );
        const list = rows.rows.map((d) => `${d.title} (${d.document_type})`).join('; ');
        return {
          title: 'Authorized Documents Search',
          englishSummary:
            rows.rows.length === 0
              ? 'No matching authorized documents found.'
              : `Found ${rows.rows.length} authorized document(s): ${list}.`,
          hindiSummary:
            rows.rows.length === 0
              ? 'कोई मिलता हुआ अधिकृत दस्तावेज़ नहीं मिला।'
              : `${rows.rows.length} अधिकृत दस्तावेज़ मिले: ${list}।`,
          metrics: { documents: rows.rows },
          sources: [{ module: 'Document Vault', query: 'documents (RBAC & branch filtered)', count: rows.rows.length }],
        };
      }

      if (intent === 'residents_active') {
        if (!session.permissions.includes('resident:read') && !familyMode) {
          return { permissionDenied: true, requiredPermission: 'resident:read' };
        }
        if (familyMode) {
          const links = await getFamilyResidentLinks(orgId, session.userId);
          const ids = links.map((l) => l.residentId);
          if (ids.length === 0) {
            return {
              title: 'Active Residents Summary',
              englishSummary: 'No residents are linked to your family account.',
              hindiSummary: 'आपके परिवार खाते से कोई निवासी जुड़ा नहीं है।',
              metrics: { activeCount: 0 },
              sources: [{ module: 'Residents (Family Scope)', query: 'family links', count: 0 }],
            };
          }
          const rows = await client.query(
            `SELECT id, full_name, resident_status FROM residents WHERE id = ANY($1::uuid[]) AND is_deleted = false`,
            [ids]
          );
          return {
            title: 'Active Residents Summary',
            englishSummary: `Your linked residents (${rows.rows.length}): ${rows.rows.map((r) => `${r.full_name} [${r.resident_status}]`).join(', ')}.`,
            hindiSummary: `आपके खाते से जुड़े निवासी (${rows.rows.length}): ${rows.rows.map((r) => `${r.full_name} [${r.resident_status}]`).join(', ')}।`,
            metrics: { activeCount: rows.rows.length, residents: rows.rows },
            sources: [{ module: 'Residents (Family Scope)', query: 'linked residents', count: rows.rows.length }],
          };
        }

        const rows = await client.query(
          `SELECT COUNT(*) FILTER (WHERE resident_status IN ('active', 'admitted'))::int AS active_cnt,
                  COUNT(*)::int AS total_cnt
           FROM residents WHERE is_deleted = false ${branchClause}`,
          branchParams
        );
        const r = rows.rows[0];
        return {
          title: 'Active Residents Summary',
          englishSummary: `There are currently ${r.active_cnt} active residents (${r.total_cnt} total records in scope).`,
          hindiSummary: `वर्तमान में ${r.active_cnt} सक्रिय निवासी हैं (कुल ${r.total_cnt} रिकॉर्ड)।`,
          metrics: { activeCount: r.active_cnt, totalCount: r.total_cnt },
          sources: [{ module: 'Residents Directory', query: 'residents (active count)', count: r.active_cnt }],
        };
      }

      return {
        title: 'Supported Assistant Queries',
        englishSummary:
          'This question is outside currently supported verified queries. Try asking about active residents, available beds, pending tasks, upcoming appointments, today\'s activities, monthly expenses, or documents.',
        hindiSummary:
          'यह प्रश्न वर्तमान समर्थित प्रश्नों से बाहर है। कृपया सक्रिय निवासी, उपलब्ध बिस्तर, लंबित कार्य, आगामी कार्यक्रम, आज की गतिविधियाँ, मासिक व्यय, या दस्तावेज़ के बारे में पूछें।',
        metrics: {},
        sources: [],
        unavailable: true,
      };
    });

    if ('permissionDenied' in queryResult && queryResult.permissionDenied) {
      await withTenantContext(orgId, async (client) => {
        await client.query(
          `INSERT INTO ai_assistant_logs (organization_id, user_id, role_slug, intent, language, status, sources_count)
           VALUES ($1, $2, $3, $4, $5, 'denied', 0)`,
          [orgId, session.userId, session.roleSlug, intent, language]
        );
      });
      return NextResponse.json(
        {
          error: `Forbidden: Your role (${session.roleSlug}) lacks permission (${queryResult.requiredPermission}) to retrieve this data.`,
          permissionDenied: true,
        },
        { status: 403 }
      );
    }

    // 5. Execute telemetry-tracked AI phrasing/fallback wrapper (verified numbers never altered)
    const aiWrapped = await executeAiWithFallback({
      organizationId: orgId,
      userId: session.userId,
      featureType: 'assistant',
      inputText: question,
      overrideProviderUrl: simulateTimeout ? 'simulate://timeout' : undefined,
      overrideTimeoutMs: simulateTimeout ? 40 : undefined,
      promptBuilder: () => ({
        system: 'Format verified facts conservatively without changing any number, medication name, or identifier.',
        user: JSON.stringify({ question, verifiedSummary: queryResult.englishSummary, language }),
      }),
      validateOutput: (raw: any) => (typeof raw?.summary === 'string' ? { summary: raw.summary } : null),
      fallbackGenerator: () => ({ summary: queryResult.englishSummary! }),
    });

    await withTenantContext(orgId, async (client) => {
      await client.query(
        `INSERT INTO ai_assistant_logs (organization_id, user_id, role_slug, intent, language, status, sources_count, prompt_version)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          orgId,
          session.userId,
          session.roleSlug,
          intent,
          language,
          queryResult.unavailable ? 'unavailable' : 'answered',
          queryResult.sources?.length ?? 0,
          aiWrapped.promptVersion,
        ]
      );
    });

    const bilingual = formatBilingualResponse({
      language,
      englishTitle: queryResult.title || 'Workspace Summary',
      englishSummary: aiWrapped.result.summary,
      hindiSummary: queryResult.hindiSummary,
    });

    return NextResponse.json({
      intent,
      readOnly: true,
      ...bilingual,
      metrics: queryResult.metrics,
      sources: queryResult.sources,
      provider: aiWrapped.providerName,
      promptVersion: aiWrapped.promptVersion,
      fallbackUsed: aiWrapped.status !== 'success',
      warning: aiWrapped.warning,
      safetyNotice: 'AI answers are read-only summaries grounded in live authorized organization queries.',
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'AI assistant failed cleanly' }, { status: 500 });
  }
}
