import type { VercelRequest, VercelResponse } from '@vercel/node';
import { allowMethods, sendJson } from '../../_lib/http.js';
import { requireAdmin } from '../../_lib/security.js';
import { getSupabaseAdmin, isSupabaseConfigured } from '../../_lib/supabase.js';

function getRangeCutoff(range: string): string | null {
  const now = Date.now();
  if (range === '7d') return new Date(now - 7 * 86400_000).toISOString();
  if (range === '30d') return new Date(now - 30 * 86400_000).toISOString();
  if (range === '90d') return new Date(now - 90 * 86400_000).toISOString();
  return null;
}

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
    const rangeParam = Array.isArray(req.query.range)
      ? req.query.range[0]
      : req.query.range || '30d';
    const cutoff = getRangeCutoff(rangeParam);

    let visitorsQuery = supabase
      .from('visitors')
      .select('id, visitor_uuid, instagram_username, identification_status, consent_choice, first_visit_at, last_visit_at, total_visits, total_sessions');
    if (cutoff) visitorsQuery = visitorsQuery.gte('last_visit_at', cutoff);

    let sessionsQuery = supabase
      .from('sessions')
      .select('id, visitor_id, started_at, duration_seconds');
    if (cutoff) sessionsQuery = sessionsQuery.gte('started_at', cutoff);

    let videoQuery = supabase
      .from('video_analytics')
      .select('id, visitor_id, video_id, event_type, completion_percentage, watched_seconds_delta, created_at');
    if (cutoff) videoQuery = videoQuery.gte('created_at', cutoff);

    const [{ data: visitors = [] }, { data: sessions = [] }, { data: videoRows = [] }] =
      await Promise.all([visitorsQuery, sessionsQuery, videoQuery]);

    const safeVisitors = visitors ?? [];
    const safeSessions = sessions ?? [];
    const safeVideos = videoRows ?? [];

    const totalVisitors = safeVisitors.reduce((sum, v) => sum + (v.total_visits || 1), 0);
    const uniqueVisitors = safeVisitors.length;
    const returningVisitors = safeVisitors.filter((v) => (v.total_visits || 1) > 1).length;
    const newVisitors = uniqueVisitors - returningVisitors;
    const identifiedVisitors = safeVisitors.filter(
      (v) => v.identification_status === 'identified'
    ).length;
    const anonymousVisitors = uniqueVisitors - identifiedVisitors;
    const totalSessions = safeSessions.length;
    const avgSessionDuration =
      totalSessions > 0
        ? Math.round(
            safeSessions.reduce((s, row) => s + (row.duration_seconds || 0), 0) /
              totalSessions
          )
        : 0;

    const totalVideoPlays = safeVideos.filter(
      (r) => r.event_type === 'started' || r.event_type === 'replayed'
    ).length;
    const totalWatchSeconds = Math.round(
      safeVideos.reduce((sum, r) => sum + Number(r.watched_seconds_delta || 0), 0)
    );

    // Daily visitors series (grouped by YYYY-MM-DD from sessions)
    const dailyMap = new Map<string, Set<string>>();
    for (const s of safeSessions) {
      const day = String(s.started_at).slice(0, 10);
      if (!dailyMap.has(day)) dailyMap.set(day, new Set());
      dailyMap.get(day)!.add(s.visitor_id);
    }
    const dailyVisitors = Array.from(dailyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-30)
      .map(([date, set]) => ({ date, visitors: set.size }));

    // Per-video quick engagement summary
    const videoAgg = new Map<string, { plays: number; watchSeconds: number }>();
    for (const row of safeVideos) {
      const cur = videoAgg.get(row.video_id) ?? { plays: 0, watchSeconds: 0 };
      if (row.event_type === 'started' || row.event_type === 'replayed') cur.plays += 1;
      cur.watchSeconds += Number(row.watched_seconds_delta || 0);
      videoAgg.set(row.video_id, cur);
    }
    const videoEngagement = Array.from(videoAgg.entries())
      .map(([video_id, stats]) => ({
        video_id,
        plays: stats.plays,
        watchSeconds: Math.round(stats.watchSeconds),
      }))
      .sort((a, b) => b.plays - a.plays)
      .slice(0, 8);

    return sendJson(res, 200, {
      kpis: {
        totalVisitors,
        uniqueVisitors,
        returningVisitors,
        newVisitors,
        identifiedVisitors,
        anonymousVisitors,
        totalSessions,
        totalVideoPlays,
        avgSessionDuration,
        totalWatchSeconds,
      },
      charts: {
        dailyVisitors,
        videoEngagement,
      },
    });
  } catch {
    return sendJson(res, 500, { error: 'Failed to load dashboard analytics' });
  }
}
