import { NextRequest, NextResponse } from 'next/server';
import { verifyServerSession } from '@/lib/auth';
import { withPlatformContext } from '@/lib/db';
import { getClientMetadata } from '@/lib/security';

export async function GET(req: NextRequest) {
  try {
    const session = await verifyServerSession(req);
    if (!session || !session.isPlatformAdmin || !session.mfaVerified) {
      return NextResponse.json(
        { error: 'Forbidden: MFA-verified Platform Owner privilege required' },
        { status: 403 }
      );
    }

    const result = await withPlatformContext(session, async (client) => {
      const appsRes = await client.query(
        `
        SELECT a.*,
               u.email AS applicant_email, u.full_name AS applicant_user_name,
               u.email_verified_at AS applicant_email_verified_at
        FROM ngo_applications a
        JOIN users u ON a.applicant_user_id = u.id
        ORDER BY
          CASE a.status
            WHEN 'submitted' THEN 1
            WHEN 'under_review' THEN 2
            WHEN 'info_requested' THEN 3
            WHEN 'approved' THEN 4
            WHEN 'provisioned' THEN 5
            ELSE 6
          END,
          a.created_at DESC;
        `
      );

      const docsRes = await client.query(
        `
        SELECT id, application_id, document_type, file_name, mime_type, file_size_bytes,
               sha256_checksum, verification_status, verification_notes, verified_at, created_at
        FROM ngo_application_documents
        ORDER BY created_at DESC;
        `
      );

      const docsByApp = new Map<string, any[]>();
      for (const d of docsRes.rows) {
        const list = docsByApp.get(d.application_id) || [];
        list.push(d);
        docsByApp.set(d.application_id, list);
      }

      return appsRes.rows.map((a) => ({
        ...a,
        documents: docsByApp.get(a.id) || [],
      }));
    });

    return NextResponse.json({ applications: result });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to load NGO applications' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await verifyServerSession(req);
    if (!session || !session.isPlatformAdmin || !session.mfaVerified) {
      return NextResponse.json(
        { error: 'Forbidden: MFA-verified Platform Owner privilege required' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      applicationId,
      documentId,
      action,
      reviewNotes,
      requestedInfoMessage,
    } = body;

    if (!action) {
      return NextResponse.json({ error: 'action is required' }, { status: 400 });
    }

    const { ipAddress } = getClientMetadata(req);

    const outcome = await withPlatformContext(session, async (client) => {
      if (action === 'verify_document' || action === 'reject_document') {
        if (!documentId) {
          return { status: 400, error: 'documentId is required for document verification' };
        }
        const docStatus = action === 'verify_document' ? 'verified' : 'rejected';
        const docUpd = await client.query(
          `
          UPDATE ngo_application_documents
          SET verification_status = $1,
              verification_notes = COALESCE($2, verification_notes),
              verified_by = $3,
              verified_at = CURRENT_TIMESTAMP
          WHERE id = $4
          RETURNING *;
          `,
          [docStatus, reviewNotes || null, session.userId, documentId]
        );
        if (docUpd.rows.length === 0) {
          return { status: 404, error: 'Application document not found' };
        }
        await client.query(
          `
          INSERT INTO platform_audit_logs (actor_user_id, action, resource_type, resource_id, details, ip_address)
          VALUES ($1, $2, 'ngo_application_document', $3, $4::jsonb, $5);
          `,
          [
            session.userId,
            `ngo_document_${docStatus}`,
            String(documentId),
            JSON.stringify({ applicationId: docUpd.rows[0].application_id, reviewNotes }),
            ipAddress,
          ]
        );
        return { status: 200, document: docUpd.rows[0] };
      }

      if (!applicationId) {
        return { status: 400, error: 'applicationId is required' };
      }

      const appRes = await client.query('SELECT * FROM ngo_applications WHERE id = $1 FOR UPDATE', [applicationId]);
      if (appRes.rows.length === 0) {
        return { status: 404, error: 'NGO application not found' };
      }
      const app = appRes.rows[0];
      if (app.status === 'provisioned') {
        return { status: 400, error: 'Cannot alter an already provisioned NGO application' };
      }

      let nextStatus: string;
      switch (action) {
        case 'mark_under_review':
          nextStatus = 'under_review';
          break;
        case 'approve':
          nextStatus = 'approved';
          break;
        case 'reject':
          if (!reviewNotes || !String(reviewNotes).trim()) {
            return { status: 400, error: 'Rejection reason (reviewNotes) is required' };
          }
          nextStatus = 'rejected';
          break;
        case 'request_info':
          if (!requestedInfoMessage || !String(requestedInfoMessage).trim()) {
            return { status: 400, error: 'requestedInfoMessage is required when requesting additional info' };
          }
          nextStatus = 'info_requested';
          break;
        default:
          return { status: 400, error: `Unsupported action "${action}"` };
      }

      const upd = await client.query(
        `
        UPDATE ngo_applications
        SET status = $1,
            reviewer_user_id = $2,
            review_notes = COALESCE($3, review_notes),
            requested_info_message = COALESCE($4, requested_info_message),
            reviewed_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $5
        RETURNING *;
        `,
        [nextStatus, session.userId, reviewNotes || null, requestedInfoMessage || null, applicationId]
      );

      await client.query(
        `
        INSERT INTO platform_audit_logs (actor_user_id, action, resource_type, resource_id, details, ip_address)
        VALUES ($1, $2, 'ngo_application', $3, $4::jsonb, $5);
        `,
        [
          session.userId,
          `ngo_application_${nextStatus}`,
          String(applicationId),
          JSON.stringify({ ngoSlug: app.ngo_slug, reviewNotes, requestedInfoMessage }),
          ipAddress,
        ]
      );

      return { status: 200, application: upd.rows[0] };
    });

    if ('error' in outcome) {
      return NextResponse.json({ error: outcome.error }, { status: outcome.status });
    }
    return NextResponse.json({ success: true, ...outcome });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Application review failed' }, { status: 500 });
  }
}
