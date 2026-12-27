import type { VercelRequest, VercelResponse } from '@vercel/node';
import { allowMethods, parseJsonBody, sendJson } from '../../_lib/http.js';
import { requireAdmin, sanitizeString } from '../../_lib/security.js';
import { getSupabaseAdmin, isSupabaseConfigured } from '../../_lib/supabase.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!allowMethods(req, res, ['GET', 'POST', 'DELETE'])) return;
  if (!isSupabaseConfigured()) {
    return sendJson(res, 503, { error: 'Supabase is not configured on the server.' });
  }

  const admin = await requireAdmin(req);
  if (!admin) {
    return sendJson(res, 401, { error: 'Unauthorized' });
  }

  const supabase = getSupabaseAdmin();

  if (req.method === 'GET') {
    try {
      const [{ data: settingsRows = [] }, { count: activeIgConnections = 0 }] =
        await Promise.all([
          supabase.from('app_settings').select('key, value'),
          supabase
            .from('instagram_connections')
            .select('*', { count: 'exact', head: true })
            .eq('connection_status', 'connected'),
        ]);

      const settings: Record<string, unknown> = {};
      for (const row of settingsRows ?? []) {
        settings[row.key] = row.value;
      }

      return sendJson(res, 200, {
        settings,
        integrationStatus: {
          supabaseConnected: true,
          metaAppConfigured: Boolean(
            process.env.INSTAGRAM_APP_ID && process.env.INSTAGRAM_APP_SECRET
          ),
          oauthRedirectConfigured: Boolean(process.env.INSTAGRAM_REDIRECT_URI),
          tokenEncryptionConfigured:
            (process.env.TOKEN_ENCRYPTION_KEY || '').length === 64,
          activeInstagramConnections: activeIgConnections ?? 0,
        },
      });
    } catch {
      return sendJson(res, 500, { error: 'Failed to load settings' });
    }
  }

  if (req.method === 'POST') {
    try {
      const body = parseJsonBody<{
        consent_enabled?: boolean;
        consent_message?: string;
        session_inactivity_minutes?: number;
        data_retention_days?: number;
        video_tracking_enabled?: boolean;
      }>(req);

      const updates: { key: string; value: unknown }[] = [];
      if (typeof body.consent_enabled === 'boolean') {
        updates.push({ key: 'consent_enabled', value: body.consent_enabled });
      }
      if (typeof body.consent_message === 'string') {
        updates.push({
          key: 'consent_message',
          value: sanitizeString(body.consent_message, 300),
        });
      }
      if (
        typeof body.session_inactivity_minutes === 'number' &&
        body.session_inactivity_minutes >= 5 &&
        body.session_inactivity_minutes <= 240
      ) {
        updates.push({
          key: 'session_inactivity_minutes',
          value: Math.round(body.session_inactivity_minutes),
        });
      }
      if (
        typeof body.data_retention_days === 'number' &&
        body.data_retention_days >= 7 &&
        body.data_retention_days <= 3650
      ) {
        updates.push({
          key: 'data_retention_days',
          value: Math.round(body.data_retention_days),
        });
      }
      if (typeof body.video_tracking_enabled === 'boolean') {
        updates.push({
          key: 'video_tracking_enabled',
          value: body.video_tracking_enabled,
        });
      }

      for (const item of updates) {
        await supabase.from('app_settings').upsert(
          {
            key: item.key,
            value: item.value,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'key' }
        );
      }

      return sendJson(res, 200, { ok: true, updated: updates.length });
    } catch {
      return sendJson(res, 500, { error: 'Failed to save settings' });
    }
  }

  // DELETE: clear analytics test data (requires explicit action=clear_analytics)
  const action = Array.isArray(req.query.action)
    ? req.query.action[0]
    : req.query.action;
  if (action === 'clear_analytics') {
    try {
      await supabase
        .from('visitors')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000');
      return sendJson(res, 200, { ok: true, cleared: true });
    } catch {
      return sendJson(res, 500, { error: 'Failed to clear analytics' });
    }
  }

  return sendJson(res, 400, { error: 'Unsupported delete action' });
}
