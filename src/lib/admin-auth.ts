import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';

const MIN_ADMIN_KEY_LENGTH = 20;

/**
 * Verifies ADMIN_KEY from the `x-admin-key` header (preferred) or `?key=` query
 * parameter using constant-time comparison (`crypto.timingSafeEqual`).
 */
export function verifyAdminKey(req: NextRequest): NextResponse | null {
  const configured = process.env.ADMIN_KEY?.trim() ?? '';
  if (!configured || configured.length < MIN_ADMIN_KEY_LENGTH) {
    return NextResponse.json(
      { error: 'Admin key not configured or too weak' },
      { status: 403 }
    );
  }

  const provided =
    req.headers.get('x-admin-key')?.trim() ||
    req.nextUrl.searchParams.get('key')?.trim() ||
    '';

  if (!provided) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const configuredBuf = Buffer.from(configured, 'utf8');
  const providedBuf = Buffer.from(provided, 'utf8');
  if (
    configuredBuf.length !== providedBuf.length ||
    !crypto.timingSafeEqual(configuredBuf, providedBuf)
  ) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  return null;
}
