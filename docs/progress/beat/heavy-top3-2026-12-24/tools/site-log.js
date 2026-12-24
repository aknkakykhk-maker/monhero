// 囲いの「中」で立てる、ゲームの口。
//   const { serve } = require('./site');
//   const s = await serve({ dir: '/…/作業場所' });          手元の組み立てを見る
//   const s = await serve({ sock: '/…/prod.sock' });         いまの本番を見る(先に、外で prod-outside.js を立てておく)
//   shiftHours: -3  … 時計をずらす(夜中は助手が寝ていて「練習中」などが出ない)
//   insets: { top:47, bottom:34, left:0, right:0 } … 切り欠きの余白。ファイルの中の env(safe-area-inset-*) を数字に置きかえるので、左右や横向きも本物と同じ計算になる
//   s.base を openGame へ渡し、終わったら s.close()
// Service Worker のファイルは返さない(入ったページの通信は、差し替えの道具を通らないため)
const http = require('http'), fs = require('fs'), path = require('path');
const T = { js: 'text/javascript', css: 'text/css', html: 'text/html; charset=utf-8', json: 'application/json', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', PNG: 'image/png', svg: 'image/svg+xml', woff2: 'font/woff2', m4a: 'audio/mp4', mp3: 'audio/mpeg' };
exports.serve = async ({ dir, sock, shiftHours = 0, insets = null, head = '' } = {}) => {
  const memo = new Map(), clock = shiftHours ? `<script>(()=>{const D=Date,o=${shiftHours}*36e5;window.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+o);}static now(){return D.now()+o;}};})();</script>` : '';
  const read = (u) => dir ? Promise.resolve().then(() => { const f = path.join(dir, decodeURIComponent(u.split('?')[0])); return f.startsWith(path.resolve(dir)) && fs.existsSync(f) && fs.statSync(f).isFile() ? { code: 200, body: fs.readFileSync(f) } : { code: 404, body: Buffer.alloc(0) }; })
    : new Promise((ok) => http.get({ socketPath: sock, path: u }, (r) => { const c = []; r.on('data', (x) => c.push(x)); r.on('end', () => ok({ code: r.statusCode, body: Buffer.concat(c) })); }).on('error', (e) => { console.log('外の中継に届かない(prod-outside.js を立てましたか)', e.message); ok({ code: 502, body: Buffer.alloc(0) }); }));
  const server = http.createServer(async (q, a) => {
    const p = q.url.split('?')[0], x = p.split('.').pop();
    if (/\/sw\.js$/.test(p)) { a.writeHead(404); return a.end(); }
    if (process.env.BLOCK && new RegExp(process.env.BLOCK).test(p)) { a.writeHead(404); return a.end(); }
    let v = memo.get(p); if (!v) { v = await read(q.url); if (/^(html|js|css)$/.test(x) && v.code === 200) { let t = v.body.toString('utf8'); if (insets) t = t.replace(/env\(\s*safe-area-inset-(top|bottom|left|right)\s*(,\s*[^()]*)?\)/g, (m, k) => (insets[k] || 0) + 'px'); if (/(game-system\.compiled|30-rhythm-play)\.js$/.test(p)) t = t.replace(/rhythmSongMs:\s*\(\)\s*=>\s*\{/, (m) => '__mhPerfRun: () => runRef.current, ' + m); if (/index\.html$/.test(p)) t = t.replace(/<head[^>]*>/i, (m) => m + clock + head); v = { code: 200, body: Buffer.from(t) }; memo.set(p, v); } }
    (global.__reqs = global.__reqs || []).push([p, v.body.length, v.code]);
    a.writeHead(v.code, { 'Content-Type': T[x] || 'application/octet-stream', 'Cache-Control': 'max-age=600' }); a.end(v.body);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { base: `http://localhost:${server.address().port}`, close: () => server.close() };
};
