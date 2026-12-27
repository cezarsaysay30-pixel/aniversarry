import type { VercelRequest, VercelResponse } from '@vercel/node';
import { allowMethods } from '../../_lib/http.js';
import { encryptToken, isValidUuid } from '../../_lib/security.js';
import { getSupabaseAdmin, isSupabaseConfigured } from '../../_lib/supabase.js';

function getAppBaseUrl(req: VercelRequest): string {
  if (process.env.APP_BASE_URL) {
    return process.env.APP_BASE_URL.replace(/\/+$/, '');
  }
  const proto = (req.headers['x-forwarded-proto'] as string) || 'https';
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host || 'localhost:5173';
  return `${proto}://${host}`;
}

function parseCookies(header?: string): Record<string, string> {
  if (!header) return {};
  return header.split(';').reduce<Record<string, string>>((acc, part) => {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      acc[k] = decodeURIComponent(v);
    }
    return acc;
  }, {});
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!allowMethods(req, res, ['GET'])) return;

  const baseUrl = getAppBaseUrl(req);
  const errorParam = Array.isArray(req.query.error)
    ? req.query.error[0]
    : req.query.error;
  const code = Array.isArray(req.query.code) ? req.query.code[0] : req.query.code;
  const state = Array.isArray(req.query.state)
    ? req.query.state[0]
    : req.query.state;

  // Clear state cookie regardless of outcome
  res.setHeader(
    'Set-Cookie',
    'ig_oauth_state=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0'
  );

  if (errorParam) {
    const reason =
      errorParam === 'access_denied' ? 'cancelled' : 'authorization_failed';
    return res.redirect(302, `${baseUrl}/?ig_error=${reason}`);
  }

  if (!code || !state) {
    return res.redirect(302, `${baseUrl}/?ig_error=missing_code`);
  }

  // Validate CSRF state against DB and/or HttpOnly cookie
  let visitorUuid: string | null = null;
  const cookies = parseCookies(req.headers.cookie);
  const cookiePair = cookies.ig_oauth_state?.split('.');
  if (cookiePair && cookiePair.length === 2 && cookiePair[0] === state) {
    visitorUuid = cookiePair[1];
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = getSupabaseAdmin();
      const { data: stateRow } = await supabase
        .from('oauth_states')
        .select('state, visitor_uuid, expires_at')
        .eq('state', state)
        .maybeSingle();

      if (stateRow) {
        // Single-use state: delete immediately
        await supabase.from('oauth_states').delete().eq('state', state);
        if (new Date(stateRow.expires_at).getTime() >= Date.now()) {
          visitorUuid = stateRow.visitor_uuid;
        } else {
          return res.redirect(302, `${baseUrl}/?ig_error=state_expired`);
        }
      }
    } catch {
      // Fall back to verified HttpOnly cookie if DB lookup fails
    }
  }

  if (!isValidUuid(visitorUuid)) {
    return res.redirect(302, `${baseUrl}/?ig_error=invalid_state`);
  }

  const appId = process.env.INSTAGRAM_APP_ID;
  const appSecret = process.env.INSTAGRAM_APP_SECRET;
  const redirectUri =
    process.env.INSTAGRAM_REDIRECT_URI || `${baseUrl}/api/instagram/callback`;

  if (!appId || !appSecret) {
    return res.redirect(302, `${baseUrl}/?ig_error=not_configured`);
  }

  try {
    // 1. Exchange authorization code for short-lived Instagram User Access Token (server-side)
    const tokenForm = new URLSearchParams({
      client_id: appId,
      client_secret: appSecret,
      grant_type: 'authorization_code',
      redirect_uri: redirectUri,
      code,
    });

    const tokenRes = await fetch('https://api.instagram.com/oauth/access_token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: tokenForm.toString(),
    });

    const tokenData = (await tokenRes.json()) as {
      access_token?: string;
      user_id?: string | number;
      error_message?: string;
      error_type?: string;
    };

    if (!tokenRes.ok || !tokenData.access_token) {
      const msg = (tokenData.error_message || '').toLowerCase();
      if (msg.includes('business') || msg.includes('creator') || msg.includes('professional')) {
        return res.redirect(302, `${baseUrl}/?ig_error=professional_account_required`);
      }
      return res.redirect(302, `${baseUrl}/?ig_error=token_exchange_failed`);
    }

    let finalToken = tokenData.access_token;
    let expiresAtIso: string | null = new Date(
      Date.now() + 60 * 60 * 1000
    ).toISOString();

    // 2. Attempt exchange for long-lived 60-day Instagram User Access Token
    try {
      const longUrl = new URL('https://graph.instagram.com/access_token');
      longUrl.searchParams.set('grant_type', 'ig_exchange_token');
      longUrl.searchParams.set('client_secret', appSecret);
      longUrl.searchParams.set('access_token', tokenData.access_token);

      const longRes = await fetch(longUrl.toString());
      if (longRes.ok) {
        const longData = (await longRes.json()) as {
          access_token?: string;
          expires_in?: number;
        };
        if (longData.access_token) {
          finalToken = longData.access_token;
          const ttlSec =
            typeof longData.expires_in === 'number' ? longData.expires_in : 5184000;
          expiresAtIso = new Date(Date.now() + ttlSec * 1000).toISOString();
        }
      }
    } catch {
      // Short-lived token is still valid for retrieving /me
    }

    // 3. Retrieve permitted Instagram account profile (user_id, username)
    const profileUrl = new URL('https://graph.instagram.com/v27.0/me');
    profileUrl.searchParams.set('fields', 'user_id,username');
    profileUrl.searchParams.set('access_token', finalToken);

    const profileRes = await fetch(profileUrl.toString());
    const profileData = (await profileRes.json()) as {
      id?: string;
      user_id?: string;
      username?: string;
      error?: { message?: string; code?: number };
    };

    if (!profileRes.ok || !profileData.username) {
      const errCode = profileData.error?.code;
      const errMsg = (profileData.error?.message || '').toLowerCase();
      if (errCode === 10 || errMsg.includes('business') || errMsg.includes('creator')) {
        return res.redirect(302, `${baseUrl}/?ig_error=professional_account_required`);
      }
      return res.redirect(302, `${baseUrl}/?ig_error=profile_fetch_failed`);
    }

    const instagramUserId = String(
      profileData.user_id || profileData.id || tokenData.user_id || ''
    );
    const instagramUsername = profileData.username;

    // 4. Persist verified Instagram identity & encrypted token server-side
    if (isSupabaseConfigured()) {
      const supabase = getSupabaseAdmin();
      const nowIso = new Date().toISOString();

      const { data: existingVisitor } = await supabase
        .from('visitors')
        .select('id')
        .eq('visitor_uuid', visitorUuid)
        .maybeSingle();

      let visitorId = existingVisitor?.id;
      if (!visitorId) {
        const { data: createdVisitor } = await supabase
          .from('visitors')
          .insert({
            visitor_uuid: visitorUuid,
            instagram_user_id: instagramUserId,
            instagram_username: instagramUsername,
            identification_status: 'identified',
            consent_choice: 'accepted',
            consent_timestamp: nowIso,
            first_visit_at: nowIso,
            last_visit_at: nowIso,
            total_visits: 1,
            last_activity_at: nowIso,
          })
          .select('id')
          .single();
        visitorId = createdVisitor?.id;
      } else {
        await supabase
          .from('visitors')
          .update({
            instagram_user_id: instagramUserId,
            instagram_username: instagramUsername,
            identification_status: 'identified',
            consent_choice: 'accepted',
            consent_timestamp: nowIso,
            last_visit_at: nowIso,
            last_activity_at: nowIso,
          })
          .eq('id', visitorId);
      }

      if (visitorId) {
        await supabase.from('consent_records').insert({
          visitor_id: visitorId,
          consent_type: 'instagram_identification',
          consent_value: 'accepted',
          consent_timestamp: nowIso,
        });

        await supabase.from('instagram_connections').upsert(
          {
            visitor_id: visitorId,
            instagram_user_id: instagramUserId,
            instagram_username: instagramUsername,
            connection_status: 'connected',
            connected_at: nowIso,
            disconnected_at: null,
            token_expiration_at: expiresAtIso,
            encrypted_access_token: encryptToken(finalToken),
          },
          { onConflict: 'visitor_id,instagram_user_id' }
        );
      }
    }

    const redirectSuccess = new URL(baseUrl);
    redirectSuccess.searchParams.set('ig_connected', '1');
    redirectSuccess.searchParams.set('ig_user', instagramUsername);
    return res.redirect(302, redirectSuccess.toString());
  } catch {
    return res.redirect(302, `${baseUrl}/?ig_error=unexpected_error`);
  }
}
