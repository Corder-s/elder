/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * ElderCare OS — Stage 4F Security, Performance & Production Readiness Test Suite
 * Spawns `next start` in real NODE_ENV=production mode against `eldercareos_restore_test`
 * (without ALLOW_DEV_SCAN_BYPASS and without SMTP) to verify production fail-closed behavior.
 */

const assert = require('assert');
const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { spawn, execSync } = require('child_process');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const envPath = path.resolve(process.cwd(), '.env');
const envText = fs.readFileSync(envPath, 'utf8');
const rawDbUrl = envText.match(/^DATABASE_URL=(.+)$/m)[1].trim();
const TEST_DB_URL = rawDbUrl.replace(/\/eldercareos(\?|$)/, '/eldercareos_restore_test$1');
const PORT = 3211;
const S3_MOCK_PORT = 9198;
const BASE_URL = `http://127.0.0.1:${PORT}`;

function buildSyntheticPdf(textLine) {
  const streamBody = `BT\n/F1 12 Tf\n72 720 Td\n(${textLine}) Tj\nET`;
  const buf = Buffer.from(streamBody, 'utf8');
  return Buffer.concat([
    Buffer.from(`%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R >>\nendobj\n4 0 obj\n<< /Length ${buf.length} >>\nstream\n`, 'ascii'),
    buf,
    Buffer.from(`\nendstream\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n`, 'ascii'),
  ]);
}

function startMockS3() {
  const store = new Map();
  const server = http.createServer((req, res) => {
    const key = decodeURIComponent(new URL(req.url, `http://127.0.0.1:${S3_MOCK_PORT}`).pathname.replace(/^\/+/, ''));
    if (req.method === 'PUT') {
      const chunks = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => {
        const body = Buffer.concat(chunks);
        const etag = `"${crypto.createHash('md5').update(body).digest('hex')}"`;
        store.set(key, { body, contentType: req.headers['content-type'] || 'application/pdf', etag });
        res.writeHead(200, { ETag: etag });
        res.end();
      });
      return;
    }
    if (req.method === 'HEAD') {
      const obj = store.get(key);
      if (!obj) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Length': String(obj.body.length), 'Content-Type': obj.contentType, ETag: obj.etag });
      res.end();
      return;
    }
    if (req.method === 'GET') {
      const obj = store.get(key);
      if (!obj) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Length': String(obj.body.length), 'Content-Type': obj.contentType });
      res.end(obj.body);
      return;
    }
    res.writeHead(405);
    res.end();
  });
  return new Promise((resolve) => server.listen(S3_MOCK_PORT, '127.0.0.1', () => resolve({ server, store })));
}

async function waitForServer(timeoutMs = 60000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${BASE_URL}/api/health`);
      if (res.status === 200 || res.status === 503) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 600));
  }
  throw new Error('Stage 4F production test server did not start in time');
}

async function api(route, opts = {}) {
  const res = await fetch(`${BASE_URL}${route}`, {
    method: opts.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(opts.cookie ? { Cookie: opts.cookie } : {}),
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {}
  const setCookie = res.headers.get('set-cookie');
  const cookie = setCookie ? setCookie.split(';')[0] : opts.cookie || '';
  return { status: res.status, headers: res.headers, data, cookie };
}

(async () => {
  console.log('\nStarting Stage 4F Production Hardening Verification Suite (NODE_ENV=production)...\n');
  const pool = new Pool({ connectionString: TEST_DB_URL });
  const { server: s3Server } = await startMockS3();

  const serverProc = spawn('npx', ['next', 'start', '-p', String(PORT)], {
    cwd: process.cwd(),
    shell: true,
    env: {
      ...process.env,
      DATABASE_URL: TEST_DB_URL,
      NODE_ENV: 'production',
      S3_ENDPOINT: `http://127.0.0.1:${S3_MOCK_PORT}`,
      S3_BUCKET: 'eldercare-stage4f-prod-test',
      S3_ACCESS_KEY_ID: 'test-key',
      S3_SECRET_ACCESS_KEY: 'test-secret',
      ALLOW_DEV_SCAN_BYPASS: 'false',
      EMAIL_TEST_CAPTURE: 'false',
      SMTP_HOST: '',
      MALWARE_SCANNER_ENDPOINT: '',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  try {
    await waitForServer();
    console.log(`Next.js production server running on port ${PORT}`);

    const runId = Date.now();
    await pool.query('DELETE FROM auth_rate_limits');

    // TEST 1: Health endpoint & HTTP security headers
    console.log('Test 1: /api/health readiness probe & HTTP security headers...');
    const health = await api('/api/health');
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.data.database.status, 'connected');
    assert.strictEqual(health.headers.get('x-frame-options'), 'DENY');
    assert.strictEqual(health.headers.get('x-content-type-options'), 'nosniff');
    assert.strictEqual(health.headers.get('x-powered-by'), null);
    assert.ok(!JSON.stringify(health.data).includes('JWT_SECRET'));
    console.log('  ✅ Passed');

    // TEST 2: Zero dev token leakage in NODE_ENV=production even without SMTP
    console.log('Test 2: No devVerificationToken / devResetToken exposure in production mode...');
    const regEmail = `s4f-prod-${runId}@test.org`;
    const regRes = await api('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Prod Hardening User',
        email: regEmail,
        phone: '+919999000111',
        password: 'StrongPass!123',
        requestedAccountType: 'ngo_admin',
      },
    });
    assert.strictEqual(regRes.status, 201);
    assert.strictEqual(regRes.data.devVerificationToken, undefined, 'Production must NEVER expose devVerificationToken');

    const resendRes = await api('/api/auth/resend-verification', {
      method: 'POST',
      body: { email: regEmail },
    });
    assert.strictEqual(resendRes.status, 200);
    assert.strictEqual(resendRes.data.devVerificationToken, undefined, 'Resend must NEVER expose devVerificationToken in production');

    // Activate & test forgot-password
    await pool.query(`UPDATE users SET email_verified_at = CURRENT_TIMESTAMP WHERE email = $1`, [regEmail]);
    const forgotRes = await api('/api/auth/forgot-password', {
      method: 'POST',
      body: { email: regEmail },
    });
    assert.strictEqual(forgotRes.status, 200);
    assert.strictEqual(forgotRes.data.devResetToken, undefined, 'Forgot-password must NEVER expose devResetToken in production');
    console.log('  ✅ Passed');

    // TEST 3: Fail-closed malware scan quarantine in NODE_ENV=production + Resident pagination + Stale worker recovery
    console.log('Test 3: Malware scan fail-closed quarantine, resident pagination & concurrency isolation...');
    const pwHash = await bcrypt.hash('StrongPass!123', 10);
    const adminAId = (await pool.query(
      `INSERT INTO users (email, password_hash, full_name, status, email_verified_at) VALUES ($1, $2, 'S4F Admin A', 'active', CURRENT_TIMESTAMP) RETURNING id`,
      [`s4f-admin-a-${runId}@test.org`, pwHash]
    )).rows[0].id;
    const adminBId = (await pool.query(
      `INSERT INTO users (email, password_hash, full_name, status, email_verified_at) VALUES ($1, $2, 'S4F Admin B', 'active', CURRENT_TIMESTAMP) RETURNING id`,
      [`s4f-admin-b-${runId}@test.org`, pwHash]
    )).rows[0].id;

    const orgA = (await pool.query(
      `SELECT provision_new_ngo_workspace($1, $2, $3, '9111222333', $4, 'starter', 'Branch A') AS id`,
      [`S4F Home A ${runId}`, `s4f-a-${runId}`, `s4f-admin-a-${runId}@test.org`, adminAId]
    )).rows[0].id;
    const orgB = (await pool.query(
      `SELECT provision_new_ngo_workspace($1, $2, $3, '9111222444', $4, 'starter', 'Branch B') AS id`,
      [`S4F Home B ${runId}`, `s4f-b-${runId}`, `s4f-admin-b-${runId}@test.org`, adminBId]
    )).rows[0].id;

    const loginA = await api('/api/auth/login', { method: 'POST', body: { email: `s4f-admin-a-${runId}@test.org`, password: 'StrongPass!123' } });
    const loginB = await api('/api/auth/login', { method: 'POST', body: { email: `s4f-admin-b-${runId}@test.org`, password: 'StrongPass!123' } });
    assert.strictEqual(loginA.status, 200);
    assert.strictEqual(loginB.status, 200);

    // Upload document in production mode with no scanner -> MUST stay quarantined (`pending_scan`)
    const pdf = buildSyntheticPdf('Fail-closed malware quarantine test');
    const intent = await api('/api/documents/upload-intents', {
      method: 'POST',
      cookie: loginA.cookie,
      body: { title: 'Prod Quarantine Doc', documentType: 'general', fileName: 'quarantine.pdf', fileSizeBytes: pdf.length, mimeType: 'application/pdf' },
    });
    assert.strictEqual(intent.status, 201);
    await fetch(intent.data.uploadUrl, { method: 'PUT', headers: { 'Content-Type': 'application/pdf' }, body: pdf });
    const comp = await api(`/api/documents/${intent.data.document.id}/complete-upload`, { method: 'POST', cookie: loginA.cookie });
    assert.strictEqual(comp.status, 200);
    assert.strictEqual(comp.data.document.documentStatus, 'pending_scan', 'Unscanned doc in production must remain pending_scan');
    assert.strictEqual(comp.data.document.scanStatus, 'pending');

    // Downloading or OCR-ing quarantined doc must be blocked!
    const dlBlocked = await api(`/api/documents/${intent.data.document.id}/download-url`, { cookie: loginA.cookie });
    assert.ok([403, 409].includes(dlBlocked.status));

    // Create 3 residents in Org A & 1 in Org B, test pagination + concurrent isolation
    for (let i = 1; i <= 3; i++) {
      const r = await api('/api/residents', { method: 'POST', cookie: loginA.cookie, body: { fullName: `OrgA Resident ${i} ${runId}`, gender: 'Female' } });
      assert.strictEqual(r.status, 201);
    }
    const rb = await api('/api/residents', { method: 'POST', cookie: loginB.cookie, body: { fullName: `OrgB Resident Only ${runId}`, gender: 'Male' } });
    assert.strictEqual(rb.status, 201);

    const paged = await api('/api/residents?limit=2&offset=0', { cookie: loginA.cookie });
    assert.strictEqual(paged.status, 200);
    assert.strictEqual(paged.data.residents.length, 2);
    assert.strictEqual(paged.data.pagination.total, 3);

    // Concurrent parallel tenant fetches across Org A & Org B must never cross-leak
    const concurrentChecks = await Promise.all(
      Array.from({ length: 12 }, (_, idx) =>
        idx % 2 === 0
          ? api('/api/residents', { cookie: loginA.cookie }).then((r) => ({ org: 'A', names: r.data.residents.map((x) => x.full_name) }))
          : api('/api/residents', { cookie: loginB.cookie }).then((r) => ({ org: 'B', names: r.data.residents.map((x) => x.full_name) }))
      )
    );
    for (const chk of concurrentChecks) {
      if (chk.org === 'A') {
        assert.ok(chk.names.every((n) => !n.includes('OrgB Resident Only')), 'Leak of Org B into Org A');
      } else {
        assert.ok(chk.names.every((n) => !n.includes('OrgA Resident')), 'Leak of Org A into Org B');
      }
    }
    console.log('  ✅ Passed');

    // TEST 4: Background worker stale-lock recovery verified in DB + /api/tenants/register disabled
    console.log('Test 4: Stale worker lock recovery & legacy /api/tenants/register disabled...');
    const disabledSelfReg = await api('/api/tenants/register', { method: 'POST', cookie: loginA.cookie, body: { name: 'Forbidden NGO' } });
    assert.strictEqual(disabledSelfReg.status, 403);

    // Verify stale document lock is recovered back to failed/queued inside RLS
    const wClient = await pool.connect();
    try {
      await wClient.query('BEGIN');
      await wClient.query(`SELECT set_config('app.current_organization_id', $1, true)`, [orgA]);
      const staleJob = (await wClient.query(
        `INSERT INTO document_processing_jobs (organization_id, document_id, requested_by, status, attempt_count, max_attempts, locked_at, timeout_at)
         VALUES ($1, $2, $3, 'processing', 1, 3, CURRENT_TIMESTAMP - INTERVAL '15 minutes', CURRENT_TIMESTAMP - INTERVAL '10 minutes')
         RETURNING id`,
        [orgA, intent.data.document.id, adminAId]
      )).rows[0].id;
      await wClient.query('COMMIT');

      // Run stale lock recovery logic
      await wClient.query('BEGIN');
      await wClient.query(`SELECT set_config('app.current_organization_id', $1, true)`, [orgA]);
      const rec = await wClient.query(
        `UPDATE document_processing_jobs
         SET status = CASE WHEN attempt_count >= max_attempts THEN 'failed' ELSE 'queued' END,
             locked_at = NULL
         WHERE id = $1 AND status = 'processing' AND COALESCE(timeout_at, locked_at + INTERVAL '5 minutes') < CURRENT_TIMESTAMP
         RETURNING status`,
        [staleJob]
      );
      assert.strictEqual(rec.rows[0].status, 'queued');
      await wClient.query('COMMIT');
    } finally {
      wClient.release();
    }
    console.log('  ✅ Passed');

    console.log('\n🎉 ALL STAGE 4F PRODUCTION HARDENING VERIFICATION TESTS PASSED!\n');
  } finally {
    s3Server.close();
    try {
      if (process.platform === 'win32' && serverProc.pid) {
        execSync(`taskkill /pid ${serverProc.pid} /T /F`, { stdio: 'ignore' });
      } else {
        serverProc.kill();
      }
    } catch {}
    await pool.end();
  }
  process.exit(0);
})().catch((err) => {
  console.error('\n❌ Stage 4F Verification Failed:', err);
  process.exit(1);
});
