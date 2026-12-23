import type { IncomingMessage, ServerResponse } from 'http';
import { BUFT_CAMPUS, OFFICIAL_PORTAL_URL, getLiveFleetSnapshot } from '../_lib/fleet';

function sendJson(res: ServerResponse, statusCode: number, data: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=8, stale-while-revalidate=15');
  res.end(JSON.stringify(data));
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method && req.method !== 'GET') {
    sendJson(res, 405, { ok: false, error: 'Method not allowed' });
    return;
  }

  try {
    const reqUrl = new URL(req.url ?? '/api/fleet/live', 'http://localhost');
    const force = reqUrl.searchParams.get('refresh') === '1';
    const snapshot = await getLiveFleetSnapshot(force);
    sendJson(res, 200, snapshot);
  } catch (err) {
    // Never crash with HTTP 500 on Vercel — return structured diagnostic payload
    const message = err instanceof Error ? err.message : 'Unexpected telemetry error';
    sendJson(res, 200, {
      ok: false,
      vehicles: [],
      diagnostics: {
        total: 25,
        running: 0,
        stopped: 0,
        offline: 25,
        withGpsFix: 0,
        bootstrapErrors: 25,
        telemetryErrors: 0,
        timeouts: 0,
        durationMs: 0,
        cacheHit: false,
        snapshotTtlMs: 10_000,
        sessionTtlMs: 1_500_000,
        portalUrl: OFFICIAL_PORTAL_URL,
        error: message,
      },
      syncedAt: new Date().toISOString(),
      campus: BUFT_CAMPUS,
    });
  }
}
