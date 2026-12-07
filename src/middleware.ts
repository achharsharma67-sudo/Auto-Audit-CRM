import { NextRequest, NextResponse } from 'next/server';
import {
  AUDIT_COOKIE_NAME,
  CALLING_COOKIE_NAME,
  verifySessionToken,
} from '@/lib/portal-auth';

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Always allow public health check, auth endpoints, and admin backup/restore (protected by ADMIN_KEY)
  if (
    pathname === '/api/health' ||
    pathname.startsWith('/api/auth/') ||
    pathname.startsWith('/api/calling/auth/') ||
    pathname.startsWith('/api/admin/')
  ) {
    return NextResponse.next();
  }

  // Calling CRM APIs require valid signed calling session cookie
  if (pathname.startsWith('/api/calling/')) {
    const callingToken = req.cookies.get(CALLING_COOKIE_NAME)?.value;
    const callingSession = await verifySessionToken(callingToken, 'calling');
    if (!callingSession) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.next();
  }

  // Audit CRM APIs require valid signed audit session cookie
  if (
    pathname === '/api/audits' ||
    pathname.startsWith('/api/audits/') ||
    pathname === '/api/clients' ||
    pathname.startsWith('/api/clients/') ||
    pathname === '/api/settings'
  ) {
    const auditToken = req.cookies.get(AUDIT_COOKIE_NAME)?.value;
    const auditSession = await verifySessionToken(auditToken, 'audit');
    if (!auditSession) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.next();
  }

  // Audit CRM pages (and legacy paths before redirect) require valid signed audit session cookie
  if (
    pathname === '/audit' ||
    pathname.startsWith('/audit/') ||
    pathname.startsWith('/audits/') ||
    pathname.startsWith('/clients/') ||
    pathname === '/settings' ||
    pathname.startsWith('/settings/')
  ) {
    const auditToken = req.cookies.get(AUDIT_COOKIE_NAME)?.value;
    const auditSession = await verifySessionToken(auditToken, 'audit');
    if (!auditSession) {
      return NextResponse.redirect(new URL('/', req.url));
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/audit',
    '/audit/:path*',
    '/audits/:path*',
    '/clients/:path*',
    '/settings/:path*',
    '/api/:path*',
  ],
};
