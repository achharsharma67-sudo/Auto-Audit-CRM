import { NextRequest, NextResponse } from 'next/server';
import { requireCallingSession } from '@/lib/calling-auth';
import {
  getSupabaseServerClient,
  mapLeadFromDB,
  mapLeadToDB,
  mapRecordingFromDB,
  sbCheck,
} from '@/lib/supabase';

export async function POST(req: NextRequest) {
  const auth = await requireCallingSession(req);
  if ('error' in auth) return auth.error;

  try {
    const body = (await req.json()) as {
      caller?: string;
      leadId?: number | string;
      company?: string;
      name?: string;
      phone?: string;
      city?: string;
      website?: string;
      status?: string;
      remark?: string;
      fu?: number | string | null;
      recording?: {
        name?: string;
        size?: number;
        serverUrl?: string;
        url?: string;
        storagePath?: string;
      } | null;
      conv?: boolean;
    };

    const effectiveCaller = auth.session.role === 'admin' ? body.caller || 'admin' : auth.session.role;
    const { leadId, company, name, phone, city, website, status, remark, fu, recording, conv } = body;

    if (!leadId || !status) {
      return NextResponse.json({ success: false, error: 'Missing leadId or status' }, { status: 400 });
    }

    const supabase = getSupabaseServerClient();
    const existingRes = await supabase
      .from('leads')
      .select('*')
      .eq('id', Number(leadId))
      .maybeSingle();
    const existing = sbCheck('fetch lead for call', existingRes) as Record<string, unknown> | null;

    if (
      auth.session.role !== 'admin' &&
      existing &&
      existing.assigned_desk &&
      existing.assigned_desk !== auth.session.role &&
      !(auth.session.role === 'C' && (existing.status === 'CB' || existing.status === 'FU'))
    ) {
      return NextResponse.json({ success: false, error: 'Forbidden for this lead' }, { status: 403 });
    }

    const nowMs = Date.now();
    const recUrl = recording ? recording.serverUrl || recording.url || '' : '';
    const recName = recording ? recording.name || 'call-recording.mp3' : '';

    const event: Record<string, unknown> = {
      t: nowMs,
      by: effectiveCaller,
      status,
      remark: (remark || '').trim(),
    };
    if (fu) event.fu = fu;
    if (recording) {
      event.recording = {
        name: recName,
        size: recording.size || 0,
        serverUrl: recUrl,
        url: recUrl,
      };
    }

    let updatedLead;
    if (existing) {
      const prevHist = Array.isArray(existing.history) ? existing.history : [];
      const newHist = [...prevHist, event];
      const updatePayload: Record<string, unknown> = {
        status,
        notes: (remark || '').trim() || existing.notes || '',
        follow_up: fu ? Number(fu) : null,
        sent_to_admin: true,
        history: newHist,
        updated_at: new Date().toISOString(),
      };
      if (recUrl) {
        updatePayload.recording_url = recUrl;
        updatePayload.recording_name = recName;
      }
      if (status === 'INT' && conv) {
        updatePayload.converted_at = nowMs;
      }

      const updRes = await supabase
        .from('leads')
        .update(updatePayload)
        .eq('id', Number(leadId))
        .select('*')
        .single();
      updatedLead = mapLeadFromDB(sbCheck('update lead on call', updRes) as Record<string, unknown>);
    } else {
      const insPayload = mapLeadToDB(
        {
          id: Number(leadId),
          caller: effectiveCaller,
          company: company || 'Studio Client',
          name: name || 'Principal',
          phone: phone || '',
          city: city || '',
          website: website || '',
          status,
          notes: (remark || '').trim(),
          recordingUrl: recUrl,
          recordingName: recName,
          followUp: fu || null,
          sentToAdmin: true,
          convertedAt: status === 'INT' && conv ? nowMs : null,
          history: [event],
        },
        true
      );
      const insRes = await supabase.from('leads').insert(insPayload).select('*').single();
      updatedLead = mapLeadFromDB(sbCheck('insert lead on call', insRes) as Record<string, unknown>);
    }

    const logRes = await supabase.from('call_logs').insert({
      lead_id: Number(updatedLead.id),
      caller_desk: effectiveCaller || 'A',
      status,
      notes: (remark || '').trim(),
      recording_url: recUrl,
      recording_name: recName,
      recording_size: recording ? Number(recording.size || 0) : 0,
      follow_up: fu ? Number(fu) : null,
      sent_to_admin: true,
    });
    sbCheck('insert call_logs', logRes);

    let savedRecording = null;
    if (recording && recUrl) {
      const recRow = {
        id: `rec-${nowMs}-${leadId}`,
        caller: effectiveCaller || 'A',
        lead_id: Number(updatedLead.id),
        company: company || updatedLead.company || '',
        name: name || updatedLead.name || '',
        phone: phone || updatedLead.phone || '',
        city: city || updatedLead.city || '',
        status,
        remark: (remark || '').trim(),
        file_name: recName,
        storage_path: recording.storagePath || '',
        file_size: Number(recording.size || 0),
        recording_url: recUrl,
        created_at_ms: nowMs,
      };
      const recIns = await supabase.from('recordings').insert(recRow).select('*').single();
      savedRecording = mapRecordingFromDB(sbCheck('insert recordings', recIns) as Record<string, unknown>);
    }

    return NextResponse.json({
      success: true,
      lead: updatedLead,
      recording: savedRecording,
      updatedAt: nowMs,
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Call sync failed' },
      { status: 500 }
    );
  }
}
