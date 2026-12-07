import { NextRequest, NextResponse } from 'next/server';
import { CALLING_COOKIE_NAME, verifySessionToken } from '@/lib/portal-auth';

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

  return NextResponse.next();
}

export const config = {
  matcher: ['/api/calling/:path*'],
};
