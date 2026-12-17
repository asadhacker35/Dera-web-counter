import express from 'express';
import fs from 'node:fs';
import net from 'node:net';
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

export function isPrivateLanHost(host) {
  if (typeof host !== 'string') return false;
  const trimmed = host.trim();
  if (!trimmed) return false;
  if (trimmed === 'localhost' || trimmed === '127.0.0.1') return true;
  const match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(trimmed);
  if (!match) return false;
  const octets = match.slice(1).map(Number);
  if (octets.some((n) => n < 0 || n > 255)) return false;
  const [a, b] = octets;
  if (a === 10) return true;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  return false;
}

function sendTcpEscPos(host, port, buffer, timeoutMs = 3500) {
  return new Promise((resolve, reject) => {
    const socket = new net.Socket();
    let settled = false;

    const finish = (err) => {
      if (settled) return;
      settled = true;
      if (err) {
        socket.destroy();
        reject(err);
      } else {
        resolve();
      }
    };

    socket.setTimeout(timeoutMs);
    socket.once('timeout', () => finish(new Error(`Connection timed out (${host}:${port})`)));
    socket.once('error', (err) => finish(err));

    socket.connect(port, host, () => {
      socket.end(buffer, () => finish(null));
    });
  });
}

export function createApp(rootDir = __dirname) {
  const app = express();
  const distDir = path.join(rootDir, 'dist');
  const distIndexHtmlPath = path.join(distDir, 'index.html');
  const rootIndexHtmlPath = path.join(rootDir, 'index.html');

  const getIndexHtmlPath = () => (fs.existsSync(distIndexHtmlPath) ? distIndexHtmlPath : rootIndexHtmlPath);

  app.disable('x-powered-by');
  app.use(express.json({ limit: '128kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, app: 'counter' });
  });

  app.post('/api/print/tcp', async (req, res) => {
    const { host, port = 9100, payloadBase64 } = req.body || {};
    const portNum = Number(port);

    if (!isPrivateLanHost(host)) {
      res.status(400).json({ ok: false, error: 'Only private local Wi-Fi/LAN printer IPs (192.168.x.x / 10.x.x.x) are allowed.' });
      return;
    }
    if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
      res.status(400).json({ ok: false, error: 'Invalid TCP printer port.' });
      return;
    }
    if (typeof payloadBase64 !== 'string' || payloadBase64.length === 0) {
      res.status(400).json({ ok: false, error: 'Missing ESC/POS print payload.' });
      return;
    }

    const buffer = Buffer.from(payloadBase64, 'base64');
    if (buffer.length === 0 || buffer.length > 65536) {
      res.status(400).json({ ok: false, error: 'Print payload size out of bounds.' });
      return;
    }

    try {
      await sendTcpEscPos(host.trim(), portNum, buffer);
      res.json({ ok: true, bytesSent: buffer.length, host: host.trim(), port: portNum });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach thermal printer';
      res.status(502).json({ ok: false, error: msg });
    }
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
