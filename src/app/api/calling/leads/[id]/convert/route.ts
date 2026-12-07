import { NextRequest, NextResponse } from 'next/server';
import { requireCallingSession } from '@/lib/calling-auth';
import { getSupabaseServerClient, mapLeadFromDB, sbCheck } from '@/lib/supabase';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireCallingSession(req, ['admin']);
  if ('error' in auth) return auth.error;

  try {
    const { id: rawId } = await context.params;
    const id = Number(rawId);
    const convertedAt = Date.now();
    const supabase = getSupabaseServerClient();

    const upd = await supabase
      .from('leads')
      .update({
        converted_at: convertedAt,
        sent_to_admin: true,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select('*')
      .single();

    const lead = mapLeadFromDB(sbCheck(`convert lead #${id}`, upd) as Record<string, unknown>);
    return NextResponse.json({ success: true, lead });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Convert failed' },
      { status: 500 }
    );
  }
}
