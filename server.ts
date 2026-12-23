import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import configHandler from './api/config';
import fleetLiveHandler from './api/fleet/live';
import healthHandler from './api/health';
import sightingsHandler from './api/sightings';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  app.use(express.json({ limit: '32kb' }));

  // Mount the exact same standalone Vercel serverless handlers for local dev parity
  app.all('/api/fleet/live', (req, res) => {
    void fleetLiveHandler(req, res);
  });

  app.all('/api/config', (req, res) => {
    configHandler(req, res);
  });

  app.all('/api/health', (req, res) => {
    healthHandler(req, res);
  });

  app.all('/api/sightings', (req, res) => {
    void sightingsHandler(req, res);
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`BUFT Bus Tracker listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
