import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminKey } from '@/lib/admin-auth';
import { restoreDatabaseFromBuffer } from '@/lib/db';

export async function POST(req: NextRequest) {
  const authErr = verifyAdminKey(req);
  if (authErr) return authErr;

  try {
    let buffer: Buffer;
    const contentType = req.headers.get('content-type') || '';
    if (contentType.includes('multipart/form-data')) {
      const form = await req.formData();
      const file = form.get('file');
      if (!file || !(file instanceof Blob)) {
        return NextResponse.json({ error: 'Missing "file" field in multipart form' }, { status: 400 });
      }
      buffer = Buffer.from(await file.arrayBuffer());
    } else {
      buffer = Buffer.from(await req.arrayBuffer());
    }

    restoreDatabaseFromBuffer(buffer);
    return NextResponse.json({ ok: true, restoredBytes: buffer.length });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Database restore failed' },
      { status: 400 }
    );
  }
}
