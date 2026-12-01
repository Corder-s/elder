import { NextRequest, NextResponse } from 'next/server';
import { requireTenantPermission } from '@/lib/rbac';
import {
  checkAiQuotaForOrg,
  detectPromptInjection,
  executeAiWithFallback,
} from '@/lib/ai/ai-service';

export async function POST(req: NextRequest) {
  try {
    const authz = await requireTenantPermission(req, [
      'diary:create',
      'task:create',
      'rescue:create',
      'medical:vitals:create',
    ]);
    if (!authz.authorized) return authz.errorResponse;
    const { session } = authz;

    if (session.isPlatformAdmin || !session.activeOrgId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const rawTranscript = String(body.transcript || '').trim();
    const language: 'en' | 'hi' = body.language === 'hi' ? 'hi' : 'en';
    const targetContext = String(body.targetContext || 'diary'); // 'diary' | 'vitals_note' | 'rescue' | 'task'

    if (!rawTranscript || rawTranscript.length > 2000) {
      return NextResponse.json({ error: 'Transcript text must be between 1 and 2000 characters' }, { status: 400 });
    }
    if (detectPromptInjection(rawTranscript)) {
      return NextResponse.json({ error: 'Unsafe control instructions rejected from transcript' }, { status: 400 });
    }

    const quota = await checkAiQuotaForOrg(session.activeOrgId);
    if (!quota.allowed) {
      return NextResponse.json({ error: quota.error, quotaExceeded: true }, { status: 403 });
    }

    const formatted = await executeAiWithFallback({
      organizationId: session.activeOrgId,
      userId: session.userId,
      featureType: 'transcription',
      inputText: rawTranscript,
      promptBuilder: () => ({
        system:
          'Clean punctuation of speech transcript only. Preserve all numbers, medicine names, dosages, and Hindi/English terms verbatim. Do not diagnose or add facts.',
        user: JSON.stringify({ rawTranscript, language, targetContext }),
      }),
      validateOutput: (raw: any) =>
        typeof raw?.cleanedText === 'string' ? { cleanedText: raw.cleanedText } : null,
      fallbackGenerator: () => ({
        cleanedText: rawTranscript.replace(/\s+/g, ' ').trim(),
      }),
    });

    return NextResponse.json({
      language,
      targetContext,
      originalTranscript: rawTranscript,
      editableDraft: formatted.result.cleanedText,
      isVerified: false,
      requiresHumanConfirmation: true,
      safetyNotice:
        language === 'hi'
          ? 'वॉइस ट्रांसक्रिप्शन एक असत्यापित ड्राफ्ट है। सहेजने से पहले पाठ की समीक्षा और पुष्टि करें।'
          : 'Voice transcription is an unverified draft. Review and edit text before saving to operational records.',
      provider: formatted.providerName,
      promptVersion: formatted.promptVersion,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Voice transcript processing failed' }, { status: 500 });
  }
}
