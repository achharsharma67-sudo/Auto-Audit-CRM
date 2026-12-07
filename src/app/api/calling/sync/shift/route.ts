import { NextRequest, NextResponse } from 'next/server';
import { requireCallingSession } from '@/lib/calling-auth';
import { getSupabaseServerClient, sbCheck } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  const auth = await requireCallingSession(req);
  if ('error' in auth) return auth.error;

  try {
    const body = (await req.json()) as { caller?: string; shift?: Record<string, unknown> };
    const effectiveCaller = auth.session.role === 'admin' ? body.caller : auth.session.role;
    if (!effectiveCaller || !body.shift) {
      return NextResponse.json({ success: false, error: 'Missing caller or shift data' }, { status: 400 });
    }

    const supabase = getSupabaseServerClient();
    const upsertRes = await supabase.from('caller_shifts').upsert(
      {
        caller: effectiveCaller,
        data: body.shift,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'caller' }
    );
    sbCheck('upsert caller_shifts', upsertRes);

    return NextResponse.json({ success: true, updatedAt: Date.now() });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Shift sync failed' },
      { status: 500 }
    );
  }
}
