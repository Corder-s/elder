import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { verifyServerSession } from '@/lib/auth';
import { withPlatformContext, withUserContext } from '@/lib/db';
import {
  generatePresignedDownloadUrl,
  isS3Configured,
} from '@/lib/storage/s3-client';
import { validateMagicSignature, validateUploadMetadata } from '@/lib/storage/validation';

const VALID_DOC_TYPES = new Set([
  'registration_certificate',
  'tax_80g_certificate',
  'darpan_certificate',
  'authorized_signatory_id',
  'address_proof',
]);

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await verifyServerSession(req);
    if (!session) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id: applicationId } = await context.params;
    const docId = req.nextUrl.searchParams.get('docId');

    const loadDocs = async (client: any) => {
      const appCheck = await client.query('SELECT id, applicant_user_id FROM ngo_applications WHERE id = $1', [
        applicationId,
      ]);
      if (appCheck.rows.length === 0) return { status: 404, error: 'Application not found' };

      if (docId) {
        const docRes = await client.query(
          'SELECT * FROM ngo_application_documents WHERE id = $1 AND application_id = $2',
          [docId, applicationId]
        );
        if (docRes.rows.length === 0) return { status: 404, error: 'Document not found' };
        const doc = docRes.rows[0];
        let downloadUrl: string | null = null;
        if (isS3Configured() && !doc.storage_key.startsWith('local-verified://')) {
          const signed = await generatePresignedDownloadUrl({
            key: doc.storage_key,
            fileName: doc.file_name,
            contentType: doc.mime_type,
          });
          downloadUrl = signed.url;
        }
        return {
          status: 200,
          document: {
            id: doc.id,
            documentType: doc.document_type,
            fileName: doc.file_name,
            mimeType: doc.mime_type,
            fileSizeBytes: doc.file_size_bytes,
            sha256Checksum: doc.sha256_checksum,
            verificationStatus: doc.verification_status,
            verificationNotes: doc.verification_notes,
            downloadUrl,
          },
        };
      }

      const listRes = await client.query(
        `
        SELECT id, application_id, document_type, file_name, mime_type, file_size_bytes,
               sha256_checksum, verification_status, verification_notes, verified_at, created_at
        FROM ngo_application_documents
        WHERE application_id = $1
        ORDER BY created_at DESC;
        `,
        [applicationId]
      );
      return { status: 200, documents: listRes.rows };
    };

    const result = session.isPlatformAdmin
      ? session.mfaVerified
        ? await withPlatformContext(session, loadDocs)
        : { status: 403, error: 'Platform Owner MFA required' }
      : await withUserContext(session.userId, loadDocs);

    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to read documents' }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await verifyServerSession(req);
    if (!session) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    if (session.isPlatformAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id: applicationId } = await context.params;
    const contentTypeHeader = req.headers.get('content-type') || '';

    let documentType = '';
    let fileName = '';
    let mimeType = '';
    let fileSizeBytes = 0;
    let fileBuffer: Buffer | null = null;

    if (contentTypeHeader.includes('multipart/form-data')) {
      const formData = await req.formData();
      documentType = String(formData.get('documentType') || '').trim();
      const file = formData.get('file');
      if (!(file instanceof File)) {
        return NextResponse.json({ error: 'Verification file is required' }, { status: 400 });
      }
      fileName = file.name;
      mimeType = file.type;
      fileBuffer = Buffer.from(await file.arrayBuffer());
      fileSizeBytes = fileBuffer.length;
    } else {
      const body = await req.json();
      documentType = String(body?.documentType || '').trim();
      fileName = String(body?.fileName || '').trim();
      mimeType = String(body?.mimeType || '').trim();
      const base64Content = typeof body?.contentBase64 === 'string' ? body.contentBase64.trim() : '';
      if (!base64Content) {
        return NextResponse.json({ error: 'Document content is required' }, { status: 400 });
      }
      fileBuffer = Buffer.from(base64Content, 'base64');
      fileSizeBytes = fileBuffer.length;
    }

    if (!VALID_DOC_TYPES.has(documentType)) {
      return NextResponse.json({ error: `Invalid documentType "${documentType}".` }, { status: 400 });
    }

    const metaCheck = validateUploadMetadata({
      fileName,
      mimeType,
      declaredSizeBytes: fileSizeBytes,
    });
    if (!metaCheck.valid) {
      return NextResponse.json({ error: metaCheck.error }, { status: 400 });
    }

    if (!fileBuffer || !validateMagicSignature(fileBuffer, mimeType)) {
      return NextResponse.json(
        { error: 'File contents do not match declared MIME signature. Upload rejected.' },
        { status: 400 }
      );
    }

    const sha256Checksum = crypto.createHash('sha256').update(fileBuffer).digest('hex');
    const storageKey = `ngo-applications/${applicationId}/${Date.now()}-${metaCheck.sanitizedFileName}`;

    // Upload to S3 when configured, otherwise store verified metadata key cleanly
    if (isS3Configured()) {
      const { S3Client, PutObjectCommand } = await import('@aws-sdk/client-s3');
      const client = new S3Client({
        region: process.env.S3_REGION?.trim() || 'ap-south-1',
        endpoint: process.env.S3_ENDPOINT?.trim() || undefined,
        forcePathStyle: Boolean(process.env.S3_ENDPOINT?.trim()),
        credentials: {
          accessKeyId: process.env.S3_ACCESS_KEY_ID!.trim(),
          secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!.trim(),
        },
      });
      await client.send(
        new PutObjectCommand({
          Bucket: process.env.S3_BUCKET!.trim(),
          Key: storageKey,
          Body: fileBuffer,
          ContentType: mimeType,
        })
      );
    }

    const created = await withUserContext(session.userId, async (client) => {
      const appCheck = await client.query(
        'SELECT id, applicant_user_id, status FROM ngo_applications WHERE id = $1 FOR UPDATE',
        [applicationId]
      );
      if (appCheck.rows.length === 0) {
        return { status: 404, error: 'NGO application not found' };
      }
      if (appCheck.rows[0].applicant_user_id !== session.userId) {
        return { status: 403, error: 'Forbidden: You cannot upload documents to another applicant application' };
      }
      if (['approved', 'rejected', 'provisioned'].includes(appCheck.rows[0].status)) {
        return { status: 400, error: `Cannot attach documents when application status is "${appCheck.rows[0].status}".` };
      }

      const finalKey = isS3Configured() ? storageKey : `local-verified://${storageKey}`;
      const insRes = await client.query(
        `
        INSERT INTO ngo_application_documents (
          application_id, uploaded_by, document_type, file_name, mime_type,
          file_size_bytes, sha256_checksum, storage_key, verification_status
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending')
        RETURNING id, application_id, document_type, file_name, mime_type, file_size_bytes,
                  sha256_checksum, verification_status, created_at;
        `,
        [
          applicationId,
          session.userId,
          documentType,
          metaCheck.sanitizedFileName,
          mimeType,
          fileSizeBytes,
          sha256Checksum,
          finalKey,
        ]
      );

      // Re-open info_requested applications cleanly upon new verification upload
      if (appCheck.rows[0].status === 'info_requested') {
        await client.query(
          `UPDATE ngo_applications SET status = 'submitted', updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
          [applicationId]
        );
      }

      return { status: 201, document: insRes.rows[0] };
    });

    if ('error' in created) {
      return NextResponse.json({ error: created.error }, { status: created.status });
    }
    return NextResponse.json({ success: true, document: created.document }, { status: 201 });
  } catch (error: any) {
    console.error('NGO application document upload error:', error);
    return NextResponse.json({ error: error.message || 'Failed to upload verification document' }, { status: 500 });
  }
}
