/**
 * ElderCare OS — Transactional & Idempotent NGO Workspace Auto-Provisioning Engine
 * Strictly provisions an isolated NGO workspace ONLY from an approved NGO application.
 */

import { getDbPool } from './db';

export interface ProvisionResult {
  alreadyProvisioned: boolean;
  organizationId: string;
  planSlug: string;
}

export class ProvisioningError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export async function provisionWorkspaceFromApplication(params: {
  applicationId: string;
  actingUserId: string;
  planSlug?: string;
  ipAddress?: string;
}): Promise<ProvisionResult> {
  const pool = getDbPool();
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    await client.query(`SELECT set_config('app.is_platform_admin', 'true', true)`);

    const appRes = await client.query(
      `
      SELECT a.*, u.email AS applicant_email, u.status AS applicant_status,
             u.email_verified_at AS applicant_verified_at, u.is_platform_admin AS applicant_is_platform_admin
      FROM ngo_applications a
      JOIN users u ON a.applicant_user_id = u.id
      WHERE a.id = $1
      FOR UPDATE OF a;
      `,
      [params.applicationId]
    );

    if (appRes.rows.length === 0) {
      throw new ProvisioningError('NGO application not found.', 404);
    }

    const app = appRes.rows[0];
    if (app.applicant_user_id !== params.actingUserId) {
      throw new ProvisioningError('Forbidden: You do not own this NGO application.', 403);
    }

    if (app.applicant_is_platform_admin) {
      throw new ProvisioningError('Forbidden: Platform Owner accounts cannot provision or own NGO workspaces.', 403);
    }

    // Strict idempotency: if already provisioned, return existing organization without duplicating
    if (app.provisioned_organization_id || app.status === 'provisioned') {
      await client.query('COMMIT');
      return {
        alreadyProvisioned: true,
        organizationId: app.provisioned_organization_id,
        planSlug: app.selected_plan_slug || 'starter',
      };
    }

    if (app.status !== 'approved') {
      throw new ProvisioningError(
        `Application must be approved by Platform Governance before workspace provisioning (current status: ${app.status}).`,
        400
      );
    }

    if (app.applicant_status !== 'active' || !app.applicant_verified_at) {
      throw new ProvisioningError('Representative email must be verified before workspace provisioning.', 403);
    }

    const requestedPlan = (params.planSlug || app.selected_plan_slug || 'starter').toLowerCase().trim();
    const planRes = await client.query(
      `SELECT slug FROM subscription_plans WHERE slug = $1 AND is_active = true LIMIT 1`,
      [requestedPlan]
    );
    if (planRes.rows.length === 0) {
      throw new ProvisioningError(`Selected subscription plan "${requestedPlan}" is invalid or inactive.`, 400);
    }
    const verifiedPlanSlug = planRes.rows[0].slug;

    // Prevent slug collision with existing organizations
    const slugConflict = await client.query(
      `SELECT id FROM organizations WHERE lower(slug) = lower($1) LIMIT 1`,
      [app.ngo_slug]
    );
    if (slugConflict.rows.length > 0) {
      throw new ProvisioningError(`Organization slug "${app.ngo_slug}" is already provisioned.`, 409);
    }

    // Call atomic workspace provisioning stored procedure
    const provRes = await client.query(
      `SELECT provision_new_ngo_workspace($1, $2, $3, $4, $5, $6, $7) AS organization_id`,
      [
        app.ngo_name,
        app.ngo_slug,
        app.official_email,
        app.official_phone,
        app.applicant_user_id,
        verifiedPlanSlug,
        `${app.ngo_name} Main Facility`,
      ]
    );
    const orgId = provRes.rows[0].organization_id;

    await client.query(`SELECT set_config('app.current_organization_id', $1, true)`, [orgId]);

    // Populate verified NGO metadata and setup tracking state
    await client.query(
      `
      UPDATE organizations
      SET registration_number = $1,
          tax_exempt_80g_number = $2,
          darpan_id = $3,
          address_line1 = $4,
          city = $5,
          state = $6,
          postal_code = $7,
          country = $8,
          allow_access_requests = true,
          setup_completed = false,
          setup_completed_steps = '["profile"]'::jsonb,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $9;
      `,
      [
        app.registration_number,
        app.tax_exempt_80g_number,
        app.darpan_id,
        app.address_line1,
        app.city,
        app.state,
        app.postal_code,
        app.country || 'India',
        orgId,
      ]
    );

    await client.query(
      `
      UPDATE branches
      SET address = COALESCE($1, address),
          phone = COALESCE($2, phone)
      WHERE organization_id = $3 AND is_main_branch = true;
      `,
      [app.address_line1, app.official_phone, orgId]
    );

    await client.query(
      `
      UPDATE ngo_applications
      SET status = 'provisioned',
          selected_plan_slug = $1,
          provisioned_organization_id = $2,
          provisioned_at = CURRENT_TIMESTAMP,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $3;
      `,
      [verifiedPlanSlug, orgId, app.id]
    );

    await client.query(
      `
      INSERT INTO platform_audit_logs (
        actor_user_id, target_organization_id, action, resource_type, resource_id, details, ip_address
      )
      VALUES ($1, $2, 'ngo_workspace_auto_provisioned', 'ngo_application', $3, $4::jsonb, $5);
      `,
      [
        params.actingUserId,
        orgId,
        String(app.id),
        JSON.stringify({
          applicationId: app.id,
          ngoSlug: app.ngo_slug,
          planSlug: verifiedPlanSlug,
          initialAdminUserId: app.applicant_user_id,
        }),
        params.ipAddress || null,
      ]
    );

    await client.query('COMMIT');
    return {
      alreadyProvisioned: false,
      organizationId: orgId,
      planSlug: verifiedPlanSlug,
    };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}
