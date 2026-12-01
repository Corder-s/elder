import { NextRequest, NextResponse } from 'next/server';
import { verifyServerSession } from '@/lib/auth';
import { getDbPool, withUserContext } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const session = await verifyServerSession(req);
    if (!session) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    if (session.isPlatformAdmin) {
      return NextResponse.json({ error: 'Use /api/platform/applications for Platform Governance' }, { status: 403 });
    }

    const pool = getDbPool();
    const plansRes = await pool.query(
      `SELECT id, name, slug, description, price_monthly_inr, price_annual_inr, resident_limit, staff_limit, branch_limit, storage_limit_mb
       FROM subscription_plans WHERE is_active = true ORDER BY price_monthly_inr ASC`
    );

    const data = await withUserContext(session.userId, async (client) => {
      const appsRes = await client.query(
        `
        SELECT a.*
        FROM ngo_applications a
        WHERE a.applicant_user_id = $1
        ORDER BY a.created_at DESC;
        `,
        [session.userId]
      );

      const appIds = appsRes.rows.map((r) => r.id);
      let docs: any[] = [];
      if (appIds.length > 0) {
        const docsRes = await client.query(
          `
          SELECT id, application_id, document_type, file_name, mime_type, file_size_bytes,
                 verification_status, verification_notes, verified_at, created_at
          FROM ngo_application_documents
          WHERE application_id = ANY($1::uuid[])
          ORDER BY created_at DESC;
          `,
          [appIds]
        );
        docs = docsRes.rows;
      }

      const docsByApp = new Map<string, any[]>();
      for (const d of docs) {
        const list = docsByApp.get(d.application_id) || [];
        list.push(d);
        docsByApp.set(d.application_id, list);
      }

      return appsRes.rows.map((a) => ({
        ...a,
        documents: docsByApp.get(a.id) || [],
      }));
    });

    return NextResponse.json({
      applications: data,
      plans: plansRes.rows,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch NGO applications' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await verifyServerSession(req);
    if (!session) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    if (session.isPlatformAdmin) {
      return NextResponse.json(
        { error: 'Forbidden: Platform Owner cannot submit NGO applications.' },
        { status: 403 }
      );
    }

    const pool = getDbPool();
    const userRes = await pool.query(
      'SELECT id, status, email_verified_at FROM users WHERE id = $1',
      [session.userId]
    );
    const user = userRes.rows[0];
    if (!user || user.status !== 'active') {
      return NextResponse.json({ error: 'Account is not active' }, { status: 403 });
    }
    if (!user.email_verified_at) {
      return NextResponse.json(
        { error: 'Please verify your email address before registering an NGO.', requiresVerification: true },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      ngoName,
      ngoSlug,
      registrationNumber,
      taxExempt80gNumber,
      darpanId,
      officialEmail,
      officialPhone,
      addressLine1,
      city,
      state,
      postalCode,
      country = 'India',
      representativeName,
      representativeDesignation,
      capacityEstimate = 30,
    } = body;

    if (
      !ngoName ||
      !ngoSlug ||
      !registrationNumber ||
      !officialEmail ||
      !officialPhone ||
      !addressLine1 ||
      !city ||
      !state ||
      !representativeName
    ) {
      return NextResponse.json(
        {
          error:
            'NGO name, workspace slug, registration number, official email, phone, address, city, state, and representative name are required.',
        },
        { status: 400 }
      );
    }

    const cleanSlug = String(ngoSlug).toLowerCase().trim().replace(/[^a-z0-9-]/g, '');
    if (cleanSlug.length < 3 || cleanSlug.length > 50) {
      return NextResponse.json(
        { error: 'Workspace slug must be 3–50 lowercase letters, numbers, or hyphens.' },
        { status: 400 }
      );
    }

    const cleanRegNo = String(registrationNumber).trim();

    // Prevent duplicates against existing organizations and active applications
    const orgSlugCheck = await pool.query('SELECT id FROM organizations WHERE lower(slug) = lower($1)', [cleanSlug]);
    if (orgSlugCheck.rows.length > 0) {
      return NextResponse.json(
        { error: `Workspace identifier "${cleanSlug}" is already registered.` },
        { status: 409 }
      );
    }

    const created = await withUserContext(session.userId, async (client) => {
      try {
        const res = await client.query(
          `
          INSERT INTO ngo_applications (
            applicant_user_id, ngo_name, ngo_slug, registration_number,
            tax_exempt_80g_number, darpan_id, official_email, official_phone,
            address_line1, city, state, postal_code, country,
            representative_name, representative_designation, capacity_estimate, status
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, 'submitted')
          RETURNING *;
          `,
          [
            session.userId,
            String(ngoName).trim(),
            cleanSlug,
            cleanRegNo,
            taxExempt80gNumber ? String(taxExempt80gNumber).trim() : null,
            darpanId ? String(darpanId).trim() : null,
            String(officialEmail).toLowerCase().trim(),
            String(officialPhone).trim(),
            String(addressLine1).trim(),
            String(city).trim(),
            String(state).trim(),
            postalCode ? String(postalCode).trim() : null,
            String(country || 'India').trim(),
            String(representativeName).trim(),
            representativeDesignation ? String(representativeDesignation).trim() : null,
            Math.max(1, parseInt(String(capacityEstimate || 30), 10) || 30),
          ]
        );
        return { application: res.rows[0] };
      } catch (err: any) {
        if (err?.code === '23505') {
          return {
            conflict:
              'An active NGO application with this workspace slug or registration number already exists.',
          };
        }
        throw err;
      }
    });

    if ('conflict' in created) {
      return NextResponse.json({ error: created.conflict }, { status: 409 });
    }

    return NextResponse.json({ success: true, application: created.application }, { status: 201 });
  } catch (error: any) {
    console.error('NGO application POST error:', error);
    return NextResponse.json({ error: error.message || 'Failed to submit NGO application' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await verifyServerSession(req);
    if (!session || session.isPlatformAdmin) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const {
      applicationId,
      ngoName,
      registrationNumber,
      taxExempt80gNumber,
      darpanId,
      officialEmail,
      officialPhone,
      addressLine1,
      city,
      state,
      postalCode,
      representativeName,
      representativeDesignation,
    } = body;

    if (!applicationId) {
      return NextResponse.json({ error: 'applicationId is required' }, { status: 400 });
    }

    const updated = await withUserContext(session.userId, async (client) => {
      const existing = await client.query(
        'SELECT * FROM ngo_applications WHERE id = $1 AND applicant_user_id = $2 FOR UPDATE',
        [applicationId, session.userId]
      );
      if (existing.rows.length === 0) {
        return { status: 404, error: 'Application not found' };
      }
      const app = existing.rows[0];
      if (!['submitted', 'info_requested'].includes(app.status)) {
        return { status: 400, error: `Cannot modify application in "${app.status}" state.` };
      }

      const res = await client.query(
        `
        UPDATE ngo_applications
        SET ngo_name = COALESCE($1, ngo_name),
            registration_number = COALESCE($2, registration_number),
            tax_exempt_80g_number = COALESCE($3, tax_exempt_80g_number),
            darpan_id = COALESCE($4, darpan_id),
            official_email = COALESCE($5, official_email),
            official_phone = COALESCE($6, official_phone),
            address_line1 = COALESCE($7, address_line1),
            city = COALESCE($8, city),
            state = COALESCE($9, state),
            postal_code = COALESCE($10, postal_code),
            representative_name = COALESCE($11, representative_name),
            representative_designation = COALESCE($12, representative_designation),
            status = 'submitted',
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $13
        RETURNING *;
        `,
        [
          ngoName || null,
          registrationNumber || null,
          taxExempt80gNumber ?? null,
          darpanId ?? null,
          officialEmail ? String(officialEmail).toLowerCase().trim() : null,
          officialPhone ?? null,
          addressLine1 ?? null,
          city ?? null,
          state ?? null,
          postalCode ?? null,
          representativeName ?? null,
          representativeDesignation ?? null,
          applicationId,
        ]
      );
      return { status: 200, application: res.rows[0] };
    });

    if ('error' in updated) {
      return NextResponse.json({ error: updated.error }, { status: updated.status });
    }
    return NextResponse.json({ success: true, application: updated.application });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update NGO application' }, { status: 500 });
  }
}
