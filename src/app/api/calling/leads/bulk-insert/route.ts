import { NextRequest, NextResponse } from 'next/server';
import { requireCallingSession } from '@/lib/calling-auth';
import {
  getSupabaseServerClient,
  mapLeadFromDB,
  mapLeadToDB,
  sbCheck,
} from '@/lib/supabase';

export async function POST(req: NextRequest) {
  const auth = await requireCallingSession(req, ['admin']);
  if ('error' in auth) return auth.error;

  try {
    const body = (await req.json()) as { leads?: Array<Record<string, unknown>> };
    const newLeads = body.leads;
    if (!Array.isArray(newLeads) || newLeads.length === 0) {
      return NextResponse.json({ success: false, error: 'No leads provided' }, { status: 400 });
    }

    const rows = newLeads.map((l) =>
      mapLeadToDB(
        {
          ...l,
          status: l.status || 'NC',
          sentToAdmin: Boolean(l.status && l.status !== 'NC'),
        },
        false
      )
    );

    const supabase = getSupabaseServerClient();
    const insRes = await supabase.from('leads').insert(rows).select('*');
    const inserted = (sbCheck('bulk insert leads', insRes) as Array<Record<string, unknown>>).map(mapLeadFromDB);

    for (let i = 0; i < inserted.length; i++) {
      const orig = newLeads[i];
      const saved = inserted[i];
      const hasCall = saved.status && saved.status !== 'NC';
      const origHist = Array.isArray(orig.history) ? (orig.history as Array<Record<string, unknown>>) : [];
      const rec =
        origHist[0] && typeof origHist[0].recording === 'object' && origHist[0].recording
          ? (origHist[0].recording as Record<string, unknown>)
          : null;
      const recUrl = (rec && String(rec.serverUrl || rec.url || '')) || saved.recordingUrl || '';
      const recName = (rec && String(rec.name || '')) || saved.recordingName || '';

      if (hasCall) {
        const logRes = await supabase.from('call_logs').insert({
          lead_id: saved.id,
          caller_desk: saved.caller || 'A',
          status: saved.status,
          notes: saved.notes || '',
          recording_url: recUrl,
          recording_name: recName,
          recording_size: rec ? Number(rec.size || 0) : 0,
          follow_up: saved.followUp ? Number(saved.followUp) : null,
          sent_to_admin: true,
        });
        sbCheck('insert call_logs (bulk-insert)', logRes);
      }

      if (recUrl) {
        const recIns = await supabase.from('recordings').insert({
          id: `rec-${Date.now()}-${saved.id}`,
          caller: saved.caller || 'A',
          lead_id: saved.id,
          company: saved.company,
          name: saved.name,
          phone: saved.phone,
          city: saved.city,
          status: saved.status,
          remark: saved.notes || '',
          file_name: recName || 'call-recording.mp3',
          storage_path: (rec && rec.storagePath) || '',
          file_size: rec ? Number(rec.size || 0) : 0,
          recording_url: recUrl,
          created_at_ms: Date.now(),
        });
        sbCheck('insert recordings (bulk-insert)', recIns);
      }
    }

    return NextResponse.json({ success: true, leads: inserted, count: inserted.length });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Bulk insert failed' },
      { status: 500 }
    );
  }
}
