#!/usr/bin/env node
// 縦に送る画面が横へ動かないかを、本物のブラウザで測る(r1223-154: 桁の多い人のプロフィールが左右にずれた)。
//   node tools/ui/refresh-sideways-check.js                          プロフィールの4枚 × 幅 320・375・390・430
//   node tools/ui/refresh-sideways-check.js --all                    モンヒロ全体の縦の場面(visual-scenes.js)も測る
//   node tools/ui/refresh-sideways-check.js --only mb,temple --sizes 390 --out <フォルダ>   場面・幅を絞る / 止め絵を残す
// 見る物: ① 縦に送る入れ物の中身が枠より広い(横へも送れてしまう) ② プロフィールの数字の札で、字が自分の枠から出る
// 大きい数(ダイヤ 99,999,999・1,234時間55分・Lv 2,000台・持ち物 190万個)を入れて開く。ボットのまっさらなブラウザだけ・本番へは送らない
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const { SCENES } = require('../browser/visual-scenes');
const SITE = process.env.SIDEWAYS_SITE || ROOT; // SIDEWAYS_SITE=<フォルダ> … そこの配信物で測る(直す前の写しと比べる)
const { openSession } = require('../playbot/lib/session');
const { prepareVeteran } = require('../playbot/lib/seeds');
let playwright;
try { playwright = require('playwright'); } catch (e) { try { playwright = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); } catch (e2) { console.log('SKIP: playwright が無い'); process.exit(0); } }
const argv = process.argv.slice(2), opt = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : ''; };
const PROFILE = ['profile', 'profile-records', 'profile-assistant', 'profile-looks'];
const only = opt('--only').split(',').filter(Boolean);
const scenes = SCENES.filter((sc) => (only.length ? only.includes(sc.id) : argv.includes('--all') ? !sc.group : PROFILE.includes(sc.id)));
const [SHARD, SHARDS] = (opt('--shard') || '1/1').split('/').map(Number); // --shard 2/4 … 場面を分けて同時に回す
const widths = (opt('--sizes') || '320,375,390,430').split(',').map(Number);
const OUT = opt('--out'), PORT = Number(process.env.SIDEWAYS_PORT) || 8996;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

const bigSeed = () => {
  if (localStorage.getItem('__sideways_seeded')) return;
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const items = (() => { try { return JSON.parse(localStorage.getItem('mh_owned_items') || '{}') || {}; } catch (e) { return {}; } })();
  // ブリーダーLv 2,023 の途中(次まで 170,002 XP)になる経験値
  put('mh_gold', 99999999); put('mh_breeder_points', 99999999); put('mh_breeder_xp', 143200000);
  put('mh_owned_items', { ...items, rainbow_psyche: 1922829 });
  put('mh_playtime_v1', { totalMs: (1234 * 60 + 55) * 60000, since: '2026-08-01', days: 140, today: { day: null, ms: 0 }, longest: { day: '2026-12-01', ms: 5e7 } });
  put('mh_masu_mons', [['Mocchi', 'モッチー'], ['KenshiMocchi', '剣士モッチー'], ['Mitarashi', 'みたらし'], ['Tiger', 'ライガー'], ['Oboro', 'オボロゲソウ']].map(([baseId, name], i) => ({ id: `shot-${i}`, baseId, name, bondXp: 900000 - i * 1000, createdAt: 1766000000000 - i * 1000 })));
  put('mh_favorite_masu_v1', 'shot-1');
  localStorage.setItem('__sideways_seeded', '1');
};
const measure = () => {
  const name = (e) => `${e.tagName.toLowerCase()}${[...e.attributes].filter((a) => a.name.startsWith('data-')).slice(0, 2).map((a) => `[${a.name}${a.value ? `=${a.value.slice(0, 20)}` : ''}]`).join('')}.${String(e.getAttribute('class') || '').split(/\s+/).slice(0, 2).join('.')}「${(e.textContent || '').trim().slice(0, 16)}」`;
  const sway = [], spill = [];
  for (const e of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(e), r = e.getBoundingClientRect();
    if (!r.width || !r.height || !/(auto|scroll)/.test(cs.overflowY) || (!/(auto|scroll)/.test(cs.overflowX) && !e.classList.contains('mh-scroll'))) continue;
    // 横を止めてある一覧は動かないので、飾りの数px は数えない。それより大きいはみ出しは、字や札が切れて読めないので直す
    if (cs.overflowX === 'hidden' && e.scrollWidth - e.clientWidth <= 4) continue;
    // 横に送る帯(縦には送れない)は、わざと横へ動く物
    if (e.scrollWidth <= e.clientWidth || (e.scrollHeight <= e.clientHeight + 1 && e.clientHeight < innerHeight * 0.4)) continue;
    const edge = r.left + e.clientLeft + e.clientWidth;
    const who = [...e.querySelectorAll('*')].filter((c) => c.getBoundingClientRect().right > edge + 0.5 && c.getBoundingClientRect().width)
      .map((c) => ({ c, over: c.getBoundingClientRect().right - edge })).sort((a, b) => b.over - a.over).slice(0, 4).map(({ c, over }) => `${name(c)} +${over.toFixed(1)}px`);
    sway.push(`${name(e)} が ${e.scrollWidth - e.clientWidth}px 広い ← ${who.join(' / ') || '擬似要素か影'}`);
  }
  for (const b of document.querySelectorAll('.rfb-purse b,.rfb-medals b,.rfb-round>small,.rfb-round>b,.rfb-me-name .lv,.rfb-me-name .rfb-gauge')) {
    const box = b.closest('.rfb-purse>span,.rfb-medals>div,.rfb-round,.rfb-me-name'); if (!box) continue;
    if (!b.textContent) continue; const g = document.createRange(); g.selectNodeContents(b); const t = g.getBoundingClientRect(), r = box.getBoundingClientRect();
    if (t.right > r.right + 0.5 || t.left < r.left - 0.5) spill.push(`「${b.textContent}」が枠から ${Math.max(t.right - r.right, r.left - t.left).toFixed(1)}px 出る`);
  }
  return { sway, spill };
};

(async () => {
  const server = http.createServer((req, res) => {
    const f = path.join(SITE, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => server.listen(PORT, r));
  const bot = path.join(ROOT, 'tools', 'out', 'sideways-bot', String(PORT));
  try {
    await Promise.all(widths.map(async (w) => {
      const dir = path.join(bot, String(w)); fs.mkdirSync(dir, { recursive: true });
      const report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
      let seed = 12345; const rand = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 2 ** 32; };
      const s = await openSession({ playwright, pageUrl: `http://localhost:${PORT}/monster-hero/index.html`, port: PORT, out: dir, rand, persona: `sideways-${w}`, report, viewport: { width: w, height: w === 320 ? 568 : 844 } });
      try {
        await prepareVeteran(s); await s.page.addInitScript(bigSeed); await s.boot();
        for (const sc of scenes.filter((_, i) => i % SHARDS === SHARD - 1)) {
          let ok = false; try { await s.backHome(); await s.dismissOverlays(10); ok = await sc.go(s); } catch (e) { ok = false; }
          if (!ok) { check(`幅${w} ${sc.name}`, false, '開けなかった'); continue; }
          await s.wait(700);
          const m = await s.page.evaluate(measure);
          check(`幅${w} ${sc.name}: 横へ動かない`, !m.sway.length, m.sway.join(' ‖ '));
          if (/^profile$/.test(sc.id)) check(`幅${w} ${sc.name}: 数字が枠に収まる`, !m.spill.length, m.spill.join(' / '));
          if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await s.page.screenshot({ path: path.join(OUT, `${sc.id}-${w}.png`) }); }
        }
      } finally { await s.close(); }
    }));
  } finally { server.close(); fs.rmSync(bot, { recursive: true, force: true }); }
  console.log(failed ? `\n${failed}件 直すところがあります` : '\nすべて通りました');
  process.exit(failed ? 1 : 0);
})();
