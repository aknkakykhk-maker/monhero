// 本番の頁を見る時だけ、囲いの「外」で立てておく中継: node prod-outside.js <ソケットの場所>
// 本番の頁のファイルを GET で取って渡すだけ。Supabase など、ほかの所へは一切行かない。囲いの中からは site.js が、このソケット越しに読む
const http = require('http'), fs = require('fs'), { execFile } = require('child_process'), PROD = 'https://aknkakykhk-maker.github.io/monhero', cache = new Map(), sock = process.argv[2];
if (!sock) { console.log('ソケットの場所を渡してください'); process.exit(1); }
const get = (u) => { if (!cache.has(u)) cache.set(u, new Promise((ok) => execFile('curl', ['-s', '--compressed', '--max-time', '80', '-w', '%{http_code}', '-o', '-', PROD + u], { encoding: 'buffer', maxBuffer: 1 << 28 }, (e, out) => { const n = out.length - 3; ok({ code: +String(out.subarray(n)) || 502, body: out.subarray(0, n) }); }))); return cache.get(u); };
fs.rmSync(sock, { force: true });
http.createServer(async (q, r) => { if (q.method !== 'GET' || !q.url.startsWith('/') || q.url.startsWith('//')) { r.writeHead(405); return r.end(); } const v = await get(q.url); r.writeHead(v.code); r.end(v.body); }).listen(sock, () => console.log('待っています', sock));
