import { NextResponse } from 'next/server';
import { getDbPool } from '@/lib/db';
import { validateRuntimeConfig } from '@/lib/config-guard';

/**
 * Unauthenticated Readiness & Health Probe
 * Never exposes secrets, PII, tenant names, or internal stack traces.
 */
export async function GET() {
  const cfg = validateRuntimeConfig();
  let dbStatus: 'connected' | 'error' = 'error';
  let dbLatencyMs = -1;

  try {
    const start = Date.now();
    const pool = getDbPool();
    await pool.query('SELECT 1');
    dbLatencyMs = Date.now() - start;
    dbStatus = 'connected';
  } catch {
    dbStatus = 'error';
  }

  const healthy = dbStatus === 'connected' && cfg.criticalErrors.length === 0;
  return NextResponse.json(
    {
      status: healthy ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      database: { status: dbStatus, latencyMs: dbLatencyMs },
      config: {
        environment: cfg.environment,
        readyForProductionTraffic: cfg.readyForProductionTraffic,
        criticalErrorCount: cfg.criticalErrors.length,
        warningCount: cfg.warnings.length,
      },
    },
    { status: healthy ? 200 : 503 }
  );
}
