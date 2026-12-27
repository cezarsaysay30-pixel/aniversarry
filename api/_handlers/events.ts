import type { VercelRequest, VercelResponse } from '@vercel/node';
import { allowMethods, parseJsonBody, sendJson } from '../_lib/http.js';
import {
  checkRateLimit,
  isValidUuid,
  sanitizeMetadata,
  sanitizeString,
} from '../_lib/security.js';
import { getSupabaseAdmin, isSupabaseConfigured } from '../_lib/supabase.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!allowMethods(req, res, ['POST'])) return;
  if (!checkRateLimit(req, 'events', 120, 60_000)) {
    return sendJson(res, 429, { error: 'Too many requests' });
  }

  const body = parseJsonBody<{
    visitor_uuid?: string;
    session_uuid?: string;
    event_type?: string;
    event_metadata?: Record<string, unknown>;
  }>(req);

  if (!isValidUuid(body.visitor_uuid)) {
    return sendJson(res, 400, { error: 'Invalid visitor_uuid' });
  }

  const eventType = sanitizeString(body.event_type, 64);
  if (!eventType) {
    return sendJson(res, 400, { error: 'Missing event_type' });
  }

  if (!isSupabaseConfigured()) {
    return sendJson(res, 200, { ok: true, persisted: false });
  }

  try {
    const supabase = getSupabaseAdmin();
    const nowIso = new Date().toISOString();

    const { data: visitor } = await supabase
      .from('visitors')
      .select('id')
      .eq('visitor_uuid', body.visitor_uuid)
      .maybeSingle();

    if (!visitor) {
      return sendJson(res, 404, { error: 'Visitor not found' });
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

    await supabase.from('visitor_events').insert({
      visitor_id: visitor.id,
      session_id: sessionId,
      event_type: eventType,
      event_metadata: sanitizeMetadata(body.event_metadata),
      created_at: nowIso,
    });

    await supabase
      .from('visitors')
      .update({ last_activity_at: nowIso })
      .eq('id', visitor.id);

    if (sessionId) {
      await supabase
        .from('sessions')
        .update({ last_activity_at: nowIso })
        .eq('id', sessionId);
    }

    return sendJson(res, 200, { ok: true, persisted: true });
  } catch {
    return sendJson(res, 500, { error: 'Internal server error' });
  }
}
