import { NextRequest, NextResponse } from 'next/server';
import { getDbPool, withTenantContext } from '@/lib/db';
import { requireTenantPermission } from '@/lib/rbac';
import { logTenantAudit } from '@/lib/audit';
import { getClientMetadata } from '@/lib/security';
import { enforceResidentQuotaTx } from '@/lib/billing/quota-service';

const VALID_STEPS = new Set(['profile', 'branches', 'facilities', 'departments', 'staff', 'residents']);

export async function GET(req: NextRequest) {
  try {
    const authz = await requireTenantPermission(req, ['org:settings:read', 'org:settings:update']);
    if (!authz.authorized) return authz.errorResponse;
    const { session } = authz;
    const orgId = session.activeOrgId!;

    const pool = getDbPool();
    const orgRes = await pool.query(
      `
      SELECT id, name, slug, registration_number, primary_email, primary_phone,
             address_line1, city, state, status, setup_completed, setup_completed_steps, setup_completed_at
      FROM organizations
      WHERE id = $1
      `,
      [orgId]
    );

    const tenantData = await withTenantContext(orgId, async (client) => {
      const branchesRes = await client.query(
        'SELECT id, name, code, phone, address, is_main_branch, status FROM branches ORDER BY is_main_branch DESC, name ASC'
      );
      const deptRes = await client.query(
        `SELECT d.*, b.name AS branch_name FROM ngo_departments d LEFT JOIN branches b ON d.branch_id = b.id ORDER BY d.created_at DESC`
      );
      const countsRes = await client.query(
        `
        SELECT
          (SELECT COUNT(*)::int FROM rooms) AS rooms_count,
          (SELECT COUNT(*)::int FROM beds) AS beds_count,
          (SELECT COUNT(*)::int FROM organization_memberships WHERE status = 'active') AS members_count,
          (SELECT COUNT(*)::int FROM invitations WHERE accepted_at IS NULL AND revoked_at IS NULL) AS invitations_count,
          (SELECT COUNT(*)::int FROM residents WHERE is_deleted = false) AS residents_count
        `
      );
      return {
        branches: branchesRes.rows,
        departments: deptRes.rows,
        counts: countsRes.rows[0],
      };
    });

    return NextResponse.json({
      organization: orgRes.rows[0] || null,
      ...tenantData,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to load setup status' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const authz = await requireTenantPermission(req, 'org:settings:update');
    if (!authz.authorized) return authz.errorResponse;
    const { session } = authz;
    const orgId = session.activeOrgId!;
    const body = await req.json();
    const { action } = body;
    const { ipAddress } = getClientMetadata(req);

    const appendStep = async (client: any, step: string) => {
      if (!VALID_STEPS.has(step)) return;
      await client.query(
        `
        UPDATE organizations
        SET setup_completed_steps = (
          SELECT jsonb_agg(DISTINCT elem)
          FROM jsonb_array_elements_text(COALESCE(setup_completed_steps, '[]'::jsonb) || to_jsonb($1::text)) AS elem
        ),
        updated_at = CURRENT_TIMESTAMP
        WHERE id = $2;
        `,
        [step, orgId]
      );
    };

    if (action === 'create_department') {
      const { name, code, branchId, description } = body;
      if (!name || !String(name).trim()) {
        return NextResponse.json({ error: 'Department name is required' }, { status: 400 });
      }
      const res = await withTenantContext(orgId, async (client) => {
        if (branchId) {
          const bCheck = await client.query('SELECT id FROM branches WHERE id = $1', [branchId]);
          if (bCheck.rows.length === 0) return { status: 404, error: 'Branch not found in this organization' };
        }
        const inserted = await client.query(
          `
          INSERT INTO ngo_departments (organization_id, branch_id, name, code, description)
          VALUES ($1, $2, $3, $4, $5)
          ON CONFLICT (organization_id, name) DO UPDATE SET code = COALESCE(EXCLUDED.code, ngo_departments.code)
          RETURNING *;
          `,
          [orgId, branchId || null, String(name).trim(), code ? String(code).trim().toUpperCase() : null, description || null]
        );
        await appendStep(client, 'departments');
        await logTenantAudit(client, {
          organizationId: orgId,
          actorId: session.userId,
          action: 'department_created',
          entityName: 'ngo_departments',
          entityId: inserted.rows[0].id,
          newData: { name: inserted.rows[0].name },
          ipAddress,
        });
        return { status: 201, department: inserted.rows[0] };
      });
      if ('error' in res) return NextResponse.json({ error: res.error }, { status: res.status });
      return NextResponse.json({ success: true, department: res.department }, { status: 201 });
    }

    if (action === 'import_residents') {
      const rows = Array.isArray(body.residents) ? body.residents : [];
      if (rows.length === 0 || rows.length > 100) {
        return NextResponse.json({ error: 'Provide between 1 and 100 resident rows to import' }, { status: 400 });
      }

      const result = await withTenantContext(orgId, async (client) => {
        const branchRes = await client.query('SELECT id FROM branches WHERE is_main_branch = true LIMIT 1');
        const defaultBranchId = branchRes.rows[0]?.id || null;
        const imported: any[] = [];
        const year = new Date().getFullYear();

        for (let i = 0; i < rows.length; i++) {
          const item = rows[i];
          const fullName = String(item?.fullName || '').trim();
          const gender = ['Male', 'Female', 'Other'].includes(item?.gender) ? item.gender : 'Other';
          if (!fullName) continue;

          const quota = await enforceResidentQuotaTx(client, orgId);
          if (!quota.allowed) {
            return {
              status: 403,
              error: quota.errorMessage || `Resident quota limit reached after ${imported.length} imports.`,
              importedCount: imported.length,
            };
          }

          const countRes = await client.query('SELECT COUNT(*)::int AS cnt FROM residents');
          const seq = Number(countRes.rows[0].cnt) + 1;
          const resNo = `RES-${year}-${String(seq).padStart(3, '0')}`;

          const ins = await client.query(
            `
            INSERT INTO residents (
              organization_id, branch_id, resident_number, full_name, age_estimate,
              date_of_birth_is_estimated, gender, room_number, bed_code, emergency_contact, resident_status
            )
            VALUES ($1, $2, $3, $4, $5, true, $6, $7, $8, $9, 'admitted')
            RETURNING id, resident_number, full_name, gender;
            `,
            [
              orgId,
              defaultBranchId,
              resNo,
              fullName,
              item?.ageEstimate ? parseInt(String(item.ageEstimate), 10) || null : null,
              gender,
              item?.roomNumber ? String(item.roomNumber).trim() : null,
              item?.bedCode ? String(item.bedCode).trim() : null,
              item?.emergencyContact ? String(item.emergencyContact).trim() : null,
            ]
          );
          imported.push(ins.rows[0]);
        }

        await client.query(
          `
          UPDATE usage_records
          SET metric_value = (SELECT COUNT(*)::int FROM residents WHERE organization_id = $1 AND is_deleted = false)
          WHERE organization_id = $1 AND metric_name = 'residents_count';
          `,
          [orgId]
        );
        await appendStep(client, 'residents');
        await logTenantAudit(client, {
          organizationId: orgId,
          actorId: session.userId,
          action: 'residents_bulk_imported',
          entityName: 'residents',
          newData: { count: imported.length },
          ipAddress,
        });

        return { status: 201, importedCount: imported.length, residents: imported };
      });

      if ('error' in result) {
        return NextResponse.json({ error: result.error, importedCount: result.importedCount }, { status: result.status });
      }
      return NextResponse.json({ success: true, ...result }, { status: 201 });
    }

    if (action === 'mark_step') {
      const step = String(body.step || '');
      if (!VALID_STEPS.has(step)) {
        return NextResponse.json({ error: 'Invalid setup step' }, { status: 400 });
      }
      await withTenantContext(orgId, async (client) => {
        await appendStep(client, step);
      });
      return NextResponse.json({ success: true });
    }

    if (action === 'complete_setup') {
      await withTenantContext(orgId, async (client) => {
        await client.query(
          `
          UPDATE organizations
          SET setup_completed = true,
              setup_completed_at = COALESCE(setup_completed_at, CURRENT_TIMESTAMP),
              updated_at = CURRENT_TIMESTAMP
          WHERE id = $1;
          `,
          [orgId]
        );
        await logTenantAudit(client, {
          organizationId: orgId,
          actorId: session.userId,
          action: 'workspace_setup_completed',
          entityName: 'organizations',
          entityId: orgId,
          ipAddress,
        });
      });
      return NextResponse.json({ success: true, setupCompleted: true });
    }

    return NextResponse.json({ error: 'Invalid setup action' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Setup operation failed' }, { status: 500 });
  }
}
