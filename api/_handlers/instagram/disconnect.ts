import type { VercelRequest, VercelResponse } from '@vercel/node';
import { allowMethods, parseJsonBody, sendJson } from '../../_lib/http.js';
import { checkRateLimit, isValidUuid } from '../../_lib/security.js';
import { getSupabaseAdmin, isSupabaseConfigured } from '../../_lib/supabase.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!allowMethods(req, res, ['POST'])) return;
  if (!checkRateLimit(req, 'ig-disconnect', 20, 60_000)) {
    return sendJson(res, 429, { error: 'Too many requests' });
  }

  const body = parseJsonBody<{ visitor_uuid?: string }>(req);
  if (!isValidUuid(body.visitor_uuid)) {
    return sendJson(res, 400, { error: 'Invalid visitor_uuid' });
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
      return sendJson(res, 200, { ok: true, persisted: false });
    }

    await supabase
      .from('visitors')
      .update({
        instagram_user_id: null,
        instagram_username: null,
        identification_status: 'disconnected',
        consent_choice: 'withdrawn',
        consent_timestamp: nowIso,
        last_activity_at: nowIso,
      })
      .eq('id', visitor.id);

    await supabase
      .from('instagram_connections')
      .update({
        connection_status: 'disconnected',
        disconnected_at: nowIso,
        encrypted_access_token: null,
      })
      .eq('visitor_id', visitor.id)
      .eq('connection_status', 'connected');

    await supabase.from('consent_records').insert({
      visitor_id: visitor.id,
      consent_type: 'instagram_identification',
      consent_value: 'withdrawn',
      consent_timestamp: nowIso,
      withdrawn_at: nowIso,
    });

    return sendJson(res, 200, { ok: true, persisted: true });
  } catch {
    return sendJson(res, 500, { error: 'Internal server error' });
  }
}
