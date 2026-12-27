import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sendJson } from './_lib/http.js';
import visitorsAnonymous from './_handlers/visitors/anonymous.js';
import visitorsConsent from './_handlers/visitors/consent.js';
import sessionsStart from './_handlers/sessions/start.js';
import sessionsEnd from './_handlers/sessions/end.js';
import eventsHandler from './_handlers/events.js';
import videoEventsHandler from './_handlers/videos/events.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const routeParam = Array.isArray(req.query.route)
    ? req.query.route[0]
    : req.query.route || '';

  switch (routeParam) {
    case 'visitors/anonymous':
      return visitorsAnonymous(req, res);
    case 'visitors/consent':
      return visitorsConsent(req, res);
    case 'sessions/start':
      return sessionsStart(req, res);
    case 'sessions/end':
      return sessionsEnd(req, res);
    case 'events':
      return eventsHandler(req, res);
    case 'videos/events':
      return videoEventsHandler(req, res);
    default:
      return sendJson(res, 404, { error: 'Not found' });
  }
}
