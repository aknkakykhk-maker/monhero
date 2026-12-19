// フロリエルが戦いの札・一覧で小さく見えないかを、本物の画面で撮る(2026-12-19 社長「フロリエルなんか小さくない？」)。
//
//   node image/shoot-floriel-cards.js <出力フォルダ> [--only 場面,場面] [--sizes tate,yoko,narrow]
//
// 公開の印 FLORIEL_OPEN は配るときだけ真にする(data/ally-monsters.js の1行目を、配る中身の上で書き換える。ファイルは触らない)。
// 大きさ: tate = 縦 390×844 / yoko = 横 844×390(実機の Android の横長) / narrow = 幅 320(320×568)
const path = require('path');
const fs = require('fs');
const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const { openSession } = require('../playbot/lib/session');
const { prepareVeteran } = require('../playbot/lib/seeds');
const { startTactics, SCENES: VISUAL_SCENES } = require('../browser/visual-scenes');

const argv = process.argv.slice(2);
const OUT = argv[0] && !argv[0].startsWith('--') ? path.resolve(argv[0]) : '';
if (!OUT) { console.log('使い方: node image/shoot-floriel-cards.js <出力フォルダ> [--only 場面,場面] [--sizes tate,yoko,narrow]'); process.exit(1); }
const opt = (name) => { const i = argv.indexOf(name); return i >= 0 ? String(argv[i + 1] || '').split(',').filter(Boolean) : []; };
const ONLY = opt('--only');
const SIZE_TAGS = opt('--sizes');
let playwright;
try { playwright = require('playwright'); } catch (e) { playwright = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); }

const PORT = Number(process.env.FLORIEL_SHOT_PORT) || 8995;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.PNG': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const u = decodeURIComponent(String(req.url || '/').split('?')[0]);
    const f = path.join(ROOT, u);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    let body = fs.readFileSync(f);
    if (/[\\/]data[\\/]ally-monsters\.js$/.test(f)) body = Buffer.from(String(body).replace(/^var FLORIEL_OPEN = false;/, 'var FLORIEL_OPEN = true;'));
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
    res.end(body);
  });
  server.listen(PORT, () => resolve(server));
});

const SIZES = [
  { tag: 'tate', w: 390, h: 844 },
  { tag: 'yoko', w: 844, h: 390 },
  { tag: 'narrow', w: 320, h: 568 },
].filter((z) => !SIZE_TAGS.length || SIZE_TAGS.includes(z.tag));
const visual = (id) => (VISUAL_SCENES.find((x) => x.id === id) || {}).go;
const SCENES = [
  // タクティクスプロの対戦(味方の札)。フロリエルを先に枠へ入れる
  { id: 'tactics', name: 'タクティクスプロの対戦(味方の札)', go: (s) => startTactics(s, { prefer: process.env.SHOT_PREFER ? process.env.SHOT_PREFER.split(',') : ['フロリエル', 'アーク', 'イブリース'] }) },
  { id: 'dex', name: 'モンスター図鑑(フロリエル)', go: async (s) => { const g = visual('mb-dex'); if (!g || !(await g(s))) return false; return s.tapLabel(/^フロリエル/, 1500).catch(() => false); } },
  { id: 'party', name: 'モンスター編成', go: (s) => (visual('mb-party') ? visual('mb-party')(s) : false) },
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  process.env.PLAYBOT_HERO_IDS = process.env.PLAYBOT_HERO_IDS || 'Floriel';
  const server = await serve();
  try {
    for (const size of SIZES) {
      const report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
      let seed = 4243;
      const rand = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 2 ** 32; };
      const botOut = path.join(ROOT, 'tools', 'out', 'floriel-cards', size.tag);
      fs.mkdirSync(botOut, { recursive: true });
      const s = await openSession({ playwright, pageUrl: `http://localhost:${PORT}/monster-hero/index.html`, port: PORT, out: botOut, rand, persona: `floriel-cards-${size.tag}`, report, viewport: { width: size.w, height: size.h } });
      try {
        await prepareVeteran(s);
        await s.boot();
        for (const sc of SCENES.filter((x) => !ONLY.length || ONLY.includes(x.id))) {
          let ok = false;
          try { await s.backHome(); await s.dismissOverlays(10); ok = await sc.go(s); await s.wait(1800); } catch (e) { ok = false; }
          await s.page.screenshot({ path: path.join(OUT, `${sc.id}-${size.tag}.png`) }).catch(() => {});
          const log = await s.page.evaluate(() => window.__mhShotPickLog || null).catch(() => null);
          if (log && process.env.SHOT_DEBUG) console.log('  編成の候補:', log.join(' / '));
          if (process.env.SHOT_DEBUG) {
            const imgs = await s.page.evaluate(() => [...document.querySelectorAll('img')].filter((im) => /monsters\/|monster-battle\//.test(im.getAttribute('src') || '') || /^blob:/.test(im.getAttribute('src') || '')).slice(0, 12).map((im) => {
              const r = im.getBoundingClientRect(); const cs = getComputedStyle(im);
              return `${im.alt}|${(im.getAttribute('src') || '').slice(0, 60)}|${Math.round(r.width)}x${Math.round(r.height)}|fit=${cs.objectFit}|tf=${cs.transform}|cls=${im.className}|par=${im.parentElement && im.parentElement.className}`;
            })).catch(() => []);
            imgs.forEach((x) => console.log('  絵:', x));
          }
          console.log(`${ok ? 'OK ' : 'NG '} ${sc.id}-${size.tag} ${sc.name}`);
        }
      } finally { await s.close(); }
    }
  } finally { server.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
