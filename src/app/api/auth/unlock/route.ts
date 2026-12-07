import { NextRequest, NextResponse } from 'next/server';
import { constantTimeMatch } from '@/lib/calling-auth';
import {
  AUDIT_COOKIE_NAME,
  isHttpsRequest,
  SESSION_TTL_SECONDS,
  signSessionToken,
} from '@/lib/portal-auth';
import { clearFailedAttempts, isRateLimited, recordFailedAttempt } from '@/lib/rate-limit';

export async function POST(req: NextRequest) {
  const rate = isRateLimited('audit', req);
  if (rate.limited) {
    return NextResponse.json(
      { error: `Too many wrong attempts. Try again in ${Math.ceil(rate.retryAfterSec / 60)} min.` },
      { status: 429 }
    );
  }

  const configuredPasscode = process.env.AUDIT_PASSCODE?.trim();
  if (!configuredPasscode) {
    return NextResponse.json(
      { error: 'AUDIT_PASSCODE is not configured on the server.' },
      { status: 503 }
    );
  }

  let body: { passcode?: string };
  try {
    body = (await req.json()) as { passcode?: string };
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const passcode = String(body.passcode || '').trim();
  if (!constantTimeMatch(passcode, configuredPasscode)) {
    const attempt = recordFailedAttempt('audit', req);
    return NextResponse.json(
      { error: 'Wrong passcode. Try again.', remainingAttempts: attempt.remaining },
      { status: 401 }
    );
  }

  const token = await signSessionToken({ portal: 'audit' });
  if (!token) {
    return NextResponse.json(
      { error: 'SESSION_SECRET is missing or shorter than 16 characters.' },
      { status: 503 }
    );
  }

  clearFailedAttempts('audit', req);

  const res = NextResponse.json({ ok: true });
  res.cookies.set(AUDIT_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isHttpsRequest(req.headers, req.nextUrl.protocol),
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
  return res;
}
