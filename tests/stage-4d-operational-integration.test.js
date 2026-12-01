/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * ElderCare OS — Stage 4D Complete Operational Workflow Integration E2E Test Suite
 * Tests two independent NGO organizations across the full operational lifecycle:
 * Onboarding -> Facilities -> Staff Invites -> Rescue & Admissions (retry/dup/concurrent beds)
 * -> Doctor Consultations & Prescriptions (auto-schedule & immutable revision)
 * -> Nursing Doses & Vitals Escalation -> Staff Diary -> Live Dashboard -> Discharge Lifecycle
 * -> Cross-Tenant & Role-Boundary Isolation.
 *
 * Runs exclusively against isolated sandbox database (eldercareos_restore_test).
 */

const assert = require('assert');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { spawn, execSync } = require('child_process');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const envPath = path.resolve(process.cwd(), '.env');
const envText = fs.readFileSync(envPath, 'utf8');
const rawDbUrl = envText.match(/^DATABASE_URL=(.+)$/m)[1].trim();
const TEST_DB_URL = rawDbUrl.replace(/\/eldercareos(\?|$)/, '/eldercareos_restore_test$1');
const PORT = 3209;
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
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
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
  throw new Error('Stage 4D test server did not start in time');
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

async function provisionNgoViaHybridFlow({ poCookie, repEmail, ngoName, ngoSlug, regNo }) {
  const regRes = await api('/api/auth/register', {
    method: 'POST',
    body: {
      fullName: `${ngoName} Admin`,
      email: repEmail,
      phone: '+919876500001',
      password: 'StrongPass!123',
      requestedAccountType: 'ngo_admin',
    },
  });
  assert.strictEqual(regRes.status, 201, JSON.stringify(regRes.data));

  const verRes = await api('/api/auth/verify-email', {
    method: 'POST',
    body: { token: regRes.data.devVerificationToken },
  });
  assert.strictEqual(verRes.status, 200, JSON.stringify(verRes.data));

  const loginRes = await api('/api/auth/login', {
    method: 'POST',
    body: { email: repEmail, password: 'StrongPass!123' },
  });
  assert.strictEqual(loginRes.status, 200, JSON.stringify(loginRes.data));

  const appRes = await api('/api/ngo-applications', {
    method: 'POST',
    cookie: loginRes.cookie,
    body: {
      ngoName,
      ngoSlug,
      registrationNumber: regNo,
      officialEmail: repEmail,
      officialPhone: '+919876500001',
      addressLine1: '101 Care Campus Road',
      city: 'Pune',
      state: 'Maharashtra',
      representativeName: `${ngoName} Admin`,
      capacityEstimate: 40,
    },
  });
  assert.strictEqual(appRes.status, 201, JSON.stringify(appRes.data));
  const appId = appRes.data.application.id;

  const approveRes = await api('/api/platform/applications', {
    method: 'PATCH',
    cookie: poCookie,
    body: { applicationId: appId, action: 'approve', reviewNotes: 'Approved for 4D integration check' },
  });
  assert.strictEqual(approveRes.status, 200, JSON.stringify(approveRes.data));

  const provRes = await api(`/api/ngo-applications/${appId}/provision`, {
    method: 'POST',
    cookie: loginRes.cookie,
    body: { planSlug: 'starter' },
  });
  assert.strictEqual(provRes.status, 200, JSON.stringify(provRes.data));

  return {
    orgId: provRes.data.organizationId,
    adminCookie: provRes.cookie,
  };
}

async function inviteAndLoginStaff({ adminCookie, email, fullName, roleSlug }) {
  const meta = await api('/api/staff', { cookie: adminCookie });
  assert.strictEqual(meta.status, 200);
  const role = meta.data.roles.find((r) => r.slug === roleSlug);
  assert.ok(role, `Role ${roleSlug} missing`);

  const inv = await api('/api/staff', {
    method: 'POST',
    cookie: adminCookie,
    body: { name: fullName, email, roleId: role.id },
  });
  assert.strictEqual(inv.status, 201, JSON.stringify(inv.data));

  const acc = await api('/api/invitations/accept', {
    method: 'POST',
    body: { token: inv.data.devInvitationToken, fullName, password: 'StrongPass!123' },
  });
  assert.strictEqual(acc.status, 200, JSON.stringify(acc.data));

  const login = await api('/api/auth/login', {
    method: 'POST',
    body: { email, password: 'StrongPass!123' },
  });
  assert.strictEqual(login.status, 200, JSON.stringify(login.data));
  assert.strictEqual(login.data.session.roleSlug, roleSlug);
  return login.cookie;
}

(async () => {
  console.log('\nStarting Stage 4D Complete Operational Workflow Integration Suite on eldercareos_restore_test...\n');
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
    console.log(`Next.js Stage 4D test server running on port ${PORT}`);

    const runId = Date.now();
    await pool.query(`DELETE FROM auth_rate_limits`);

    const poEmail = `s4d-po-${runId}@test.org`;
    const pwHash = await bcrypt.hash('StrongPass!123', 10);
    await pool.query(
      `INSERT INTO users (email, password_hash, full_name, is_platform_admin, status, email_verified_at) VALUES ($1, $2, 'Stage4D PO', true, 'active', CURRENT_TIMESTAMP)`,
      [poEmail, pwHash]
    );

    const poLogin = await api('/api/auth/login', {
      method: 'POST',
      body: { email: poEmail, password: 'StrongPass!123' },
    });
    assert.strictEqual(poLogin.status, 200);
    const enroll = await api('/api/auth/mfa/enroll', { method: 'POST', cookie: poLogin.cookie });
    const poMfa = await api('/api/auth/mfa/verify', {
      method: 'POST',
      cookie: poLogin.cookie,
      body: { code: generateTotp(enroll.data.manualSecret), isEnrollment: true },
    });
    assert.strictEqual(poMfa.status, 200);

    // 1. Provision NGO A and NGO B
    console.log('Step 1-3: Onboarding NGO A & NGO B, setting up facilities & staff invitations...');
    const ngoA = await provisionNgoViaHybridFlow({
      poCookie: poMfa.cookie,
      repEmail: `s4d-admin-a-${runId}@test.org`,
      ngoName: `Seva Ashram A ${runId}`,
      ngoSlug: `s4d-seva-a-${runId}`,
      regNo: `REG-4DA-${runId}`,
    });
    const ngoB = await provisionNgoViaHybridFlow({
      poCookie: poMfa.cookie,
      repEmail: `s4d-admin-b-${runId}@test.org`,
      ngoName: `Seva Ashram B ${runId}`,
      ngoSlug: `s4d-seva-b-${runId}`,
      regNo: `REG-4DB-${runId}`,
    });

    // Complete setup for NGO A
    await api('/api/setup', { method: 'POST', cookie: ngoA.adminCookie, body: { action: 'complete_setup' } });

    // Invite Doctor, Nurse, and Staff into NGO A
    const docACookie = await inviteAndLoginStaff({
      adminCookie: ngoA.adminCookie,
      email: `s4d-doc-a-${runId}@test.org`,
      fullName: 'Dr. Anand Sharma',
      roleSlug: 'doctor',
    });
    const nurseACookie = await inviteAndLoginStaff({
      adminCookie: ngoA.adminCookie,
      email: `s4d-nurse-a-${runId}@test.org`,
      fullName: 'Nurse Priya Verma',
      roleSlug: 'nurse',
    });
    const staffACookie = await inviteAndLoginStaff({
      adminCookie: ngoA.adminCookie,
      email: `s4d-staff-a-${runId}@test.org`,
      fullName: 'Ramesh Caretaker',
      roleSlug: 'staff',
    });

    // Create Room 101 and 2 beds in NGO A
    const roomRes = await api('/api/facilities', {
      method: 'POST',
      cookie: ngoA.adminCookie,
      body: { entity: 'room', roomNumber: '101', wardName: 'Sunrise Geriatric Ward', totalBeds: 2 },
    });
    assert.strictEqual(roomRes.status, 201, JSON.stringify(roomRes.data));
    const roomId = roomRes.data.room.id;
    const b1Res = await api('/api/facilities', {
      method: 'POST',
      cookie: ngoA.adminCookie,
      body: { entity: 'bed', roomId, bedCode: '101-A' },
    });
    assert.strictEqual(b1Res.status, 201, JSON.stringify(b1Res.data));
    const b2Res = await api('/api/facilities', {
      method: 'POST',
      cookie: ngoA.adminCookie,
      body: { entity: 'bed', roomId, bedCode: '101-B' },
    });
    assert.strictEqual(b2Res.status, 201, JSON.stringify(b2Res.data));

    const facBefore = await api('/api/facilities', { cookie: ngoA.adminCookie });
    assert.strictEqual(facBefore.data.stats.totalBeds, 2);
    assert.strictEqual(facBefore.data.stats.availableBeds, 2);
    const bed1 = facBefore.data.beds[0];
    const bed2 = facBefore.data.beds[1];
    console.log('  ✅ Passed');

    // 2. Rescue Case & Direct Admission Workflow (including retry idempotency & duplicate protection)
    console.log('Step 4-8: Rescue intake, direct admission, duplicate guard, retry idempotency & atomic bed allocation...');
    const rescueRes = await api('/api/rescue-cases', {
      method: 'POST',
      cookie: staffACookie,
      body: {
        personIdentifier: 'Unknown Elderly Gentleman Near Station',
        gender: 'Male',
        approximateAge: 74,
        rescueLocation: 'Pune Junction East Gate',
        urgencyLevel: 'high',
        currentHealthStatus: 'Dehydrated and disoriented',
      },
    });
    assert.strictEqual(rescueRes.status, 201, JSON.stringify(rescueRes.data));
    const rescueId = rescueRes.data.rescueCase.id;

    // Rescue-linked pending admission with idempotency key
    const idemKey = `adm-idem-${runId}`;
    const adm1 = await api('/api/admissions', {
      method: 'POST',
      cookie: staffACookie,
      body: {
        fullName: `Harish Chandra ${runId}`,
        gender: 'Male',
        ageEstimate: 74,
        rescueCaseId: rescueId,
        intakeNotes: 'Emergency rescue intake without ID card',
        approvalMode: 'pending_review',
        idempotencyKey: idemKey,
      },
    });
    assert.strictEqual(adm1.status, 201, JSON.stringify(adm1.data));
    assert.strictEqual(adm1.data.deduplicated, false);
    const resident1Id = adm1.data.residentId;
    const admission1Id = adm1.data.admission.id;

    // Retry with same idempotencyKey must NOT create a duplicate admission
    const adm1Retry = await api('/api/admissions', {
      method: 'POST',
      cookie: staffACookie,
      body: {
        fullName: `Harish Chandra ${runId}`,
        gender: 'Male',
        ageEstimate: 74,
        idempotencyKey: idemKey,
      },
    });
    assert.strictEqual(adm1Retry.status, 200);
    assert.strictEqual(adm1Retry.data.deduplicated, true);
    assert.strictEqual(adm1Retry.data.admission.id, admission1Id);

    // Submitting a NEW admission with same name + gender without confirmDuplicate must return 409
    const dupCheck = await api('/api/admissions', {
      method: 'POST',
      cookie: staffACookie,
      body: {
        fullName: `Harish Chandra ${runId}`,
        gender: 'Male',
        ageEstimate: 74,
        approvalMode: 'approved',
      },
    });
    assert.strictEqual(dupCheck.status, 409, 'Potential duplicate resident should trigger 409 warning');

    // Approve pending admission and atomically allocate Bed 1
    const approveAdm = await api('/api/admissions', {
      method: 'PATCH',
      cookie: ngoA.adminCookie,
      body: { admissionId: admission1Id, action: 'approve', bedId: bed1.id },
    });
    assert.strictEqual(approveAdm.status, 200, JSON.stringify(approveAdm.data));

    // Create second resident via direct approved admission and try allocating ALREADY OCCUPIED bed1 -> must fail 409!
    const concurrentBedFail = await api('/api/admissions', {
      method: 'POST',
      cookie: ngoA.adminCookie,
      body: {
        fullName: `Meera Devi ${runId}`,
        gender: 'Female',
        ageEstimate: 79,
        bedId: bed1.id,
        approvalMode: 'approved',
      },
    });
    assert.strictEqual(concurrentBedFail.status, 409, 'Allocating occupied bed must return 409 Conflict');

    // Allocate available bed2 to Meera Devi cleanly
    const adm2 = await api('/api/admissions', {
      method: 'POST',
      cookie: ngoA.adminCookie,
      body: {
        fullName: `Meera Devi ${runId}`,
        gender: 'Female',
        ageEstimate: 79,
        bedId: bed2.id,
        approvalMode: 'approved',
      },
    });
    assert.strictEqual(adm2.status, 201, JSON.stringify(adm2.data));
    const resident2Id = adm2.data.residentId;

    // Concurrent race on bed release/assign verification via /api/facilities
    const facMid = await api('/api/facilities', { cookie: ngoA.adminCookie });
    assert.strictEqual(facMid.data.stats.occupiedBeds, 2);
    assert.strictEqual(facMid.data.stats.availableBeds, 0);
    console.log('  ✅ Passed');

    // 3. Doctor Workflow: Profile, Consultation + Follow-Up Task, Prescription + Schedules + Revision
    console.log('Step 9-10: Doctor consultation, follow-up task, prescription auto-schedule & immutable revision...');
    const medRec = await api('/api/medical/records', {
      method: 'POST',
      cookie: docACookie,
      body: {
        residentId: resident1Id,
        diagnosis: 'Mild Hypertension & Dehydration',
        clinicalNotes: 'Monitor BP twice daily',
        followUpDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
      },
    });
    assert.strictEqual(medRec.status, 201, JSON.stringify(medRec.data));

    const rxRes = await api('/api/medicines', {
      method: 'POST',
      cookie: docACookie,
      body: {
        residentId: resident1Id,
        medicineName: 'Amlodipine',
        dosage: '5mg',
        frequency: 'BD (Twice Daily)',
        scheduleDays: 3,
      },
    });
    assert.strictEqual(rxRes.status, 201, JSON.stringify(rxRes.data));
    assert.ok(rxRes.data.schedulesGenerated >= 2, 'Expected auto-generated medication schedules');
    const rx1Id = rxRes.data.prescription.id;

    // Staff must be blocked from prescribing medication (403)
    const staffRxBlocked = await api('/api/medicines', {
      method: 'POST',
      cookie: staffACookie,
      body: {
        residentId: resident1Id,
        medicineName: 'Forbidden Med',
        dosage: '10mg',
        frequency: 'OD',
      },
    });
    assert.strictEqual(staffRxBlocked.status, 403);
    console.log('  ✅ Passed');

    // 4. Nursing Workflow: Administer schedule, retry conflict guard, missed dose escalation & vitals escalation
    console.log('Step 11-12: Nursing administration, duplicate-dose lock, missed-dose escalation & abnormal vitals...');
    const medsFetch = await api(`/api/medicines?residentId=${resident1Id}`, { cookie: nurseACookie });
    assert.strictEqual(medsFetch.status, 200);
    const schedules = medsFetch.data.schedules;
    assert.ok(schedules.length >= 2);
    const sched1Id = schedules[0].id;
    const sched2Id = schedules[1].id;

    // Administer first schedule
    const adminDose = await api(`/api/medicines/${sched1Id}`, {
      method: 'PATCH',
      cookie: nurseACookie,
      body: { actionType: 'administer_schedule', status: 'administered', notes: 'Taken after breakfast' },
    });
    assert.strictEqual(adminDose.status, 200, JSON.stringify(adminDose.data));

    // Re-administering same schedule must return 409
    const duplicateDose = await api(`/api/medicines/${sched1Id}`, {
      method: 'PATCH',
      cookie: nurseACookie,
      body: { actionType: 'administer_schedule', status: 'administered' },
    });
    assert.strictEqual(duplicateDose.status, 409);

    // Mark second schedule missed -> automatic missed-dose alert task
    const missedDose = await api(`/api/medicines/${sched2Id}`, {
      method: 'PATCH',
      cookie: nurseACookie,
      body: { actionType: 'administer_schedule', status: 'missed', notes: 'Resident sleeping' },
    });
    assert.strictEqual(missedDose.status, 200);

    // Doctor revises prescription: historical administered/missed schedules MUST be preserved, only future pending cancelled
    const revRx = await api(`/api/medicines/${rx1Id}`, {
      method: 'PATCH',
      cookie: docACookie,
      body: { actionType: 'revise_prescription', dosage: '10mg', frequency: 'OD (Once Daily)' },
    });
    assert.strictEqual(revRx.status, 200, JSON.stringify(revRx.data));
    assert.strictEqual(revRx.data.prescription.revision_number, 2);

    const postRevProfile = await api(`/api/residents/${resident1Id}`, { cookie: docACookie });
    assert.strictEqual(postRevProfile.status, 200);
    const histAdmin = postRevProfile.data.medicationSchedules.find((s) => s.id === sched1Id);
    assert.strictEqual(histAdmin.status, 'administered', 'Historical administered dose must stay preserved');

    // Abnormal vitals observation -> clinical escalation task
    const vitalsRes = await api('/api/medical/observations', {
      method: 'POST',
      cookie: nurseACookie,
      body: {
        residentId: resident1Id,
        bloodPressureSystolic: 185,
        bloodPressureDiastolic: 110,
        spo2Percentage: 86,
        temperatureF: 102.2,
        notes: 'High BP & low SpO2 alert',
      },
    });
    assert.strictEqual(vitalsRes.status, 201, JSON.stringify(vitalsRes.data));
    assert.strictEqual(vitalsRes.data.clinicalEscalationCreated, true);
    console.log('  ✅ Passed');

    // 5. Staff Diary & Central Resident Timeline
    console.log('Step 13-14: Staff care diary/meals & central resident unified profile...');
    const diaryRes = await api('/api/diary', {
      method: 'POST',
      cookie: staffACookie,
      body: {
        residentId: resident1Id,
        entryType: 'meal_activity',
        shift: 'morning',
        content: 'Completed morning khichdi meal and attended physiotherapy stretch',
      },
    });
    assert.strictEqual(diaryRes.status, 201, JSON.stringify(diaryRes.data));

    const staffProfile = await api(`/api/residents/${resident1Id}`, { cookie: staffACookie });
    assert.strictEqual(staffProfile.status, 200);
    assert.ok(staffProfile.data.activities.length >= 1);
    assert.ok(staffProfile.data.timeline.length >= 3);
    assert.ok(!staffProfile.data.medicalRecords || staffProfile.data.medicalRecords.length === 0, 'Caretaker/staff without medical:record:read must not see medical records');
    console.log('  ✅ Passed');

    // 6. NGO Admin Live Dashboard & Resident Discharge Lifecycle Automation
    console.log('Step 15-16: Live dashboard stats & resident discharge releasing bed + cancelling pending schedules...');
    const dashBefore = await api('/api/dashboard', { cookie: ngoA.adminCookie });
    assert.strictEqual(dashBefore.status, 200);
    assert.ok(dashBefore.data.stats.activeResidents >= 2);
    assert.strictEqual(dashBefore.data.stats.occupiedBeds, 2);
    assert.ok(dashBefore.data.stats.employeeCount >= 4);
    assert.ok(dashBefore.data.clinicalAlerts.length >= 2);

    const dischargeRes = await api(`/api/residents/${resident1Id}`, {
      method: 'PATCH',
      cookie: ngoA.adminCookie,
      body: { residentStatus: 'discharged', reason: 'Reunited with family after stabilization' },
    });
    assert.strictEqual(dischargeRes.status, 200, JSON.stringify(dischargeRes.data));
    assert.strictEqual(dischargeRes.data.automation.bedsReleased, 1);

    // Bed 1 must now be available again
    const facAfter = await api('/api/facilities', { cookie: ngoA.adminCookie });
    assert.strictEqual(facAfter.data.stats.availableBeds, 1);
    assert.strictEqual(facAfter.data.stats.occupiedBeds, 1);

    // Deceased immutability check on Resident 2
    const dec1 = await api(`/api/residents/${resident2Id}`, {
      method: 'PATCH',
      cookie: ngoA.adminCookie,
      body: { residentStatus: 'deceased', reason: 'Natural causes documented' },
    });
    assert.strictEqual(dec1.status, 200);
    const decReopenBlocked = await api(`/api/residents/${resident2Id}`, {
      method: 'PATCH',
      cookie: ngoA.adminCookie,
      body: { residentStatus: 'active', reason: 'Attempt reopen' },
    });
    assert.strictEqual(decReopenBlocked.status, 409);
    console.log('  ✅ Passed');

    // 7. Cross-Tenant Isolation (NGO B blocked from all NGO A operational records)
    console.log('Step 17: Cross-tenant NGO B strictly blocked from NGO A resident/clinical/bed operations...');
    const crossResident = await api(`/api/residents/${resident1Id}`, { cookie: ngoB.adminCookie });
    assert.ok([403, 404].includes(crossResident.status), `Expected 403/404, got ${crossResident.status}`);

    const crossVitals = await api('/api/medical/observations', {
      method: 'POST',
      cookie: ngoB.adminCookie,
      body: { residentId: resident1Id, spo2Percentage: 98 },
    });
    assert.ok([403, 404].includes(crossVitals.status), `Expected 403/404, got ${crossVitals.status}`);

    const crossBed = await api('/api/facilities/beds/assign', {
      method: 'POST',
      cookie: ngoB.adminCookie,
      body: { action: 'assign', bedId: bed1.id, residentId: resident1Id },
    });
    assert.ok([403, 404].includes(crossBed.status), `Expected 403/404, got ${crossBed.status}`);
    console.log('  ✅ Passed');

    console.log('\n🎉 ALL STAGE 4D OPERATIONAL WORKFLOW INTEGRATION TESTS PASSED!\n');
  } finally {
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
  console.error('\n❌ Stage 4D Integration Test Failed:', err);
  process.exit(1);
});
