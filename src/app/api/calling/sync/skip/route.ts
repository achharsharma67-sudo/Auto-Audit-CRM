import { NextRequest, NextResponse } from 'next/server';
import { requireCallingSession } from '@/lib/calling-auth';
import { getSupabaseServerClient, sbCheck } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  const auth = await requireCallingSession(req);
  if ('error' in auth) return auth.error;

  try {
    const body = (await req.json()) as {
      leadId?: number | string;
      caller?: string;
      reason?: string;
      logData?: Record<string, unknown>;
    };
    if (!body.leadId) {
      return NextResponse.json({ success: false, error: 'Missing leadId' }, { status: 400 });
    }

    const effectiveCaller = auth.session.role === 'admin' ? body.caller || null : auth.session.role;
    const supabase = getSupabaseServerClient();
    const upsertRes = await supabase.from('skipped_leads').upsert(
      {
        lead_id: Number(body.leadId),
        caller: effectiveCaller,
        reason: body.reason || '',
        logged_at: Date.now(),
        log_data: body.logData || {},
      },
      { onConflict: 'lead_id' }
    );
    sbCheck('upsert skipped_leads', upsertRes);

    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Skip sync failed' },
      { status: 500 }
    );
  }
}
