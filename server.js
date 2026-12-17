import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BLOCKED_TOP_LEVEL = new Set([
  'node_modules',
  'server.js',
  'server.test.mjs',
  'package.json',
  'package-lock.json',
  'metadata.json',
  'README.md',
  'firestore.rules',
  'firestore.indexes.json',
  'firebase-applet-config.json',
  'src',
  'dist',
  'vite.config.ts',
  'tsconfig.json',
]);

export function isBlockedPath(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return true;
  }

  const normalized = decoded.replace(/\\/g, '/');
  const segments = normalized.split('/').filter(Boolean);
  if (segments.length === 0) return false;

  if (segments.some((seg) => seg === '..' || seg.startsWith('.'))) {
    return true;
  }

  return BLOCKED_TOP_LEVEL.has(segments[0]);
}

export function hasFileExtension(urlPath) {
  const base = path.posix.basename(urlPath);
  return base.includes('.') && !base.startsWith('.');
}

export function createApp(rootDir = __dirname) {
  const app = express();
  const distDir = path.join(rootDir, 'dist');
  const distIndexHtmlPath = path.join(distDir, 'index.html');
  const rootIndexHtmlPath = path.join(rootDir, 'index.html');

  const getIndexHtmlPath = () => (fs.existsSync(distIndexHtmlPath) ? distIndexHtmlPath : rootIndexHtmlPath);

  app.disable('x-powered-by');

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, app: 'counter' });
  });

  app.use((req, res, next) => {
    if (isBlockedPath(req.path)) {
      res.status(404).type('text/plain').send('Not Found');
      return;
    }
    next();
  });

  const staticOptions = {
    dotfiles: 'ignore',
    index: 'index.html',
    setHeaders(res, filePath) {
      if (filePath.endsWith('.webmanifest')) {
        res.type('application/manifest+json');
      }
    },
  };

  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir, staticOptions));
  }

  app.use(express.static(rootDir, staticOptions));

  app.use((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.status(405).type('text/plain').send('Method Not Allowed');
      return;
    }
    if (hasFileExtension(req.path)) {
      res.status(404).type('text/plain').send('Not Found');
      return;
    }
    const indexHtmlPath = getIndexHtmlPath();
    if (!fs.existsSync(indexHtmlPath)) {
      res.status(500).type('text/plain').send('Missing index.html');
      return;
    }
    res.sendFile(indexHtmlPath);
  });

  return app;
}

const isMainModule =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMainModule) {
  const port = Number(process.env.PORT) || 3000;
  const host = '0.0.0.0';
  const app = createApp();
  app.listen(port, host, () => {
    console.log(`Dera Shanwari Counter App listening on http://${host}:${port}`);
  });
}
