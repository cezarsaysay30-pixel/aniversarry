import type { VercelRequest, VercelResponse } from '@vercel/node';
import { allowMethods, parseJsonBody, sendJson } from '../../_lib/http.js';
import { checkRateLimit, isValidUuid } from '../../_lib/security.js';
import { getSupabaseAdmin, isSupabaseConfigured } from '../../_lib/supabase.js';

type ConsentValue = 'accepted' | 'declined' | 'withdrawn';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!allowMethods(req, res, ['POST'])) return;
  if (!checkRateLimit(req, 'visitors-consent', 40, 60_000)) {
    return sendJson(res, 429, { error: 'Too many requests' });
  }

  const body = parseJsonBody<{
    visitor_uuid?: string;
    consent_value?: ConsentValue;
  }>(req);

  if (!isValidUuid(body.visitor_uuid)) {
    return sendJson(res, 400, { error: 'Invalid visitor_uuid' });
  }

  const consentValue = body.consent_value;
  if (
    consentValue !== 'accepted' &&
    consentValue !== 'declined' &&
    consentValue !== 'withdrawn'
  ) {
    return sendJson(res, 400, { error: 'Invalid consent_value' });
  }

  if (!isSupabaseConfigured()) {
    return sendJson(res, 200, { ok: true, persisted: false });
  }

  try {
    const supabase = getSupabaseAdmin();
    const now = new Date().toISOString();

    const { data: existing } = await supabase
      .from('visitors')
      .select('id')
      .eq('visitor_uuid', body.visitor_uuid)
      .maybeSingle();

    let visitorId = existing?.id;

    if (!visitorId) {
      const { data: created, error } = await supabase
        .from('visitors')
        .insert({
          visitor_uuid: body.visitor_uuid,
          identification_status: 'anonymous',
          consent_choice: consentValue,
          consent_timestamp: now,
          first_visit_at: now,
          last_visit_at: now,
          last_activity_at: now,
        })
        .select('id')
        .single();
      if (error || !created) {
        return sendJson(res, 500, { error: 'Failed to create visitor record' });
      }
      visitorId = created.id;
    } else {
      const updatePayload: Record<string, unknown> = {
        consent_choice: consentValue,
        consent_timestamp: now,
        last_activity_at: now,
      };
      if (consentValue === 'withdrawn') {
        updatePayload.identification_status = 'disconnected';
        updatePayload.instagram_user_id = null;
        updatePayload.instagram_username = null;
      }
      await supabase.from('visitors').update(updatePayload).eq('id', visitorId);
    }

    await supabase.from('consent_records').insert({
      visitor_id: visitorId,
      consent_type: 'instagram_identification',
      consent_value: consentValue,
      consent_timestamp: now,
      withdrawn_at: consentValue === 'withdrawn' ? now : null,
    });

    if (consentValue === 'withdrawn') {
      await supabase
        .from('instagram_connections')
        .update({
          connection_status: 'disconnected',
          disconnected_at: now,
          encrypted_access_token: null,
        })
        .eq('visitor_id', visitorId)
        .eq('connection_status', 'connected');
    }

    return sendJson(res, 200, {
      ok: true,
      persisted: true,
      visitor_id: visitorId,
      consent_value: consentValue,
    });
  } catch {
    return sendJson(res, 500, { error: 'Internal server error' });
  }
}
