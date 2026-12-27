import type { VercelRequest, VercelResponse } from '@vercel/node';
import { allowMethods, parseJsonBody, sendJson } from '../../_lib/http.js';
import { checkRateLimit, isValidUuid } from '../../_lib/security.js';
import { getSupabaseAdmin, isSupabaseConfigured } from '../../_lib/supabase.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!allowMethods(req, res, ['POST'])) return;
  if (!checkRateLimit(req, 'visitors-anonymous', 40, 60_000)) {
    return sendJson(res, 429, { error: 'Too many requests' });
  }

  const body = parseJsonBody<{ visitor_uuid?: string }>(req);
  if (!isValidUuid(body.visitor_uuid)) {
    return sendJson(res, 400, { error: 'Invalid visitor_uuid' });
  }

  if (!isSupabaseConfigured()) {
    return sendJson(res, 200, {
      ok: true,
      persisted: false,
      visitor_uuid: body.visitor_uuid,
      identification_status: 'anonymous',
    });
  }

  try {
    const supabase = getSupabaseAdmin();
    const now = new Date().toISOString();

    const { data: existing } = await supabase
      .from('visitors')
      .select('id, total_visits, identification_status')
      .eq('visitor_uuid', body.visitor_uuid)
      .maybeSingle();

    let visitorId: string;
    if (existing) {
      visitorId = existing.id;
      await supabase
        .from('visitors')
        .update({
          consent_choice: 'declined',
          consent_timestamp: now,
          last_visit_at: now,
          last_activity_at: now,
        })
        .eq('id', existing.id);
    } else {
      const { data: inserted, error: insertError } = await supabase
        .from('visitors')
        .insert({
          visitor_uuid: body.visitor_uuid,
          identification_status: 'anonymous',
          consent_choice: 'declined',
          consent_timestamp: now,
          first_visit_at: now,
          last_visit_at: now,
          total_visits: 1,
          last_activity_at: now,
        })
        .select('id')
        .single();

      if (insertError || !inserted) {
        return sendJson(res, 500, { error: 'Failed to record anonymous visitor' });
      }
      visitorId = inserted.id;
    }

    await supabase.from('consent_records').insert({
      visitor_id: visitorId,
      consent_type: 'instagram_identification',
      consent_value: 'declined',
      consent_timestamp: now,
    });

    return sendJson(res, 200, {
      ok: true,
      persisted: true,
      visitor_id: visitorId,
      visitor_uuid: body.visitor_uuid,
      identification_status: 'anonymous',
    });
  } catch {
    return sendJson(res, 500, { error: 'Internal server error' });
  }
}
