import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.ts';
import { runMigrations } from './db/migrate.ts';
import { createApiRouter } from './routes/api.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp(dbPath?: string) {
  const db = runMigrations(dbPath);
  const app = express();

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '5mb' }));
  app.use('/api', createApiRouter(db));

  if (fs.existsSync(config.webDistDir)) {
    app.use(express.static(config.webDistDir, { dotfiles: 'allow' }));
    app.get(/^(?!\/api\/).*/, (_req, res) => {
      res.sendFile('index.html', { root: config.webDistDir, dotfiles: 'allow' });
    });
  } else {
    app.get('/', (_req, res) => {
      res.status(200).json({
        name: 'ZYVERA OSINT NEXUS API',
        message: 'Frontend build not found yet. Run npm run build:web or Vite dev server.',
      });
    });
  }

  return { app, db };
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const { app } = createApp();
  app.listen(config.port, config.host, () => {
    console.log(`ZYVERA OSINT NEXUS server listening on http://${config.host}:${config.port}`);
  });
}
