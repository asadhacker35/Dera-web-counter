import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import { createApp, hasFileExtension, isBlockedPath, isPrivateLanHost } from './server.js';

test('isBlockedPath blocks dotfiles, config/rules, server source, and traversal', () => {
  assert.equal(isBlockedPath('/.env'), true);
  assert.equal(isBlockedPath('/.env.example'), true);
  assert.equal(isBlockedPath('/package.json'), true);
  assert.equal(isBlockedPath('/server.js'), true);
  assert.equal(isBlockedPath('/firestore.rules'), true);
  assert.equal(isBlockedPath('/firestore.indexes.json'), true);
  assert.equal(isBlockedPath('/firebase-applet-config.json'), true);
  assert.equal(isBlockedPath('/../etc/passwd'), true);

  assert.equal(isBlockedPath('/'), false);
  assert.equal(isBlockedPath('/index.html'), false);
  assert.equal(isBlockedPath('/js/counter.js'), false);
  assert.equal(isBlockedPath('/css/styles.css'), false);
  assert.equal(isBlockedPath('/orders'), false);
});

test('hasFileExtension distinguishes static assets from SPA routes', () => {
  assert.equal(hasFileExtension('/js/counter.js'), true);
  assert.equal(hasFileExtension('/missing.png'), true);
  assert.equal(hasFileExtension('/orders'), false);
  assert.equal(hasFileExtension('/'), false);
});

test('isPrivateLanHost permits LAN IPs and blocks public or cloud metadata IPs', () => {
  assert.equal(isPrivateLanHost('192.168.1.50'), true);
  assert.equal(isPrivateLanHost('10.1.2.3'), true);
  assert.equal(isPrivateLanHost('172.20.1.5'), true);
  assert.equal(isPrivateLanHost('127.0.0.1'), true);
  assert.equal(isPrivateLanHost('169.254.169.254'), false);
  assert.equal(isPrivateLanHost('8.8.8.8'), false);
});

test('Express server serves counter app, static assets, SPA routes, blocks private files, and proxies LAN TCP printing', async () => {
  const app = createApp();
  const server = http.createServer(app);

  // Mock local thermal TCP printer receiving raw ESC/POS bytes
  const receivedChunks = [];
  let resolvePrinterDone;
  const printerDone = new Promise((resolve) => {
    resolvePrinterDone = resolve;
  });
  const mockPrinter = net.createServer((socket) => {
    socket.on('data', (chunk) => receivedChunks.push(chunk));
    socket.on('end', () => resolvePrinterDone());
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  await new Promise((resolve) => mockPrinter.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const printerPort = mockPrinter.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    assert.deepEqual(await healthRes.json(), { ok: true, app: 'counter' });

    const rootRes = await fetch(`${baseUrl}/`);
    assert.equal(rootRes.status, 200);
    const rootHtml = await rootRes.text();
    assert.match(rootHtml, /Dera Shanwari — Counter Operations App/);

    const cssRes = await fetch(`${baseUrl}/css/styles.css`);
    assert.equal(cssRes.status, 200);
    assert.match(cssRes.headers.get('content-type') || '', /text\/css/);

    const spaRes = await fetch(`${baseUrl}/orders`);
    assert.equal(spaRes.status, 200);
    const spaHtml = await spaRes.text();
    assert.match(spaHtml, /id="root"/);

    for (const blocked of ['/package.json', '/.env.example', '/firestore.rules']) {
      const res = await fetch(`${baseUrl}${blocked}`);
      assert.equal(res.status, 404);
    }

    const missingAsset = await fetch(`${baseUrl}/does-not-exist.png`);
    assert.equal(missingAsset.status, 404);

    // Block public / metadata IP
    const blockedTcp = await fetch(`${baseUrl}/api/print/tcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ host: '169.254.169.254', port: 9100, payloadBase64: Buffer.from('test').toString('base64') }),
    });
    assert.equal(blockedTcp.status, 400);

    // Stream ESC/POS payload to mock LAN printer
    const escPosPayload = Buffer.from('\x1b@DERA SHANWARI KOT\n\x1dVB\x00', 'binary');
    const tcpRes = await fetch(`${baseUrl}/api/print/tcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ host: '127.0.0.1', port: printerPort, payloadBase64: escPosPayload.toString('base64') }),
    });
    assert.equal(tcpRes.status, 200);
    const tcpJson = await tcpRes.json();
    assert.equal(tcpJson.ok, true);
    await printerDone;
    assert.equal(Buffer.concat(receivedChunks).toString('binary'), escPosPayload.toString('binary'));
  } finally {
    await new Promise((resolve) => mockPrinter.close(resolve));
    await new Promise((resolve) => server.close(resolve));
  }
});
