import type { VercelRequest, VercelResponse } from '@vercel/node';
import { allowMethods, parseJsonBody, sendJson } from '../../_lib/http.js';
import { checkRateLimit, isValidUuid } from '../../_lib/security.js';
import { getSupabaseAdmin, isSupabaseConfigured } from '../../_lib/supabase.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!allowMethods(req, res, ['POST'])) return;
  if (!checkRateLimit(req, 'sessions-start', 60, 60_000)) {
    return sendJson(res, 429, { error: 'Too many requests' });
  }

  const body = parseJsonBody<{
    visitor_uuid?: string;
    session_uuid?: string;
  }>(req);

  if (!isValidUuid(body.visitor_uuid) || !isValidUuid(body.session_uuid)) {
    return sendJson(res, 400, { error: 'Invalid visitor_uuid or session_uuid' });
  }

  if (!isSupabaseConfigured()) {
    return sendJson(res, 200, { ok: true, persisted: false });
  }

  try {
    const supabase = getSupabaseAdmin();
    const now = new Date();
    const nowIso = now.toISOString();

    // Load inactivity timeout setting (default 30 min)
    const { data: timeoutSetting } = await supabase
      .from('app_settings')
      .select('value')
      .eq('key', 'session_inactivity_minutes')
      .maybeSingle();

    const inactivityMinutes =
      typeof timeoutSetting?.value === 'number' && timeoutSetting.value > 0
        ? timeoutSetting.value
        : 30;

    // Ensure visitor exists
    let { data: visitor } = await supabase
      .from('visitors')
      .select('id, total_visits, total_sessions, last_activity_at, instagram_username, identification_status, consent_choice')
      .eq('visitor_uuid', body.visitor_uuid)
      .maybeSingle();

    let isNewVisitor = false;
    if (!visitor) {
      isNewVisitor = true;
      const { data: created, error } = await supabase
        .from('visitors')
        .insert({
          visitor_uuid: body.visitor_uuid,
          identification_status: 'anonymous',
          consent_choice: 'pending',
          first_visit_at: nowIso,
          last_visit_at: nowIso,
          total_visits: 1,
          total_sessions: 0,
          last_activity_at: nowIso,
        })
        .select('id, total_visits, total_sessions, last_activity_at, instagram_username, identification_status, consent_choice')
        .single();
      if (error || !created) {
        return sendJson(res, 500, { error: 'Failed to create visitor' });
      }
      visitor = created;
    }

    // Check if this session_uuid already exists (page refresh within same session)
    const { data: existingSession } = await supabase
      .from('sessions')
      .select('id, session_uuid')
      .eq('session_uuid', body.session_uuid)
      .maybeSingle();

    if (existingSession) {
      await supabase
        .from('sessions')
        .update({ last_activity_at: nowIso })
        .eq('id', existingSession.id);

      await supabase
        .from('visitors')
        .update({ last_activity_at: nowIso })
        .eq('id', visitor.id);

      return sendJson(res, 200, {
        ok: true,
        persisted: true,
        resumed: true,
        session_id: existingSession.id,
        visitor: {
          identification_status: visitor.identification_status,
          instagram_username: visitor.instagram_username,
          consent_choice: visitor.consent_choice,
        },
      });
    }

    // Determine whether enough inactivity elapsed to count as a new visit
    const lastActivityMs = visitor.last_activity_at
      ? new Date(visitor.last_activity_at).getTime()
      : 0;
    const elapsedMinutes = (now.getTime() - lastActivityMs) / 60_000;
    const shouldIncrementVisit = !isNewVisitor && elapsedMinutes >= inactivityMinutes;

    const { data: createdSession, error: sessionErr } = await supabase
      .from('sessions')
      .insert({
        visitor_id: visitor.id,
        session_uuid: body.session_uuid,
        started_at: nowIso,
        last_activity_at: nowIso,
        duration_seconds: 0,
      })
      .select('id')
      .single();

    if (sessionErr || !createdSession) {
      return sendJson(res, 500, { error: 'Failed to start session' });
    }

    await supabase
      .from('visitors')
      .update({
        total_visits: shouldIncrementVisit
          ? visitor.total_visits + 1
          : visitor.total_visits,
        total_sessions: visitor.total_sessions + 1,
        last_visit_at: shouldIncrementVisit ? nowIso : undefined,
        last_activity_at: nowIso,
      })
      .eq('id', visitor.id);

    return sendJson(res, 200, {
      ok: true,
      persisted: true,
      resumed: false,
      session_id: createdSession.id,
      visitor: {
        identification_status: visitor.identification_status,
        instagram_username: visitor.instagram_username,
        consent_choice: visitor.consent_choice,
      },
    });
  } catch {
    return sendJson(res, 500, { error: 'Internal server error' });
  }
}
