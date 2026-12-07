import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  CALLING_COOKIE_NAME,
  CallingRole,
  SessionPayload,
  verifySessionToken,
} from './portal-auth';

export function constantTimeMatch(input: string, expected: string): boolean {
  if (!input || !expected) return false;
  const a = Buffer.from(input, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) {
    // Burn constant work against itself so timing doesn't reveal length mismatch easily
    crypto.timingSafeEqual(a, a);
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

export function matchCallingPasscode(passcode: string): CallingRole | null {
  const adminCodes = (process.env.CALLING_ADMIN_PASSCODES || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  for (const code of adminCodes) {
    if (constantTimeMatch(passcode, code)) return 'admin';
  }

  const deskMap: Array<[CallingRole, string | undefined]> = [
    ['A', process.env.DESK_A_PASSCODE?.trim()],
    ['B', process.env.DESK_B_PASSCODE?.trim()],
    ['C', process.env.DESK_C_PASSCODE?.trim()],
  ];

  for (const [role, expected] of deskMap) {
    if (expected && constantTimeMatch(passcode, expected)) return role;
  }

  return null;
}

export function isCallingPasscodeConfigured(): boolean {
  const hasAdmin = Boolean(
    (process.env.CALLING_ADMIN_PASSCODES || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean).length
  );
  const hasDesk = Boolean(
    process.env.DESK_A_PASSCODE?.trim() ||
      process.env.DESK_B_PASSCODE?.trim() ||
      process.env.DESK_C_PASSCODE?.trim()
  );
  return hasAdmin || hasDesk;
}

export async function getCallingSession(req: NextRequest): Promise<(SessionPayload & { role: CallingRole }) | null> {
  const token = req.cookies.get(CALLING_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token, 'calling');
  if (!session || !session.role) return null;
  return session as SessionPayload & { role: CallingRole };
}

export async function requireCallingSession(
  req: NextRequest,
  allowedRoles?: CallingRole[]
): Promise<{ session: SessionPayload & { role: CallingRole } } | { error: NextResponse }> {
  const session = await getCallingSession(req);
  if (!session) {
    return {
      error: NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 }),
    };
  }
  if (allowedRoles && !allowedRoles.includes(session.role)) {
    return {
      error: NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 }),
    };
  }
  return { session };
}
