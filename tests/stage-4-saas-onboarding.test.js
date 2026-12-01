/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * ElderCare OS — Stage 4 App-First Hybrid NGO Onboarding, Governance & Setup Wizard Test Suite
 * Runs against isolated sandbox database (eldercareos_restore_test).
 */

const assert = require('assert');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const envPath = path.resolve(process.cwd(), '.env');
const envText = fs.readFileSync(envPath, 'utf8');
const rawDbUrl = envText.match(/^DATABASE_URL=(.+)$/m)[1].trim();
const TEST_DB_URL = rawDbUrl.replace(/\/eldercareos(\?|$)/, '/eldercareos_restore_test$1');
const PORT = 3208;
const BASE_URL = `http://127.0.0.1:${PORT}`;

function base32Decode(str) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const clean = str.toUpperCase().replace(/=+$/, '').replace(/\s+/g, '');
  let bits = 0;
  let value = 0;
  const out = [];
  for (const ch of clean) {
    const idx = alphabet.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

function generateTotp(secretBase32) {
  const key = base32Decode(secretBase32);
  const counter = Math.floor(Date.now() / 1000 / 30);
  const buf = Buffer.alloc(8);
  buf.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
  buf.writeUInt32BE(counter >>> 0, 4);
  const hmac = crypto.createHmac('sha1', key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code = ((hmac[offset] & 0x7f) << 24) | ((hmac[offset + 1] & 0xff) << 16) | ((hmac[offset + 2] & 0xff) << 8) | (hmac[offset + 3] & 0xff);
  return String(code % 1000000).padStart(6, '0');
}

async function waitForServer(timeoutMs = 90000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${BASE_URL}/login`);
      if (res.status === 200) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 800));
  }
  throw new Error('Test server did not start in time');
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
  return { status: res.status, data, cookie };
}

(async () => {
  console.log('\nStarting Stage 4 App-First SaaS Onboarding & Setup Test Suite on eldercareos_restore_test...\n');
  const pool = new Pool({ connectionString: TEST_DB_URL });

  const serverProc = spawn('pnpm', ['dev', '-p', String(PORT)], {
    cwd: process.cwd(),
    shell: true,
    env: {
      ...process.env,
      DATABASE_URL: TEST_DB_URL,
      EMAIL_TEST_CAPTURE: 'false',
      NODE_ENV: 'development',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  try {
    await waitForServer();
    console.log(`Next.js Stage 4 test server running on port ${PORT}`);

    const runId = Date.now();
    await pool.query(`DELETE FROM auth_rate_limits`);
    const repEmail = `s4-rep-${runId}@test.org`;
    const otherUserEmail = `s4-other-${runId}@test.org`;
    const poEmail = `s4-po-${runId}@test.org`;
    const empEmail = `s4-emp-${runId}@test.org`;
    const ngoSlug = `s4-seva-${runId}`;
    const regNo = `REG-S4-${runId}`;

    const pwHash = await bcrypt.hash('StrongPass!123', 10);
    await pool.query(
      `INSERT INTO users (email, password_hash, full_name, is_platform_admin, status, email_verified_at) VALUES ($1, $2, 'Stage4 PO', true, 'active', CURRENT_TIMESTAMP)`,
      [poEmail, pwHash]
    );
    await pool.query(
      `INSERT INTO users (email, password_hash, full_name, is_platform_admin, status, email_verified_at) VALUES ($1, $2, 'Other User', false, 'active', CURRENT_TIMESTAMP)`,
      [otherUserEmail, pwHash]
    );

    // TEST 1: Public registration -> email verification -> unverified blocked from NGO application
    console.log('Test 1: Representative registers (unverified blocked from NGO application) & verifies email...');
    const regRes = await api('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Asha Trustee',
        email: repEmail,
        phone: '+919999888877',
        password: 'StrongPass!123',
        requestedAccountType: 'ngo_admin',
      },
    });
    assert.strictEqual(regRes.status, 201);
    assert.strictEqual(regRes.data.requiresVerification, true);
    assert.ok(regRes.data.devVerificationToken, 'Verification token required');

    const unverifiedLogin = await api('/api/auth/login', {
      method: 'POST',
      body: { email: repEmail, password: 'StrongPass!123' },
    });
    assert.strictEqual(unverifiedLogin.status, 403);

    const verifRes = await api('/api/auth/verify-email', {
      method: 'POST',
      body: { token: regRes.data.devVerificationToken },
    });
    assert.strictEqual(verifRes.status, 200);

    const repLogin = await api('/api/auth/login', {
      method: 'POST',
      body: { email: repEmail, password: 'StrongPass!123' },
    });
    assert.strictEqual(repLogin.status, 200);
    assert.strictEqual(repLogin.data.session.activeOrgId, null);
    console.log('  ✅ Passed');

    // TEST 2: Submit NGO Application, duplicate rejection, magic-byte doc verification
    console.log('Test 2: NGO application submission, duplicate prevention & document verification...');
    const appRes = await api('/api/ngo-applications', {
      method: 'POST',
      cookie: repLogin.cookie,
      body: {
        ngoName: `Stage4 Seva Home ${runId}`,
        ngoSlug,
        registrationNumber: regNo,
        officialEmail: repEmail,
        officialPhone: '+919999888877',
        addressLine1: '42 Ashram Road',
        city: 'Pune',
        state: 'Maharashtra',
        representativeName: 'Asha Trustee',
        capacityEstimate: 50,
      },
    });
    assert.strictEqual(appRes.status, 201, JSON.stringify(appRes.data));
    const appId = appRes.data.application.id;

    // Duplicate registration / slug must be rejected with 409
    const dupRes = await api('/api/ngo-applications', {
      method: 'POST',
      cookie: repLogin.cookie,
      body: {
        ngoName: `Stage4 Seva Home Dup ${runId}`,
        ngoSlug,
        registrationNumber: regNo,
        officialEmail: repEmail,
        officialPhone: '+919999888877',
        addressLine1: '42 Ashram Road',
        city: 'Pune',
        state: 'Maharashtra',
        representativeName: 'Asha Trustee',
      },
    });
    assert.strictEqual(dupRes.status, 409);

    // Spoofed MIME upload rejected (invalid PDF signature)
    const badDocRes = await api(`/api/ngo-applications/${appId}/documents`, {
      method: 'POST',
      cookie: repLogin.cookie,
      body: {
        documentType: 'registration_certificate',
        fileName: 'reg.pdf',
        mimeType: 'application/pdf',
        contentBase64: Buffer.from('NOT-A-PDF').toString('base64'),
      },
    });
    assert.strictEqual(badDocRes.status, 400);

    // Valid PDF magic signature accepted
    const goodPdf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n');
    const docRes = await api(`/api/ngo-applications/${appId}/documents`, {
      method: 'POST',
      cookie: repLogin.cookie,
      body: {
        documentType: 'registration_certificate',
        fileName: 'trust-deed.pdf',
        mimeType: 'application/pdf',
        contentBase64: goodPdf.toString('base64'),
      },
    });
    assert.strictEqual(docRes.status, 201, JSON.stringify(docRes.data));
    const docId = docRes.data.document.id;

    // Other applicant cannot view or upload to this application
    const otherLogin = await api('/api/auth/login', {
      method: 'POST',
      body: { email: otherUserEmail, password: 'StrongPass!123' },
    });
    const crossAppRead = await api(`/api/ngo-applications/${appId}/documents`, { cookie: otherLogin.cookie });
    assert.strictEqual(crossAppRead.status, 404);

    // Representative cannot self-provision before Platform Owner approval
    const earlyProv = await api(`/api/ngo-applications/${appId}/provision`, {
      method: 'POST',
      cookie: repLogin.cookie,
      body: { planSlug: 'starter' },
    });
    assert.strictEqual(earlyProv.status, 400);
    console.log('  ✅ Passed');

    // TEST 3: Platform Owner governance review (MFA required; cannot manually create NGOs)
    console.log('Test 3: Platform Owner MFA governance review (request info -> resubmit -> approve) & manual NGO creation blocked...');
    const poLogin = await api('/api/auth/login', {
      method: 'POST',
      body: { email: poEmail, password: 'StrongPass!123' },
    });
    assert.strictEqual(poLogin.status, 200);
    const enroll = await api('/api/auth/mfa/enroll', { method: 'POST', cookie: poLogin.cookie });
    assert.strictEqual(enroll.status, 200);
    const poMfa = await api('/api/auth/mfa/verify', {
      method: 'POST',
      cookie: poLogin.cookie,
      body: { code: generateTotp(enroll.data.manualSecret), isEnrollment: true },
    });
    assert.strictEqual(poMfa.status, 200);

    // Manual NGO creation by Platform Owner disabled (403)
    const manualCreate = await api('/api/platform/organizations', {
      method: 'POST',
      cookie: poMfa.cookie,
      body: { name: 'Forbidden Manual', slug: 'forbidden-manual' },
    });
    assert.strictEqual(manualCreate.status, 403);

    // Normal user blocked from Platform Owner application review (403)
    const nonPoApps = await api('/api/platform/applications', { cookie: repLogin.cookie });
    assert.strictEqual(nonPoApps.status, 403);

    // Verify doc + request additional info -> resubmit -> approve
    const verifyDocRes = await api('/api/platform/applications', {
      method: 'PATCH',
      cookie: poMfa.cookie,
      body: { documentId: docId, action: 'verify_document' },
    });
    assert.strictEqual(verifyDocRes.status, 200);

    const reqInfoRes = await api('/api/platform/applications', {
      method: 'PATCH',
      cookie: poMfa.cookie,
      body: { applicationId: appId, action: 'request_info', requestedInfoMessage: 'Confirm capacity' },
    });
    assert.strictEqual(reqInfoRes.status, 200);
    assert.strictEqual(reqInfoRes.data.application.status, 'info_requested');

    const resubmitRes = await api('/api/ngo-applications', {
      method: 'PATCH',
      cookie: repLogin.cookie,
      body: { applicationId: appId, darpanId: 'MH/2026/000999' },
    });
    assert.strictEqual(resubmitRes.status, 200);
    assert.strictEqual(resubmitRes.data.application.status, 'submitted');

    const approveRes = await api('/api/platform/applications', {
      method: 'PATCH',
      cookie: poMfa.cookie,
      body: { applicationId: appId, action: 'approve', reviewNotes: 'Verified trust registration' },
    });
    assert.strictEqual(approveRes.status, 200);
    assert.strictEqual(approveRes.data.application.status, 'approved');
    console.log('  ✅ Passed');

    // TEST 4: Automatic idempotent provisioning & NGO Admin membership
    console.log('Test 4: Approved NGO selects plan -> automatic transactional & idempotent workspace provisioning...');
    const prov1 = await api(`/api/ngo-applications/${appId}/provision`, {
      method: 'POST',
      cookie: repLogin.cookie,
      body: { planSlug: 'starter' },
    });
    assert.strictEqual(prov1.status, 200, JSON.stringify(prov1.data));
    assert.strictEqual(prov1.data.alreadyProvisioned, false);
    assert.strictEqual(prov1.data.session.roleSlug, 'admin');
    const orgId = prov1.data.organizationId;

    // Second provision call is idempotent
    const prov2 = await api(`/api/ngo-applications/${appId}/provision`, {
      method: 'POST',
      cookie: prov1.cookie,
      body: { planSlug: 'starter' },
    });
    assert.strictEqual(prov2.status, 200);
    assert.strictEqual(prov2.data.alreadyProvisioned, true);
    assert.strictEqual(prov2.data.organizationId, orgId);
    console.log('  ✅ Passed');

    // TEST 5: Workspace Setup Wizard (departments, bulk resident import, completion) & employee invitation onboarding
    console.log('Test 5: Setup wizard (departments, resident import, completion) & employee invitation onboarding...');
    const deptRes = await api('/api/setup', {
      method: 'POST',
      cookie: prov1.cookie,
      body: { action: 'create_department', name: 'Geriatric Care Unit', code: 'GCU' },
    });
    assert.strictEqual(deptRes.status, 201);

    const impRes = await api('/api/setup', {
      method: 'POST',
      cookie: prov1.cookie,
      body: {
        action: 'import_residents',
        residents: [{ fullName: 'Synthetic Resident S4', gender: 'Female', ageEstimate: 78, roomNumber: '101' }],
      },
    });
    assert.strictEqual(impRes.status, 201);
    assert.strictEqual(impRes.data.importedCount, 1);

    const completeRes = await api('/api/setup', {
      method: 'POST',
      cookie: prov1.cookie,
      body: { action: 'complete_setup' },
    });
    assert.strictEqual(completeRes.status, 200);
    assert.strictEqual(completeRes.data.setupCompleted, true);

    // Other non-member user still gets 403 accessing this organization's residents or setup
    const crossResidents = await api('/api/residents', { cookie: otherLogin.cookie });
    assert.strictEqual(crossResidents.status, 403);

    // Invite employee & accept invitation
    const staffMeta = await api('/api/staff', { cookie: prov1.cookie });
    const nurseRole = staffMeta.data.roles.find((r) => r.slug === 'nurse');
    const invEmp = await api('/api/staff', {
      method: 'POST',
      cookie: prov1.cookie,
      body: { name: 'Nurse Maya', email: empEmail, roleId: nurseRole.id },
    });
    assert.strictEqual(invEmp.status, 201);

    const accEmp = await api('/api/invitations/accept', {
      method: 'POST',
      body: { token: invEmp.data.devInvitationToken, fullName: 'Nurse Maya', password: 'StrongPass!123' },
    });
    assert.strictEqual(accEmp.status, 200);

    const empLogin = await api('/api/auth/login', {
      method: 'POST',
      body: { email: empEmail, password: 'StrongPass!123' },
    });
    assert.strictEqual(empLogin.status, 200);
    assert.strictEqual(empLogin.data.session.activeOrgId, orgId);
    assert.strictEqual(empLogin.data.session.roleSlug, 'nurse');
    console.log('  ✅ Passed');

    console.log('\n🎉 ALL STAGE 4 HYBRID NGO ONBOARDING, GOVERNANCE, SETUP & ISOLATION TESTS PASSED!\n');
  } finally {
    try {
      if (process.platform === 'win32' && serverProc.pid) {
        require('child_process').execSync(`taskkill /pid ${serverProc.pid} /T /F`, { stdio: 'ignore' });
      } else {
        serverProc.kill();
      }
    } catch {}
    await pool.end();
  }
  process.exit(0);
})().catch((err) => {
  console.error('\n❌ Stage 4 Test Suite Failed:', err);
  process.exit(1);
});
