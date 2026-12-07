import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminKey } from '@/lib/admin-auth';
import { exportDatabaseBackupBuffer } from '@/lib/db';

export async function GET(req: NextRequest) {
  const authErr = verifyAdminKey(req);
  if (authErr) return authErr;

  try {
    const dbBuffer = exportDatabaseBackupBuffer();
    const dateStamp = new Date().toISOString().slice(0, 10);
    return new NextResponse(new Uint8Array(dbBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/octet-stream',
        'Content-Disposition': `attachment; filename="audit-crm-backup-${dateStamp}.db"`,
        'Content-Length': String(dbBuffer.length),
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Backup export failed' },
      { status: 500 }
    );
  }
}
