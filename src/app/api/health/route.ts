import { NextResponse } from 'next/server';
import { detectPdfBrowserMode } from '@/lib/browser';
import { ensureDbReady, getDatabaseHealth } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  await ensureDbReady();
  const db = getDatabaseHealth();
  const pdfBrowserMode = await detectPdfBrowserMode();
  const status = db.status === 'ok' ? 'ok' : 'degraded';

  return NextResponse.json(
    {
      status,
      nodeVersion: process.version,
      db: db.status,
      dbDriver: db.driver,
      pdfBrowserMode,
      ...(db.error ? { dbError: db.error } : {}),
    },
    { status: status === 'ok' ? 200 : 503 }
  );
}
