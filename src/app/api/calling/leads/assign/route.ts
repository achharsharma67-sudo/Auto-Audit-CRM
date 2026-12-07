import { NextRequest, NextResponse } from 'next/server';
import { requireCallingSession } from '@/lib/calling-auth';
import { getSupabaseServerClient, sbCheck } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  const auth = await requireCallingSession(req, ['admin']);
  if ('error' in auth) return auth.error;

  try {
    const body = (await req.json()) as {
      assignments?: Array<{ id: number | string; caller?: string | null }>;
    };
    const assignments = body.assignments;
    if (!Array.isArray(assignments) || assignments.length === 0) {
      return NextResponse.json({ success: false, error: 'Missing assignments array' }, { status: 400 });
    }

    const supabase = getSupabaseServerClient();
    for (const item of assignments) {
      const upd = await supabase
        .from('leads')
        .update({ assigned_desk: item.caller || null, updated_at: new Date().toISOString() })
        .eq('id', Number(item.id));
      sbCheck(`assign lead #${item.id}`, upd);
    }

    return NextResponse.json({ success: true, updated: assignments.length });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Assign failed' },
      { status: 500 }
    );
  }
}
