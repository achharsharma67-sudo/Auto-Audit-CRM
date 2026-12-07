import { NextRequest, NextResponse } from 'next/server';
import { CALLING_COOKIE_NAME, isHttpsRequest } from '@/lib/portal-auth';

export async function POST(req: NextRequest) {
  const res = NextResponse.json({ success: true });
  res.cookies.set(CALLING_COOKIE_NAME, '', {
    httpOnly: true,
    secure: isHttpsRequest(req.headers, req.nextUrl.protocol),
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return res;
}
