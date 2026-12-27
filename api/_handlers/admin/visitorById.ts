import type { VercelRequest, VercelResponse } from '@vercel/node';
import { allowMethods, sendJson } from '../../_lib/http.js';
import { isValidUuid, requireAdmin } from '../../_lib/security.js';
import { getSupabaseAdmin, isSupabaseConfigured } from '../../_lib/supabase.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!allowMethods(req, res, ['GET', 'DELETE'])) return;
  if (!isSupabaseConfigured()) {
    return sendJson(res, 503, { error: 'Supabase is not configured on the server.' });
  }

  const admin = await requireAdmin(req);
  if (!admin) {
    return sendJson(res, 401, { error: 'Unauthorized' });
  }

  const id = Array.isArray(req.query.id) ? req.query.id[0] : req.query.id;
  if (!isValidUuid(id)) {
    return sendJson(res, 400, { error: 'Invalid visitor id' });
  }

  const supabase = getSupabaseAdmin();

  if (req.method === 'DELETE') {
    try {
      // Cascading FK deletes remove sessions, events, video_analytics, consent_records, instagram_connections
      const { error } = await supabase.from('visitors').delete().eq('id', id);
      if (error) {
        return sendJson(res, 500, { error: 'Failed to delete visitor' });
      }
      return sendJson(res, 200, { ok: true, deleted_id: id });
    } catch {
      return sendJson(res, 500, { error: 'Failed to delete visitor' });
    }
  }

  try {
    const [
      { data: visitor },
      { data: sessions = [] },
      { data: events = [] },
      { data: videoRows = [] },
      { data: igConnections = [] },
    ] = await Promise.all([
      supabase.from('visitors').select('*').eq('id', id).maybeSingle(),
      supabase
        .from('sessions')
        .select('id, session_uuid, started_at, ended_at, duration_seconds, last_activity_at')
        .eq('visitor_id', id)
        .order('started_at', { ascending: false }),
      supabase
        .from('visitor_events')
        .select('id, event_type, event_metadata, created_at')
        .eq('visitor_id', id)
        .order('created_at', { ascending: false })
        .limit(50),
      supabase
        .from('video_analytics')
        .select('video_id, event_type, completion_percentage, watched_seconds_delta, created_at')
        .eq('visitor_id', id)
        .order('created_at', { ascending: false }),
      supabase
        .from('instagram_connections')
        .select('instagram_user_id, instagram_username, connection_status, connected_at, disconnected_at, token_expiration_at')
        .eq('visitor_id', id)
        .order('connected_at', { ascending: false }),
    ]);

    if (!visitor) {
      return sendJson(res, 404, { error: 'Visitor not found' });
    }

    const safeSessions = sessions ?? [];
    const safeVideos = videoRows ?? [];

    const avgSessionDuration =
      safeSessions.length > 0
        ? Math.round(
            safeSessions.reduce((s, r) => s + (r.duration_seconds || 0), 0) /
              safeSessions.length
          )
        : 0;

    // Aggregate per-video stats for this visitor
    const perVideoMap = new Map<
      string,
      {
        plays: number;
        replays: number;
        completed: number;
        watchSeconds: number;
        maxCompletion: number;
        lastWatchedAt: string;
      }
    >();

    for (const row of safeVideos) {
      const cur = perVideoMap.get(row.video_id) ?? {
        plays: 0,
        replays: 0,
        completed: 0,
        watchSeconds: 0,
        maxCompletion: 0,
        lastWatchedAt: row.created_at,
      };
      if (row.event_type === 'started') cur.plays += 1;
      if (row.event_type === 'replayed') {
        cur.plays += 1;
        cur.replays += 1;
      }
      if (row.event_type === 'completed') cur.completed += 1;
      cur.watchSeconds += Number(row.watched_seconds_delta || 0);
      cur.maxCompletion = Math.max(cur.maxCompletion, Number(row.completion_percentage || 0));
      if (row.created_at > cur.lastWatchedAt) cur.lastWatchedAt = row.created_at;
      perVideoMap.set(row.video_id, cur);
    }

    const videosWatched = Array.from(perVideoMap.entries()).map(([video_id, st]) => ({
      video_id,
      plays: st.plays,
      replays: st.replays,
      completed: st.completed,
      watchSeconds: Math.round(st.watchSeconds),
      completionPercentage: Math.round(st.maxCompletion),
      lastWatchedAt: st.lastWatchedAt,
    }));

    return sendJson(res, 200, {
      visitor,
      summary: {
        totalSessions: safeSessions.length,
        avgSessionDuration,
        totalVideoPlays: videosWatched.reduce((s, v) => s + v.plays, 0),
        totalWatchSeconds: videosWatched.reduce((s, v) => s + v.watchSeconds, 0),
      },
      instagramConnections: igConnections ?? [],
      videosWatched,
      recentEvents: events ?? [],
    });
  } catch {
    return sendJson(res, 500, { error: 'Failed to load visitor profile' });
  }
}
