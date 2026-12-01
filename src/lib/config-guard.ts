/**
 * ElderCare OS — Runtime & Production Security Configuration Guard
 * Detects unsafe defaults, missing secrets, or dev bypass flags before serving production traffic.
 */

export interface ConfigValidationReport {
  environment: string;
  isProduction: boolean;
  readyForProductionTraffic: boolean;
  criticalErrors: string[];
  warnings: string[];
}

const INSECURE_PLACEHOLDERS = ['placeholder', 'changeme', 'replace-with', 'test-secret', 'your-secret'];

function looksInsecure(val: string | undefined): boolean {
  if (!val || val.trim().length === 0) return true;
  const lower = val.toLowerCase();
  return INSECURE_PLACEHOLDERS.some((p) => lower.includes(p));
}

export function validateRuntimeConfig(): ConfigValidationReport {
  const environment = process.env.NODE_ENV || 'development';
  const isProduction = environment === 'production';
  const criticalErrors: string[] = [];
  const warnings: string[] = [];

  const jwt = process.env.JWT_SECRET;
  if (!jwt || jwt.length < 32 || (isProduction && looksInsecure(jwt))) {
    criticalErrors.push('JWT_SECRET must be >= 32 characters and non-placeholder.');
  }

  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    criticalErrors.push('DATABASE_URL is not set.');
  } else if (isProduction && dbUrl.includes('postgres:') && !dbUrl.includes('eldercare_app')) {
    warnings.push('Production DATABASE_URL should connect as non-superuser role eldercare_app.');
  }

  const appUrl = process.env.APP_URL || '';
  if (isProduction && !appUrl.startsWith('https://')) {
    warnings.push('APP_URL should use https:// in production so Secure cookies and links are enforced.');
  }

  if (process.env.ALLOW_DEV_SCAN_BYPASS === 'true') {
    const msg = 'ALLOW_DEV_SCAN_BYPASS=true must never be enabled in public production.';
    if (isProduction) warnings.push(msg);
  }

  if (!process.env.MALWARE_SCANNER_ENDPOINT) {
    warnings.push('MALWARE_SCANNER_ENDPOINT not configured; uploaded documents will remain quarantined in pending_scan in production.');
  }
  if (!process.env.SMTP_HOST) {
    warnings.push('SMTP_HOST not configured; transactional email delivery disabled.');
  }
  if (!process.env.S3_BUCKET || !process.env.S3_ACCESS_KEY_ID || !process.env.S3_SECRET_ACCESS_KEY) {
    warnings.push('Object storage (S3_BUCKET / S3_ACCESS_KEY_ID / S3_SECRET_ACCESS_KEY) not configured.');
  }
  if (process.env.ENABLE_EXTERNAL_AI === 'true' && (!process.env.AI_PROVIDER_ENDPOINT || !process.env.AI_PROVIDER_API_KEY)) {
    criticalErrors.push('ENABLE_EXTERNAL_AI=true requires AI_PROVIDER_ENDPOINT and AI_PROVIDER_API_KEY.');
  }
  if (process.env.RAZORPAY_LIVE_MODE === 'true' && (!process.env.RAZORPAY_WEBHOOK_SECRET || looksInsecure(process.env.RAZORPAY_WEBHOOK_SECRET))) {
    criticalErrors.push('RAZORPAY_LIVE_MODE=true requires a valid RAZORPAY_WEBHOOK_SECRET.');
  }

  const readyForProductionTraffic =
    criticalErrors.length === 0 &&
    (!isProduction || (Boolean(process.env.SMTP_HOST) && Boolean(process.env.S3_BUCKET) && Boolean(process.env.MALWARE_SCANNER_ENDPOINT) && appUrl.startsWith('https://')));

  return {
    environment,
    isProduction,
    readyForProductionTraffic,
    criticalErrors,
    warnings,
  };
}

export function assertSafeProductionStartup(): void {
  if (process.env.STRICT_PROD_CONFIG === 'true') {
    const report = validateRuntimeConfig();
    if (!report.readyForProductionTraffic) {
      throw new Error(
        `Unsafe production configuration blocked startup: ${[...report.criticalErrors, ...report.warnings].join(' | ')}`
      );
    }
  }
}
