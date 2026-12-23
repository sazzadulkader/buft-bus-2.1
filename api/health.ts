import type { IncomingMessage, ServerResponse } from 'http';
import { BONGOIOT_QUICKVIEW_URLS, BUFT_CAMPUS } from './_lib/fleet';

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  if (req.method && req.method !== 'GET') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }));
    return;
  }

  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(
    JSON.stringify({
      ok: true,
      service: 'buft-bus-tracker',
      fleetCount: BONGOIOT_QUICKVIEW_URLS.length,
      campus: BUFT_CAMPUS,
      uptimeSec: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    })
  );
}
