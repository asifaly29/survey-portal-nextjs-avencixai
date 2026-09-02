import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guards';
import { generateUploadSignature } from '@/lib/cloudinary';

export async function POST(req: Request) {
  const auth = await requireAuth();
  if ('response' in auth) {
    return auth.response;
  }

  try {
    const body = await req.json().catch(() => ({}));
    const folder = body.folder || 'survey_attachments';
    const resourceType = body.resourceType === 'raw' ? 'raw' : 'image';

    const signatureData = generateUploadSignature(folder, resourceType);

    return NextResponse.json(signatureData);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to generate Cloudinary signature' },
      { status: 500 }
    );
  }
}
