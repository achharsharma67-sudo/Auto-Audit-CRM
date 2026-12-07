import { createClient, SupabaseClient } from '@supabase/supabase-js';

let supabaseClient: SupabaseClient | null = null;

export function getRecordingsBucket(): string {
  return process.env.SUPABASE_RECORDINGS_BUCKET?.trim() || 'recordings';
}

export function getSupabaseServerClient(): SupabaseClient {
  if (supabaseClient) return supabaseClient;

  const url = (process.env.SUPABASE_URL || '').trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !key) {
    throw new Error('Server is missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.');
  }

  supabaseClient = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return supabaseClient;
}

export function sbCheck<T>(opName: string, { data, error }: { data: T; error: { message?: string } | null }): T {
  if (error) {
    throw new Error(`${opName} failed: ${error.message || JSON.stringify(error)}`);
  }
  return data;
}

export const DEFAULT_SHIFTS = {
  A: { status: 'idle', activeSec: 0, breakSec: 0, currentShiftStart: null, lastResumeTime: null, lastBreakStart: null, history: [] },
  B: { status: 'idle', activeSec: 0, breakSec: 0, currentShiftStart: null, lastResumeTime: null, lastBreakStart: null, history: [] },
  C: { status: 'idle', activeSec: 0, breakSec: 0, currentShiftStart: null, lastResumeTime: null, lastBreakStart: null, history: [] },
};

export interface CallingLead {
  id: number;
  refId: string;
  company: string;
  name: string;
  first: string;
  phone: string;
  altPhone: string;
  city: string;
  address: string;
  website: string;
  gmaps: string;
  instagram: string;
  email: string;
  rating: string;
  reviews: string;
  specialty: string;
  tier: string;
  audit: string;
  hook: string;
  details: unknown[];
  caller: string | null;
  status: string;
  notes: string;
  recordingUrl: string;
  recordingName: string;
  followUp: number | null;
  sentToAdmin: boolean;
  convertedAt: number | null;
  source: string;
  history: Record<string, unknown>[];
  updatedAt: string | null;
}

export function mapLeadFromDB(row: Record<string, unknown>): CallingLead {
  return {
    id: Number(row.id),
    refId: String(row.ref_id || ''),
    company: String(row.company || ''),
    name: String(row.name || 'Founder & Principal Designer'),
    first: String(row.first || ''),
    phone: String(row.phone || ''),
    altPhone: String(row.alt_phone || ''),
    city: String(row.city || ''),
    address: String(row.address || ''),
    website: String(row.website || ''),
    gmaps: String(row.gmaps || ''),
    instagram: String(row.instagram || ''),
    email: String(row.email || ''),
    rating: String(row.rating || ''),
    reviews: String(row.reviews || ''),
    specialty: String(row.specialty || ''),
    tier: String(row.tier || ''),
    audit: String(row.audit || ''),
    hook: String(row.hook || ''),
    details: Array.isArray(row.details) ? row.details : [],
    caller: row.assigned_desk ? String(row.assigned_desk) : null,
    status: String(row.status || 'NC'),
    notes: String(row.notes || ''),
    recordingUrl: String(row.recording_url || ''),
    recordingName: String(row.recording_name || ''),
    followUp: row.follow_up ? Number(row.follow_up) : null,
    sentToAdmin: Boolean(row.sent_to_admin),
    convertedAt: row.converted_at ? Number(row.converted_at) : null,
    source: String(row.source || ''),
    history: Array.isArray(row.history) ? (row.history as Record<string, unknown>[]) : [],
    updatedAt: row.updated_at ? String(row.updated_at) : null,
  };
}

export function mapLeadToDB(l: Record<string, unknown>, includeId = false): Record<string, unknown> {
  const hist = Array.isArray(l.history) ? (l.history as Record<string, unknown>[]) : [];
  const lastHist = hist.length > 0 ? hist[hist.length - 1] : null;
  const lastRec =
    lastHist && typeof lastHist.recording === 'object' && lastHist.recording
      ? (lastHist.recording as Record<string, unknown>)
      : null;

  const row: Record<string, unknown> = {
    ref_id: l.refId || '',
    company: l.company || '',
    name: l.name || 'Founder & Principal Designer',
    first: l.first || '',
    phone: String(l.phone || ''),
    alt_phone: l.altPhone || '',
    city: l.city || '',
    address: l.address || '',
    website: l.website || '',
    gmaps: l.gmaps || '',
    instagram: l.instagram || '',
    email: l.email || '',
    rating: l.rating ? String(l.rating) : '',
    reviews: l.reviews ? String(l.reviews) : '',
    specialty: l.specialty || '',
    tier: l.tier || '',
    audit: l.audit || '',
    hook: l.hook || '',
    details: Array.isArray(l.details) ? l.details : [],
    assigned_desk: l.caller || null,
    status: l.status || 'NC',
    notes: l.notes !== undefined ? l.notes : (lastHist ? (lastHist.remark || '') : ''),
    recording_url:
      l.recordingUrl !== undefined
        ? l.recordingUrl
        : lastRec
          ? (lastRec.serverUrl || lastRec.url || '')
          : '',
    recording_name:
      l.recordingName !== undefined
        ? l.recordingName
        : lastRec
          ? (lastRec.name || '')
          : '',
    follow_up: l.followUp ? Number(l.followUp) : null,
    sent_to_admin:
      l.sentToAdmin !== undefined
        ? Boolean(l.sentToAdmin)
        : Boolean(l.status && l.status !== 'NC'),
    converted_at: l.convertedAt ? Number(l.convertedAt) : null,
    source: l.source || '',
    history: hist,
    updated_at: new Date().toISOString(),
  };
  if (includeId && l.id) row.id = Number(l.id);
  return row;
}

export function mapRecordingFromDB(row: Record<string, unknown>) {
  return {
    id: row.id,
    caller: row.caller,
    leadId: row.lead_id ? Number(row.lead_id) : null,
    company: row.company || '',
    name: row.name || '',
    phone: row.phone || '',
    city: row.city || '',
    status: row.status || '',
    remark: row.remark || '',
    date: Number(row.created_at_ms || Date.now()),
    file: row.file_name || 'recording.mp3',
    size: Number(row.file_size || 0),
    url: row.recording_url,
    serverUrl: row.recording_url,
  };
}
