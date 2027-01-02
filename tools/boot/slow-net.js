// 細い回線のまねで、手元のファイルを HTTP/2 で配る(本番の GitHub Pages も HTTP/2)。測る道具と検査が使う。
//   const net = await serveSlow({ root }); net.slow({ mbps: 10, rtt: 150 }); net.rule((パス, 何回目) => 'fail' | 'hang' | null); net.close();
//   stall: true … 4秒流れるたびに、2〜10秒ぜんぶ止まる(電波が途切れる形) / net.swap(パス, 中身) … そのファイルだけ中身を差し替える(更新の直後のまね)
//   帯域は全部の返事で1本を分け合う(並べて取れば、そのぶん画面の絵が遅れる)。証明書はその場で作る。ブラウザは --ignore-certificate-errors-spki-list=${net.spki} で開く(--ignore-certificate-errors だと、ブラウザの控えが使われず、本番より多く取りに来る)
'use strict';
const http2 = require('http2'), fs = require('fs'), path = require('path'), os = require('os'), zlib = require('zlib'), { execFileSync } = require('child_process');
const TYPE = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4' };
const CHUNK = 8192;
async function serveSlow({ root, port = 0 } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'slow-net-')), key = path.join(dir, 'k.pem'), cert = path.join(dir, 'c.pem');
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', key, '-out', cert, '-days', '2', '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost'], { stdio: 'ignore' });
  const spki = require('crypto').createHash('sha256').update(new (require('crypto').X509Certificate)(fs.readFileSync(cert)).publicKey.export({ type: 'spki', format: 'der' })).digest('base64');
  const S = { rate: 0, rtt: 0, rule: null, stall: false, runFrom: 0, holes: 0, over: new Map(), bytes: 0, seen: new Map(), log: [] };
  // 順番に8KBずつ配る(並んだ返事で帯域を分け合う)
  const queue = []; let free = 0, timer = null;
  const pump = () => {
    timer = null; const now = Date.now();
    if (S.stall) { if (!S.runFrom || now - S.runFrom > 20000) S.runFrom = now; if (now - S.runFrom > 4000) { const ms = [2000, 10000, 5000][S.holes++ % 3]; S.runFrom = now + ms; free = now + ms; } }
    if (free < now - 50) free = now - 50;
    while (queue.length && free <= now) { const q = queue.shift(); if (q.dead()) continue; const part = q.body.subarray(q.at, q.at + (S.rate ? CHUNK : q.body.length)); q.at += part.length; S.bytes += part.length; if (S.rate) free += part.length / S.rate * 1000; q.write(part); if (q.at < q.body.length) queue.push(q); else q.end(); }
    if (queue.length) timer = setTimeout(pump, Math.max(1, free - Date.now()));
  };
  const gz = new Map();
  const server = http2.createSecureServer({ key: fs.readFileSync(key), cert: fs.readFileSync(cert), allowHTTP1: true }, (req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''), f = path.join(root, rel), nth = (S.seen.get(rel) || 0) + 1; S.seen.set(rel, nth); S.log.push([Date.now(), rel, req.headers['x-mh-prefetch'] ? 1 : 0]);
    const what = S.rule && S.rule(rel, nth, req);
    if (what === 'hang') return;
    if (what === 'fail') { if (req.stream && req.stream.close) req.stream.close(http2.constants.NGHTTP2_INTERNAL_ERROR); else req.socket.destroy(); return; }
    setTimeout(() => {
      if (res.stream ? res.stream.destroyed : res.destroyed) return;
      if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
      const ext = path.extname(f).toLowerCase(), head = { 'Content-Type': TYPE[ext] || 'application/octet-stream', 'Cache-Control': 'max-age=600' };
      let body; if (S.over.has(rel)) { body = S.over.get(rel); res.writeHead(200, { ...head, 'Content-Length': body.length }); queue.push({ body, at: 0, dead: () => (res.stream ? res.stream.destroyed : res.destroyed), write: (b) => { try { res.write(b); } catch (e) { /* 切れた */ } }, end: () => { try { res.end(); } catch (e) { /* 切れた */ } } }); if (!timer) pump(); return; }
      if (/\.(js|css|html|json|svg)$/.test(ext) && /gzip/.test(req.headers['accept-encoding'] || '')) { const k = `${f}:${fs.statSync(f).mtimeMs}`; if (!gz.has(k)) gz.set(k, zlib.gzipSync(fs.readFileSync(f), { level: 5 })); body = gz.get(k); head['Content-Encoding'] = 'gzip'; } else body = fs.readFileSync(f);
      head['Content-Length'] = body.length; res.writeHead(200, head); if (!body.length) { res.end(); return; }
      queue.push({ body, at: 0, dead: () => (res.stream ? res.stream.destroyed : res.destroyed), write: (b) => { try { res.write(b); } catch (e) { /* 切れた */ } }, end: () => { try { res.end(); } catch (e) { /* 切れた */ } } }); if (!timer) pump();
    }, S.rtt);
  });
  server.on('sessionError', () => {}); server.on('error', (e) => { throw e; });
  await new Promise((ok) => server.listen(port, ok));
  return { spki, base: `https://localhost:${server.address().port}/`, get bytes() { return S.bytes; }, log: S.log, seen: S.seen,
    slow: ({ mbps = 0, rtt = 0, stall = false } = {}) => { S.rate = mbps * 125000; S.rtt = rtt; S.stall = stall; S.runFrom = 0; }, swap: (rel, body) => { S.over.set(rel, Buffer.from(body)); }, rule: (fn) => { S.rule = fn; },
    close: () => { clearTimeout(timer); server.close(); fs.rmSync(dir, { recursive: true, force: true }); } };
}
module.exports = { serveSlow };
