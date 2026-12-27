import type { VercelRequest, VercelResponse } from '@vercel/node';
import { allowMethods, sendJson } from '../../_lib/http.js';
import { requireAdmin, sanitizeString } from '../../_lib/security.js';
import { getSupabaseAdmin, isSupabaseConfigured } from '../../_lib/supabase.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!allowMethods(req, res, ['GET'])) return;
  if (!isSupabaseConfigured()) {
    return sendJson(res, 503, { error: 'Supabase is not configured on the server.' });
  }

  const admin = await requireAdmin(req);
  if (!admin) {
    return sendJson(res, 401, { error: 'Unauthorized' });
  }

  try {
    const supabase = getSupabaseAdmin();
    const search = sanitizeString(
      Array.isArray(req.query.search) ? req.query.search[0] : req.query.search,
      100
    ).toLowerCase();
    const typeFilter = Array.isArray(req.query.type)
      ? req.query.type[0]
      : req.query.type || 'all';
    const statusFilter = Array.isArray(req.query.status)
      ? req.query.status[0]
      : req.query.status || 'all';
    const sortBy = Array.isArray(req.query.sort)
      ? req.query.sort[0]
      : req.query.sort || 'recent';

    const [{ data: visitors = [] }, { data: sessions = [] }, { data: videoRows = [] }] =
      await Promise.all([
        supabase
          .from('visitors')
          .select('id, visitor_uuid, instagram_user_id, instagram_username, identification_status, consent_choice, consent_timestamp, first_visit_at, last_visit_at, total_visits, total_sessions, last_activity_at')
          .order('last_activity_at', { ascending: false }),
        supabase.from('sessions').select('visitor_id'),
        supabase
          .from('video_analytics')
          .select('visitor_id, event_type, watched_seconds_delta'),
      ]);

    const sessionCounts = new Map<string, number>();
    for (const s of sessions ?? []) {
      sessionCounts.set(s.visitor_id, (sessionCounts.get(s.visitor_id) ?? 0) + 1);
    }

    const videoStats = new Map<string, { plays: number; watchSeconds: number }>();
    for (const v of videoRows ?? []) {
      const cur = videoStats.get(v.visitor_id) ?? { plays: 0, watchSeconds: 0 };
      if (v.event_type === 'started' || v.event_type === 'replayed') cur.plays += 1;
      cur.watchSeconds += Number(v.watched_seconds_delta || 0);
      videoStats.set(v.visitor_id, cur);
    }

    let rows = (visitors ?? []).map((v) => {
      const vs = videoStats.get(v.id) ?? { plays: 0, watchSeconds: 0 };
      const isReturning = (v.total_visits || 1) > 1;
      return {
        id: v.id,
        visitor_uuid: v.visitor_uuid,
        instagram_user_id: v.instagram_user_id,
        instagram_username: v.instagram_username,
        identification_status: v.identification_status,
        consent_choice: v.consent_choice,
        first_visit_at: v.first_visit_at,
        last_visit_at: v.last_visit_at,
        last_activity_at: v.last_activity_at,
        total_visits: v.total_visits || 1,
        sessions_count: sessionCounts.get(v.id) ?? v.total_sessions ?? 0,
        video_plays: vs.plays,
        watch_time_seconds: Math.round(vs.watchSeconds),
        visitor_status: isReturning ? 'returning' : 'new',
      };
    });

    if (search) {
      rows = rows.filter(
        (r) =>
          (r.instagram_username &&
            r.instagram_username.toLowerCase().includes(search)) ||
          r.visitor_uuid.toLowerCase().includes(search)
      );
    }
    if (typeFilter === 'identified') {
      rows = rows.filter((r) => r.identification_status === 'identified');
    } else if (typeFilter === 'anonymous') {
      rows = rows.filter((r) => r.identification_status !== 'identified');
    }
    if (statusFilter === 'new') {
      rows = rows.filter((r) => r.visitor_status === 'new');
    } else if (statusFilter === 'returning') {
      rows = rows.filter((r) => r.visitor_status === 'returning');
    }

    if (sortBy === 'visits') {
      rows.sort((a, b) => b.total_visits - a.total_visits);
    } else if (sortBy === 'engagement') {
      rows.sort(
        (a, b) =>
          b.watch_time_seconds - a.watch_time_seconds ||
          b.video_plays - a.video_plays
      );
    } else {
      rows.sort(
        (a, b) =>
          new Date(b.last_activity_at).getTime() -
          new Date(a.last_activity_at).getTime()
      );
    }

    return sendJson(res, 200, { visitors: rows });
  } catch {
    return sendJson(res, 500, { error: 'Failed to load visitors' });
  }
}
