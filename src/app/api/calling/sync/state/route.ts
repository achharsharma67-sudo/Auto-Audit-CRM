import { NextRequest, NextResponse } from 'next/server';
import { requireCallingSession } from '@/lib/calling-auth';
import {
  CallingLead,
  DEFAULT_SHIFTS,
  getSupabaseServerClient,
  mapLeadFromDB,
  mapRecordingFromDB,
  sbCheck,
} from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireCallingSession(req);
  if ('error' in auth) return auth.error;

  const role = auth.session.role;

  try {
    const supabase = getSupabaseServerClient();

    // 1. Fetch leads scoped strictly by role (paginated in 1000-row batches like server.js)
    let allLeads: CallingLead[] = [];
    let from = 0;
    const pageSize = 1000;
    while (true) {
      let query = supabase
        .from('leads')
        .select('*')
        .order('id', { ascending: true })
        .range(from, from + pageSize - 1);

      if (role === 'A' || role === 'B') {
        query = query.eq('assigned_desk', role);
      } else if (role === 'C') {
        query = query.or('assigned_desk.eq.C,and(assigned_desk.in.(A,B),status.in.(CB,FU),follow_up.not.is.null)');
      }

      const pageRes = await query;
      const rows = (sbCheck('select leads', pageRes) || []) as Array<Record<string, unknown>>;
      allLeads = allLeads.concat(rows.map(mapLeadFromDB));
      if (rows.length < pageSize) break;
      from += pageSize;
    }

    // 2. Fetch recordings scoped by role
    let recQuery = supabase
      .from('recordings')
      .select('*')
      .order('created_at_ms', { ascending: false });

    if (role === 'A' || role === 'B') {
      recQuery = recQuery.eq('caller', role);
    } else if (role === 'C') {
      recQuery = recQuery.in('caller', ['A', 'B', 'C']);
    }

    const recRes = await recQuery;
    const recordings = ((sbCheck('select recordings', recRes) || []) as Array<Record<string, unknown>>).map(
      mapRecordingFromDB
    );

    // 3. Fetch shifts scoped by role
    let shiftQuery = supabase.from('caller_shifts').select('*');
    if (role !== 'admin') {
      shiftQuery = shiftQuery.eq('caller', role);
    }
    const shiftRes = await shiftQuery;
    const shiftRows = (sbCheck('select caller_shifts', shiftRes) || []) as Array<{
      caller?: string;
      data?: Record<string, unknown>;
    }>;

    const shifts: Record<string, Record<string, unknown>> =
      role === 'admin'
        ? {
            A: { ...DEFAULT_SHIFTS.A },
            B: { ...DEFAULT_SHIFTS.B },
            C: { ...DEFAULT_SHIFTS.C },
          }
        : {
            [role]: { ...DEFAULT_SHIFTS[role] },
          };

    for (const r of shiftRows) {
      if (r.caller && r.data && (role === 'admin' || r.caller === role)) {
        shifts[r.caller] = { ...(shifts[r.caller] || {}), ...r.data };
      }
    }

    // 4. Fetch skipped leads scoped by role
    let skipQuery = supabase.from('skipped_leads').select('*');
    if (role !== 'admin') {
      skipQuery = skipQuery.eq('caller', role);
    }
    const skipRes = await skipQuery;
    const skipRows = (sbCheck('select skipped_leads', skipRes) || []) as Array<{
      lead_id?: number | string;
      log_data?: unknown;
    }>;
    const skippedLeads = skipRows.map((r) => Number(r.lead_id));
    const skippedLogs = skipRows.map((r) => r.log_data).filter(Boolean);

    return NextResponse.json({
      success: true,
      leads: allLeads,
      recordings,
      shifts,
      skippedLeads,
      skippedLogs,
      updatedAt: Date.now(),
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Sync state failed' },
      { status: 500 }
    );
  }
}
