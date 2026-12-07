import { NextRequest, NextResponse } from 'next/server';
import { isCallingPasscodeConfigured, matchCallingPasscode } from '@/lib/calling-auth';
import {
  CALLING_COOKIE_NAME,
  isHttpsRequest,
  SESSION_TTL_SECONDS,
  signSessionToken,
} from '@/lib/portal-auth';
import { clearFailedAttempts, isRateLimited, recordFailedAttempt } from '@/lib/rate-limit';

export async function POST(req: NextRequest) {
  const rate = isRateLimited('calling', req);
  if (rate.limited) {
    return NextResponse.json(
      {
        success: false,
        error: `Too many wrong attempts. Try again in ${Math.ceil(rate.retryAfterSec / 60)} min.`,
      },
      { status: 429 }
    );
  }

  if (!isCallingPasscodeConfigured()) {
    return NextResponse.json(
      { success: false, error: 'Calling CRM passcodes are not configured on the server.' },
      { status: 503 }
    );
  }

  let body: { passcode?: string };
  try {
    body = (await req.json()) as { passcode?: string };
  } catch {
    return NextResponse.json({ success: false, error: 'Invalid request body' }, { status: 400 });
  }

  const passcode = String(body.passcode || '').trim();
  const role = matchCallingPasscode(passcode);
  if (!role) {
    const attempt = recordFailedAttempt('calling', req);
    return NextResponse.json(
      {
        success: false,
        error: 'Wrong passcode. Try again.',
        remainingAttempts: attempt.remaining,
      },
      { status: 401 }
    );
  }

  const token = await signSessionToken({ portal: 'calling', role });
  if (!token) {
    return NextResponse.json(
      { success: false, error: 'SESSION_SECRET is missing or shorter than 16 characters.' },
      { status: 503 }
    );
  }

  clearFailedAttempts('calling', req);

  const res = NextResponse.json({ success: true, role });
  res.cookies.set(CALLING_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isHttpsRequest(req.headers, req.nextUrl.protocol),
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
  return res;
}
