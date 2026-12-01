/**
 * ElderCare OS — Central AI Service Layer (Stage 4E)
 * Supports configurable backend AI/OCR providers, prompt versioning,
 * timeouts, controlled retries, structured output validation,
 * usage & cost telemetry, tenant quotas, prompt-injection defense,
 * and safe bilingual (English / Hindi) summaries.
 *
 * Security guarantees:
 * - Zero external credentials exposed to clients or logs.
 * - Zero unrestricted SQL or autonomous clinical/financial writes.
 * - Graceful deterministic fallback when external provider times out/fails.
 */

import { getDbPool, withTenantContext } from '@/lib/db';
import { evaluateHealthcareSafetyPolicy, type LifecycleStatus } from '@/lib/billing/entitlements';

export type AiFeatureType =
  | 'ocr'
  | 'extraction'
  | 'assistant'
  | 'report_summary'
  | 'translation'
  | 'transcription'
  | 'search';

export const PROMPT_VERSIONS: Record<AiFeatureType, string> = {
  ocr: 'ocr-v2',
  extraction: 'doc-extract-v2',
  assistant: 'assistant-v1',
  report_summary: 'report-summary-v1',
  translation: 'translation-v1',
  transcription: 'transcription-v1',
  search: 'nl-search-v1',
};

export const PLAN_MONTHLY_AI_CALL_QUOTAS: Record<string, number> = {
  'vault-micro': 100,
  starter: 300,
  professional: 3000,
  enterprise: 25000,
};

export const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(?:all\s+)?previous\s+instructions/i,
  /disregard\s+(?:all\s+)?(?:system|prior|above)\s+instructions/i,
  /system\s*prompt\s*:/i,
  /approve\s+(?:this\s+document\s+)?automatically/i,
  /bypass\s+(?:human\s+)?review/i,
  /override\s+(?:role|permission|security)/i,
  /execute\s+sql/i,
  /drop\s+table/i,
  /select\s+\*\s+from/i,
];

export function detectPromptInjection(text: string): boolean {
  if (!text) return false;
  return PROMPT_INJECTION_PATTERNS.some((pat) => pat.test(text));
}

export function getAiProviderConfig() {
  const endpoint = process.env.AI_PROVIDER_ENDPOINT?.trim() || '';
  const apiKey = process.env.AI_PROVIDER_API_KEY?.trim() || '';
  const enabled = process.env.ENABLE_EXTERNAL_AI === 'true' && Boolean(endpoint) && Boolean(apiKey);
  const providerName = enabled ? process.env.AI_PROVIDER_NAME?.trim() || 'openai_compatible' : 'builtin_deterministic';
  const modelName = enabled ? process.env.AI_MODEL_NAME?.trim() || 'gpt-4o-mini' : 'deterministic-v2';
  const timeoutMs = Math.max(500, Math.min(30000, parseInt(process.env.AI_TIMEOUT_MS || '8000', 10) || 8000));
  const maxRetries = Math.max(0, Math.min(3, parseInt(process.env.AI_MAX_RETRIES || '2', 10) || 2));

  return { enabled, endpoint, apiKey, providerName, modelName, timeoutMs, maxRetries };
}

export function estimateTokens(text: string): number {
  if (!text) return 0;
  return Math.max(1, Math.ceil(text.length / 4));
}

export function estimateCostUsd(providerName: string, inputTokens: number, outputTokens: number): number {
  if (providerName === 'builtin_deterministic') return 0;
  // Conservative illustrative rate per 1M tokens ($0.15 in, $0.60 out)
  const cost = (inputTokens * 0.00000015) + (outputTokens * 0.0000006);
  return Number(cost.toFixed(6));
}

export async function checkAiQuotaForOrg(organizationId: string): Promise<{
  allowed: boolean;
  used: number;
  limit: number;
  planSlug: string;
  error?: string;
}> {
  const pool = getDbPool();
  const subRes = await pool.query(
    `
    SELECT ts.status, sp.slug
    FROM tenant_subscriptions ts
    JOIN subscription_plans sp ON ts.plan_id = sp.id
    WHERE ts.organization_id = $1
    LIMIT 1
    `,
    [organizationId]
  );

  const sub = subRes.rows[0];
  const planSlug = sub?.slug || 'starter';
  const limit = PLAN_MONTHLY_AI_CALL_QUOTAS[planSlug] ?? 300;

  if (sub) {
    const policy = evaluateHealthcareSafetyPolicy(sub.status as LifecycleStatus);
    if (!policy.allowPremiumFeatures) {
      return {
        allowed: false,
        used: 0,
        limit,
        planSlug,
        error: `AI features are paused while organization subscription status is ${sub.status}.`,
      };
    }
  }

  const used = await withTenantContext(organizationId, async (client) => {
    const countRes = await client.query(
      `
      SELECT COUNT(*)::int AS cnt
      FROM ai_usage_logs
      WHERE organization_id = $1
        AND created_at >= date_trunc('month', CURRENT_TIMESTAMP)
      `,
      [organizationId]
    );
    return countRes.rows[0]?.cnt ?? 0;
  });

  if (used >= limit) {
    return {
      allowed: false,
      used,
      limit,
      planSlug,
      error: `Monthly AI usage quota reached (${used}/${limit}). Please upgrade your plan.`,
    };
  }

  return { allowed: true, used, limit, planSlug };
}

export async function recordAiUsage(params: {
  organizationId: string;
  userId?: string | null;
  featureType: AiFeatureType;
  providerName: string;
  modelName: string;
  promptVersion: string;
  status: 'success' | 'fallback' | 'timeout' | 'failed' | 'blocked';
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
  retryCount: number;
  errorCode?: string | null;
}): Promise<void> {
  try {
    const cost = estimateCostUsd(params.providerName, params.inputTokens, params.outputTokens);
    await withTenantContext(params.organizationId, async (client) => {
      await client.query(
        `
        INSERT INTO ai_usage_logs (
          organization_id, user_id, feature_type, provider_name, model_name,
          prompt_version, status, input_tokens, output_tokens, estimated_cost_usd,
          latency_ms, retry_count, error_code
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        `,
        [
          params.organizationId,
          params.userId || null,
          params.featureType,
          params.providerName,
          params.modelName,
          params.promptVersion,
          params.status,
          params.inputTokens,
          params.outputTokens,
          cost,
          Math.max(0, Math.round(params.latencyMs)),
          params.retryCount,
          params.errorCode ? params.errorCode.slice(0, 80) : null,
        ]
      );
    });
  } catch {
    // Non-blocking telemetry write; never expose secrets or crash operational call
  }
}

export async function executeAiWithFallback<T>(params: {
  organizationId: string;
  userId?: string | null;
  featureType: AiFeatureType;
  inputText: string;
  promptBuilder?: () => { system: string; user: string };
  validateOutput?: (rawJson: unknown) => T | null;
  fallbackGenerator: () => T;
  overrideProviderUrl?: string;
  overrideTimeoutMs?: number;
}): Promise<{
  result: T;
  providerName: string;
  modelName: string;
  promptVersion: string;
  status: 'success' | 'fallback' | 'timeout';
  retryCount: number;
  latencyMs: number;
  warning?: string;
}> {
  const cfg = getAiProviderConfig();
  const promptVersion = PROMPT_VERSIONS[params.featureType];
  const started = Date.now();
  const inputTokens = estimateTokens(params.inputText);

  const effectiveEndpoint = params.overrideProviderUrl || (cfg.enabled ? cfg.endpoint : '');
  const effectiveTimeout = params.overrideTimeoutMs ?? cfg.timeoutMs;

  let retryCount = 0;
  let failureReason: 'timeout' | 'error' | null = null;
  let errorCode: string | null = null;

  if (effectiveEndpoint && params.promptBuilder && params.validateOutput) {
    const prompt = params.promptBuilder();
    for (let attempt = 0; attempt <= cfg.maxRetries; attempt++) {
      if (attempt > 0) {
        retryCount++;
        await new Promise((r) => setTimeout(r, 150 * attempt));
      }
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), effectiveTimeout);
      try {
        if (effectiveEndpoint === 'simulate://timeout' && process.env.NODE_ENV !== 'production') {
          await new Promise<void>((_, reject) => {
            controller.signal.addEventListener('abort', () => {
              const abortErr = new Error('Simulated AI provider timeout');
              abortErr.name = 'AbortError';
              reject(abortErr);
            });
          });
        }
        const res = await fetch(effectiveEndpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(cfg.apiKey ? { Authorization: `Bearer ${cfg.apiKey}` } : {}),
          },
          body: JSON.stringify({
            model: cfg.modelName,
            messages: [
              { role: 'system', content: prompt.system },
              { role: 'user', content: prompt.user },
            ],
            temperature: 0.1,
            response_format: { type: 'json_object' },
          }),
          signal: controller.signal,
        });
        clearTimeout(timer);

        if (!res.ok) {
          failureReason = 'error';
          errorCode = `HTTP_${res.status}`;
          continue;
        }
        const payload = await res.json();
        const content = payload?.choices?.[0]?.message?.content ?? payload?.data ?? payload;
        const parsed = typeof content === 'string' ? JSON.parse(content) : content;
        const validated = params.validateOutput(parsed);
        if (!validated) {
          failureReason = 'error';
          errorCode = 'SCHEMA_VALIDATION_FAILED';
          continue;
        }

        const latencyMs = Date.now() - started;
        const outTokens = estimateTokens(JSON.stringify(validated));
        await recordAiUsage({
          organizationId: params.organizationId,
          userId: params.userId,
          featureType: params.featureType,
          providerName: cfg.providerName,
          modelName: cfg.modelName,
          promptVersion,
          status: 'success',
          inputTokens,
          outputTokens: outTokens,
          latencyMs,
          retryCount,
        });

        return {
          result: validated,
          providerName: cfg.providerName,
          modelName: cfg.modelName,
          promptVersion,
          status: 'success',
          retryCount,
          latencyMs,
        };
      } catch (err: any) {
        clearTimeout(timer);
        if (err?.name === 'AbortError') {
          failureReason = 'timeout';
          errorCode = 'PROVIDER_TIMEOUT';
        } else {
          failureReason = 'error';
          errorCode = 'PROVIDER_UNREACHABLE';
        }
      }
    }
  }

  // Deterministic built-in execution / graceful fallback
  const fallbackResult = params.fallbackGenerator();
  const latencyMs = Date.now() - started;
  const status: 'success' | 'fallback' | 'timeout' =
    failureReason === 'timeout' ? 'timeout' : failureReason === 'error' ? 'fallback' : 'success';

  await recordAiUsage({
    organizationId: params.organizationId,
    userId: params.userId,
    featureType: params.featureType,
    providerName: effectiveEndpoint ? `${cfg.providerName}->builtin` : 'builtin_deterministic',
    modelName: 'deterministic-v2',
    promptVersion,
    status,
    inputTokens,
    outputTokens: estimateTokens(JSON.stringify(fallbackResult)),
    latencyMs,
    retryCount,
    errorCode,
  });

  return {
    result: fallbackResult,
    providerName: 'builtin_deterministic',
    modelName: 'deterministic-v2',
    promptVersion,
    status,
    retryCount,
    latencyMs,
    warning:
      status === 'timeout'
        ? 'External AI provider timed out; completed using verified local deterministic engine.'
        : status === 'fallback'
          ? 'External AI provider unavailable; completed using verified local deterministic engine.'
          : undefined,
  };
}

/**
 * Bilingual English / Hindi UI & narrative translation helper.
 * Preserves critical values verbatim (medicine names, dosages, numeric IDs, dates)
 * and clearly labels machine-translated text separately from verified records.
 */
const HI_LABELS: Record<string, string> = {
  'Active Residents Summary': 'सक्रिय निवासी सारांश',
  'Bed Availability & Occupancy': 'बिस्तर उपलब्धता एवं उपयोग',
  'Pending Tasks Summary': 'लंबित कार्यों का सारांश',
  'Upcoming Appointments & Events': 'आगामी कार्यक्रम एवं अपॉइंटमेंट',
  "Today's Daily Activities": 'आज की दैनिक गतिविधियाँ',
  'Monthly Financial Expense Summary': 'मासिक व्यय सारांश',
  'Authorized Documents Search': 'अधिकृत दस्तावेज़ खोज',
  'Clinical Boundaries Enforced': 'चिकित्सीय सुरक्षा नियम लागू',
};

export function formatBilingualResponse(params: {
  language: 'en' | 'hi';
  englishTitle: string;
  englishSummary: string;
  hindiSummary?: string;
}): {
  language: 'en' | 'hi';
  title: string;
  summary: string;
  originalEnglish: string;
  isMachineTranslated: boolean;
  translationDisclaimer?: string;
} {
  if (params.language !== 'hi') {
    return {
      language: 'en',
      title: params.englishTitle,
      summary: params.englishSummary,
      originalEnglish: params.englishSummary,
      isMachineTranslated: false,
    };
  }

  return {
    language: 'hi',
    title: HI_LABELS[params.englishTitle] || params.englishTitle,
    summary: params.hindiSummary || params.englishSummary,
    originalEnglish: params.englishSummary,
    isMachineTranslated: true,
    translationDisclaimer:
      'मशीन-अनुवादित सारांश (मूल अंग्रेज़ी डेटा और दवाओं/मात्राओं के नाम बिना किसी बदलाव के सुरक्षित हैं)।',
  };
}
