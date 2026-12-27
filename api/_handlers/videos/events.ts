import type { VercelRequest, VercelResponse } from '@vercel/node';
import { allowMethods, parseJsonBody, sendJson } from '../../_lib/http.js';
import { checkRateLimit, isValidUuid, sanitizeString } from '../../_lib/security.js';
import { getSupabaseAdmin, isSupabaseConfigured } from '../../_lib/supabase.js';

const ALLOWED_EVENTS = new Set([
  'started',
  'paused',
  'resumed',
  'progress',
  'completed',
  'replayed',
]);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!allowMethods(req, res, ['POST'])) return;
  if (!checkRateLimit(req, 'video-events', 180, 60_000)) {
    return sendJson(res, 429, { error: 'Too many requests' });
  }

  const body = parseJsonBody<{
    visitor_uuid?: string;
    session_uuid?: string;
    video_id?: string;
    event_type?: string;
    playback_position?: number;
    video_duration?: number;
    completion_percentage?: number;
    watched_seconds_delta?: number;
  }>(req);

  if (!isValidUuid(body.visitor_uuid)) {
    return sendJson(res, 400, { error: 'Invalid visitor_uuid' });
  }

  const videoId = sanitizeString(body.video_id, 64);
  const eventType = sanitizeString(body.event_type, 32);

  if (!videoId || !ALLOWED_EVENTS.has(eventType)) {
    return sendJson(res, 400, { error: 'Invalid video_id or event_type' });
  }

  const clampNum = (v: unknown, min: number, max: number) =>
    typeof v === 'number' && Number.isFinite(v)
      ? Math.max(min, Math.min(max, Number(v.toFixed(2))))
      : 0;

  const playbackPosition = clampNum(body.playback_position, 0, 86400);
  const videoDuration = clampNum(body.video_duration, 0, 86400);
  const completionPct = clampNum(body.completion_percentage, 0, 100);
  const watchedDelta = clampNum(body.watched_seconds_delta, 0, 600);

  if (!isSupabaseConfigured()) {
    return sendJson(res, 200, { ok: true, persisted: false });
  }

  try {
    const supabase = getSupabaseAdmin();
    const nowIso = new Date().toISOString();

    // Respect admin video_tracking_enabled setting
    const { data: setting } = await supabase
      .from('app_settings')
      .select('value')
      .eq('key', 'video_tracking_enabled')
      .maybeSingle();

    if (setting && setting.value === false) {
      return sendJson(res, 200, { ok: true, persisted: false, disabled: true });
    }

    let { data: visitor } = await supabase
      .from('visitors')
      .select('id')
      .eq('visitor_uuid', body.visitor_uuid)
      .maybeSingle();

    if (!visitor) {
      const { data: created } = await supabase
        .from('visitors')
        .insert({
          visitor_uuid: body.visitor_uuid,
          identification_status: 'anonymous',
          consent_choice: 'pending',
          first_visit_at: nowIso,
          last_visit_at: nowIso,
          last_activity_at: nowIso,
        })
        .select('id')
        .single();
      visitor = created;
    }

    if (!visitor) {
      return sendJson(res, 500, { error: 'Failed to resolve visitor' });
    }

    let sessionId: string | null = null;
    if (isValidUuid(body.session_uuid)) {
      const { data: sess } = await supabase
        .from('sessions')
        .select('id')
        .eq('session_uuid', body.session_uuid)
        .maybeSingle();
      sessionId = sess?.id ?? null;
    }

    await supabase.from('video_analytics').insert({
      visitor_id: visitor.id,
      session_id: sessionId,
      video_id: videoId,
      event_type: eventType,
      playback_position: playbackPosition,
      video_duration: videoDuration,
      completion_percentage: completionPct,
      watched_seconds_delta: watchedDelta,
      created_at: nowIso,
    });

    await supabase
      .from('visitors')
      .update({ last_activity_at: nowIso })
      .eq('id', visitor.id);

    return sendJson(res, 200, { ok: true, persisted: true });
  } catch {
    return sendJson(res, 500, { error: 'Internal server error' });
  }
}
