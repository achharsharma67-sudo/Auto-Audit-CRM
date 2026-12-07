import { NextRequest, NextResponse } from 'next/server';
import { getCallingSession } from '@/lib/calling-auth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const session = await getCallingSession(req);
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  return NextResponse.json({ authenticated: true, role: session.role });
}
