import { NextRequest, NextResponse } from 'next/server';
import { requireCallingSession } from '@/lib/calling-auth';
import { getRecordingsBucket, getSupabaseServerClient, sbCheck } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireCallingSession(req);
  if ('error' in auth) return auth.error;

  try {
    const supabase = getSupabaseServerClient();
    const bucketName = getRecordingsBucket();

    const leadsRes = await supabase.from('leads').select('id', { count: 'exact', head: true });
    sbCheck('health leads check', leadsRes);

    const { data: buckets, error: bucketErr } = await supabase.storage.listBuckets();
    if (bucketErr) throw bucketErr;
    const hasBucket = (buckets || []).some((b) => b.name === bucketName);

    return NextResponse.json({
      status: 'ok',
      db: 'connected',
      storage: hasBucket ? 'ready' : 'missing',
    });
  } catch (err) {
    return NextResponse.json(
      {
        status: 'error',
        db: 'error',
        storage: 'error',
        error: err instanceof Error ? err.message : 'Health check failed',
      },
      { status: 500 }
    );
  }
}
