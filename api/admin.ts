import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sendJson } from './_lib/http.js';
import adminDashboard from './_handlers/admin/dashboard.js';
import adminVisitors from './_handlers/admin/visitors.js';
import adminVisitorById from './_handlers/admin/visitorById.js';
import adminVideos from './_handlers/admin/videos.js';
import adminSettings from './_handlers/admin/settings.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const routeParam = Array.isArray(req.query.route)
    ? req.query.route[0]
    : req.query.route || '';

  switch (routeParam) {
    case 'dashboard':
      return adminDashboard(req, res);
    case 'visitors':
      return adminVisitors(req, res);
    case 'visitor-detail':
      return adminVisitorById(req, res);
    case 'videos':
      return adminVideos(req, res);
    case 'settings':
      return adminSettings(req, res);
    default:
      return sendJson(res, 404, { error: 'Not found' });
  }
}
