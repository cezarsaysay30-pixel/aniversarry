import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { allowMethods } from '../../_lib/http.js';
import { checkRateLimit, isValidUuid } from '../../_lib/security.js';
import { getSupabaseAdmin, isSupabaseConfigured } from '../../_lib/supabase.js';

function getAppBaseUrl(req: VercelRequest): string {
  if (process.env.APP_BASE_URL) {
    return process.env.APP_BASE_URL.replace(/\/+$/, '');
  }
  const proto = (req.headers['x-forwarded-proto'] as string) || 'https';
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host || 'localhost:5173';
  return `${proto}://${host}`;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!allowMethods(req, res, ['GET'])) return;
  if (!checkRateLimit(req, 'ig-login', 30, 60_000)) {
    return res.redirect(302, '/?ig_error=rate_limited');
  }

  const baseUrl = getAppBaseUrl(req);
  const visitorUuid = Array.isArray(req.query.visitor_uuid)
    ? req.query.visitor_uuid[0]
    : req.query.visitor_uuid;

  if (!isValidUuid(visitorUuid)) {
    return res.redirect(302, `${baseUrl}/?ig_error=invalid_visitor`);
  }

  const appId = process.env.INSTAGRAM_APP_ID;
  const redirectUri =
    process.env.INSTAGRAM_REDIRECT_URI || `${baseUrl}/api/instagram/callback`;

  if (!appId || !process.env.INSTAGRAM_APP_SECRET) {
    return res.redirect(302, `${baseUrl}/?ig_error=not_configured`);
  }

  const state = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

  if (isSupabaseConfigured()) {
    try {
      const supabase = getSupabaseAdmin();
      await supabase.from('oauth_states').insert({
        state,
        visitor_uuid: visitorUuid,
        expires_at: expiresAt,
      });
    } catch {
      // Cookie fallback still enforces CSRF state validation
    }
  }

  // HttpOnly CSRF state cookie binding state + visitor_uuid
  const cookieValue = encodeURIComponent(`${state}.${visitorUuid}`);
  const isSecure = baseUrl.startsWith('https://');
  res.setHeader(
    'Set-Cookie',
    `ig_oauth_state=${cookieValue}; HttpOnly; SameSite=Lax; Path=/; Max-Age=600${isSecure ? '; Secure' : ''}`
  );

  // Official Meta Instagram API with Instagram Login authorization URL
  const authUrl = new URL('https://www.instagram.com/oauth/authorize');
  authUrl.searchParams.set('enable_fb_login', '0');
  authUrl.searchParams.set('force_authentication', '1');
  authUrl.searchParams.set('client_id', appId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'instagram_business_basic');
  authUrl.searchParams.set('state', state);

  return res.redirect(302, authUrl.toString());
}
