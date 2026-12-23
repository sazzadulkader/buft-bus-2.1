import type { IncomingMessage, ServerResponse } from 'http';
import { addSighting, listSightings } from './_lib/sightings';

function sendJson(res: ServerResponse, statusCode: number, data: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown> | null> {
  // Support pre-parsed req.body (Vercel / Express json middleware)
  const maybeBody = (req as IncomingMessage & { body?: unknown }).body;
  if (maybeBody && typeof maybeBody === 'object' && !Array.isArray(maybeBody)) {
    return maybeBody as Record<string, unknown>;
  }
  if (typeof maybeBody === 'string') {
    try {
      const parsed = JSON.parse(maybeBody);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : null;
    } catch {
      return null;
    }
  }

  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let total = 0;
    const MAX_BYTES = 16 * 1024;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > MAX_BYTES) {
        resolve(null);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        if (!raw) {
          resolve(null);
          return;
        }
        const parsed = JSON.parse(raw);
        resolve(parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null);
      } catch {
        resolve(null);
      }
    });
    req.on('error', () => resolve(null));
  });
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    if (req.method === 'GET') {
      sendJson(res, 200, { ok: true, items: listSightings() });
      return;
    }

    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      if (!body) {
        sendJson(res, 400, { ok: false, error: 'Invalid JSON payload' });
        return;
      }
      const result = addSighting(body);
      if (result.error || !result.item) {
        sendJson(res, 400, { ok: false, error: result.error ?? 'Could not save sighting' });
        return;
      }
      sendJson(res, 201, { ok: true, item: result.item });
      return;
    }

    sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  } catch {
    sendJson(res, 200, { ok: false, items: listSightings(), error: 'Temporary board error' });
  }
}
