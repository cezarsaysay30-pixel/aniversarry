import type { VercelRequest, VercelResponse } from '@vercel/node';
import { allowMethods, sendJson } from '../../_lib/http.js';
import { requireAdmin } from '../../_lib/security.js';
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
    const [{ data: videoRows = [] }, { data: visitors = [] }] = await Promise.all([
      supabase
        .from('video_analytics')
        .select('visitor_id, video_id, event_type, video_duration, completion_percentage, watched_seconds_delta, created_at')
        .order('created_at', { ascending: false }),
      supabase
        .from('visitors')
        .select('id, visitor_uuid, instagram_username, identification_status'),
    ]);

    const visitorLookup = new Map(
      (visitors ?? []).map((v) => [
        v.id,
        {
          id: v.id,
          visitor_uuid: v.visitor_uuid,
          instagram_username: v.instagram_username,
          identification_status: v.identification_status,
        },
      ])
    );

    const videoMap = new Map<
      string,
      {
        video_id: string;
        duration: number;
        plays: number;
        replays: number;
        completedPlays: number;
        watchSeconds: number;
        completionSamples: number[];
        viewers: Map<
          string,
          {
            visitorId: string;
            label: string;
            isIdentified: boolean;
            plays: number;
            watchSeconds: number;
            maxCompletion: number;
            lastWatchedAt: string;
          }
        >;
      }
    >();

    for (const row of videoRows ?? []) {
      const entry = videoMap.get(row.video_id) ?? {
        video_id: row.video_id,
        duration: Number(row.video_duration || 0),
        plays: 0,
        replays: 0,
        completedPlays: 0,
        watchSeconds: 0,
        completionSamples: [] as number[],
        viewers: new Map(),
      };

      if (Number(row.video_duration) > entry.duration) {
        entry.duration = Number(row.video_duration);
      }
      if (row.event_type === 'started') entry.plays += 1;
      if (row.event_type === 'replayed') {
        entry.plays += 1;
        entry.replays += 1;
      }
      if (row.event_type === 'completed') entry.completedPlays += 1;
      entry.watchSeconds += Number(row.watched_seconds_delta || 0);
      if (Number(row.completion_percentage) > 0) {
        entry.completionSamples.push(Number(row.completion_percentage));
      }

      const vInfo = visitorLookup.get(row.visitor_id);
      const isIdentified = vInfo?.identification_status === 'identified' && Boolean(vInfo.instagram_username);
      const label = isIdentified
        ? `@${vInfo!.instagram_username}`
        : `Anonymous (${(vInfo?.visitor_uuid || row.visitor_id).slice(0, 8)})`;

      const viewerStat = entry.viewers.get(row.visitor_id) ?? {
        visitorId: row.visitor_id,
        label,
        isIdentified,
        plays: 0,
        watchSeconds: 0,
        maxCompletion: 0,
        lastWatchedAt: row.created_at,
      };
      if (row.event_type === 'started' || row.event_type === 'replayed') {
        viewerStat.plays += 1;
      }
      viewerStat.watchSeconds += Number(row.watched_seconds_delta || 0);
      viewerStat.maxCompletion = Math.max(
        viewerStat.maxCompletion,
        Number(row.completion_percentage || 0)
      );
      if (row.created_at > viewerStat.lastWatchedAt) {
        viewerStat.lastWatchedAt = row.created_at;
      }
      entry.viewers.set(row.visitor_id, viewerStat);
      videoMap.set(row.video_id, entry);
    }

    const videos = Array.from(videoMap.values())
      .map((v) => {
        const avgCompletion =
          v.completionSamples.length > 0
            ? Math.round(
                v.completionSamples.reduce((a, b) => a + b, 0) /
                  v.completionSamples.length
              )
            : 0;
        const abandonedPlays = Math.max(0, v.plays - v.completedPlays);
        const avgWatchSeconds =
          v.plays > 0 ? Math.round(v.watchSeconds / v.plays) : 0;

        return {
          video_id: v.video_id,
          duration: Math.round(v.duration),
          plays: v.plays,
          replays: v.replays,
          uniqueViewers: v.viewers.size,
          completedPlays: v.completedPlays,
          abandonedPlays,
          totalWatchSeconds: Math.round(v.watchSeconds),
          avgWatchSeconds,
          avgCompletion,
          viewers: Array.from(v.viewers.values()).map((vw) => ({
            ...vw,
            watchSeconds: Math.round(vw.watchSeconds),
            maxCompletion: Math.round(vw.maxCompletion),
          })),
        };
      })
      .sort((a, b) => b.plays - a.plays);

    const totalPlays = videos.reduce((s, v) => s + v.plays, 0);
    const totalCompleted = videos.reduce((s, v) => s + v.completedPlays, 0);
    const totalAbandoned = videos.reduce((s, v) => s + v.abandonedPlays, 0);
    const totalWatchSeconds = videos.reduce((s, v) => s + v.totalWatchSeconds, 0);
    const allViewerIds = new Set((videoRows ?? []).map((r) => r.visitor_id));
    const avgCompletionRate =
      videos.length > 0
        ? Math.round(
            videos.reduce((s, v) => s + v.avgCompletion, 0) / videos.length
          )
        : 0;

    const mostWatched = videos[0]?.video_id ?? null;
    const mostReplayed =
      [...videos].sort((a, b) => b.replays - a.replays)[0]?.video_id ?? null;

    return sendJson(res, 200, {
      summary: {
        totalPlays,
        uniqueViewers: allViewerIds.size,
        avgCompletionRate,
        totalWatchSeconds,
        mostWatched,
        mostReplayed,
        completedPlays: totalCompleted,
        abandonedPlays: totalAbandoned,
      },
      videos,
    });
  } catch {
    return sendJson(res, 500, { error: 'Failed to load video analytics' });
  }
}
