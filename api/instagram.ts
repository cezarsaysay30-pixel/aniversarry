import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sendJson } from './_lib/http.js';
import igLogin from './_handlers/instagram/login.js';
import igCallback from './_handlers/instagram/callback.js';
import igDisconnect from './_handlers/instagram/disconnect.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const routeParam = Array.isArray(req.query.route)
    ? req.query.route[0]
    : req.query.route || '';

  switch (routeParam) {
    case 'login':
      return igLogin(req, res);
    case 'callback':
      return igCallback(req, res);
    case 'disconnect':
      return igDisconnect(req, res);
    default:
      return sendJson(res, 404, { error: 'Not found' });
  }
}
