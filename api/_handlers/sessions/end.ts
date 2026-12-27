import type { VercelRequest, VercelResponse } from '@vercel/node';
import { allowMethods, parseJsonBody, sendJson } from '../../_lib/http.js';
import { checkRateLimit, isValidUuid } from '../../_lib/security.js';
import { getSupabaseAdmin, isSupabaseConfigured } from '../../_lib/supabase.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!allowMethods(req, res, ['POST'])) return;
  if (!checkRateLimit(req, 'sessions-end', 80, 60_000)) {
    return sendJson(res, 429, { error: 'Too many requests' });
  }

  const body = parseJsonBody<{
    session_uuid?: string;
    duration_seconds?: number;
  }>(req);

  if (!isValidUuid(body.session_uuid)) {
    return sendJson(res, 400, { error: 'Invalid session_uuid' });
  }

  if (!isSupabaseConfigured()) {
    return sendJson(res, 200, { ok: true, persisted: false });
  }

  try {
    const supabase = getSupabaseAdmin();
    const now = new Date();
    const nowIso = now.toISOString();

    const { data: session } = await supabase
      .from('sessions')
      .select('id, visitor_id, started_at')
      .eq('session_uuid', body.session_uuid)
      .maybeSingle();

    if (!session) {
      return sendJson(res, 200, { ok: true, persisted: false });
    }

    const computedDuration = Math.max(
      0,
      Math.round((now.getTime() - new Date(session.started_at).getTime()) / 1000)
    );
    const safeDuration =
      typeof body.duration_seconds === 'number' &&
      Number.isFinite(body.duration_seconds) &&
      body.duration_seconds >= 0 &&
      body.duration_seconds <= 86400
        ? Math.round(body.duration_seconds)
        : Math.min(computedDuration, 86400);

    await supabase
      .from('sessions')
      .update({
        ended_at: nowIso,
        last_activity_at: nowIso,
        duration_seconds: safeDuration,
      })
      .eq('id', session.id);

    await supabase
      .from('visitors')
      .update({ last_activity_at: nowIso })
      .eq('id', session.visitor_id);

    return sendJson(res, 200, { ok: true, persisted: true });
  } catch {
    return sendJson(res, 500, { error: 'Internal server error' });
  }
}
