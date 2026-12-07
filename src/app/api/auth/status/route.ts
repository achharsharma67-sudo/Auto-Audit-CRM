import { NextRequest, NextResponse } from 'next/server';
import {
  AUDIT_COOKIE_NAME,
  CALLING_COOKIE_NAME,
  verifySessionToken,
} from '@/lib/portal-auth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auditToken = req.cookies.get(AUDIT_COOKIE_NAME)?.value;
  const callingToken = req.cookies.get(CALLING_COOKIE_NAME)?.value;

  const auditSession = await verifySessionToken(auditToken, 'audit');
  const callingSession = await verifySessionToken(callingToken, 'calling');

  return NextResponse.json({
    auditUnlocked: Boolean(auditSession),
    callingRole: callingSession?.role || null,
  });
}
