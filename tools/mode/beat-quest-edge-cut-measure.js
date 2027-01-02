#!/usr/bin/env node
// 武器・防具・アクセを着けた1枚の絵(全部の画面が使う絵)が、どこかでまっすぐ切れていないかを数える。先に node tools/build.js
//   node tools/mode/beat-quest-edge-cut-measure.js [--sp Mocchi,Tiger,Suezo] [--what weapon,wear,layer] [--forms flag,bow,…] [--ranks N,t07,…] [--list(組を1つずつ出す)]
//     [--before <前の版を組み立てた置き場>(git worktree など)] … 前と後を同じ組で焼き、切れていた組・変わった組・絵の大きさ・焼く時間を比べる
//   weapon 全部の武器の絵(今は付けられない組も)/ wear 全部の防具とアクセ / layer 装備を曲げる途中の面の端(ここで切れると、出来た1枚の端には出ない)。切れが残っていたら赤
//   数える所は、出来た1枚の 左・上・右 の端の列(行)。下は、足の裏がもともと絵の端に着いているので、前の版と比べた時に、外へ出た画素で数える
'use strict';
const http = require('http'), path = require('path'), fs = require('fs'), { chromium } = require('playwright'), seeds = require('../boot/quiet-boot-seed');
const ROOT = path.resolve(__dirname, '..', '..'), A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; }, BEFORE = opt('--before', '');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
// ページの中で、1種族の組を全部焼いて測る
const IN = async ({ sp, what, forms, ranks }) => {
  const load = (u) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; }), ok = (r) => /^([NURL]|t\d+)$/.test(r) && (!ranks.length || ranks.includes(r)), out = [], g2 = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); };
  const wears = Object.keys(BEAT_QUEST_WEAR_GEAR).flatMap((n) => Object.keys(BEAT_QUEST_WEAR_GEAR[n]).filter(ok).map((r) => [n, r]));
  if (what === 'layer') { const base = await msxFxLoadImg(msaStandSrc(sp)); for (const [g, r] of wears) {
    const im = await msxFxLoadImg(beatQuestWearArtSrc(g, r)), L = im && beatQuestWearLayers(sp, base, { [g]: im }, { [g]: r }, { split: true, apart: true }); if (!L) continue; let cut = 0;
    for (const cv of [L.back, L.front, L.leg, L.head, ...L.limb.map((q) => q.cv)]) if (cv) { const w = cv.width, h = cv.height, c = cv.getContext('2d'); for (const q of [[0, 0, 1, h], [0, 0, w, 1], [w - 1, 0, 1, h], [0, h - 1, w, 1]]) { const d = c.getImageData(...q).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) n++; if (n > 1) cut += n; } }
    for (const [id, make] of Object.entries(beatQuestWearMakes(sp, base.naturalWidth, base.naturalHeight, { [g]: im }, { [g]: r }, beatQuestWearFine(sp)).out)) { const v = make(), w = v.cv.width, h = v.cv.height, c = v.cv.getContext('2d'); for (const [k, q] of [['上下', [0, 0, w, 1]], ['上下', [0, h - 1, w, 1]], ['左右', [0, 0, 1, h]], ['左右', [w - 1, 0, 1, h]]]) { if (k === '左右' && /\|cape\|/.test(id)) continue; /* 左右半分ずつ作ってつなぐ */ const d = c.getImageData(...q).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 60) n++; if (n > 1) cut += n; } } // 曲げた絵を描く範囲
    out.push({ n: `${g}-${r}`, cut }); } return { out, ms: 0 }; }
  const jobs = []; if (what === 'wear') for (const w of wears) jobs.push([w.join('-'), { worn: [w] }]);
  else { const dir = bqgWeaponArt(beatQuestNormalizeArm({ uid: 'w', form: 'sword', tier: 5, rarity: 'N', plus: 0, dup: 0 })).replace(/[^/]+$/, ''); for (const { id } of BEAT_QUEST_WEAPON_FORMS) if (!forms.length || forms.includes(id)) for (const r of [...(['cannon', 'knuckle', 'mirror', 'flag'].includes(id) ? ['t01', 't02', 't03', 't04'] : ['N', 'U', 'R', 'L']), ...Array.from({ length: 12 }, (_, i) => `t${String(i + 5).padStart(2, '0')}`)].filter(ok)) jobs.push([`${id}-${r}`, { wield: { hold: 'wa:w', by: { 'wa:w': [id, `${dir}${id}-${r}.webp`] } } }]); }
  let ms = 0; for (const [n, v] of jobs) {
    const arm = BEAT_QUEST_WIELD.look({ sp, colors: [], tryOn: ['weapon', ...BEAT_QUEST_WEAR_PARTS.map(([p]) => p)], ...v }), t0 = performance.now(), u = arm ? await beatQuestBakeArt('body', sp, [], 384, false, arm) : null; if (!u) { out.push({ n, none: true }); continue; } ms += performance.now() - t0;
    const im = await load(u), W = im.naturalWidth, R = beatQuestBodyReach.get(u), side = Math.round(W / R.z), at = (R.at || [0, 0]).map((q) => q * side), p = Math.round(side * 0.3), g = g2(W, W); g.drawImage(im, 0, 0); const D = g.getImageData(0, 0, W, W).data, on = (x, y) => D[(y * W + x) * 4 + 3] > 24; let cut = 0, all = 0, inn = 0, foot = 0;
    for (let i = 0; i < W; i++) { cut += on(0, i) + on(i, 0) + on(W - 1, i); foot += on(i, W - 1); } for (let i = 3; i < D.length; i += 4) if (D[i] > 24) all++;
    const c = g2(side + p * 2, side + p * 2); c.drawImage(im, p - ((W - side) / 2 - at[0]), p * 2 - (W - side - at[1])); const E = c.getImageData(0, 0, side + p * 2, side + p * 2).data; for (let i = 3; i < E.length; i += 4) if (E[i] > 24) inn++; // 前の版と同じ枠の中の色の数
    out.push({ n, W, cut, foot, inn, out: all - inn });
  }
  return { out, ms };
};
(async () => {
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), root = u.startsWith('/before/') ? path.resolve(BEFORE) : ROOT, f = path.join(root, u.replace(/^\/before/, '')); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); return fs.createReadStream(f).pipe(r); }); await new Promise((ok) => srv.listen(0, ok));
  const br = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined });
  const one = async (pre, a) => {
    const page = await (await br.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage(); await page.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    for (const s of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await page.addInitScript(seeds[s]());
    await page.goto(`http://localhost:${srv.address().port}${pre}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 }); await page.waitForFunction(() => { try { return typeof BEAT_QUEST_WIELD === 'object' && typeof beatQuestBakeArt === 'function' && typeof BEAT_QUEST_WEAR_IN.begin === 'function'; } catch (e) { return false; } }, null, { timeout: 60000 }); await page.waitForTimeout(1500);
    const r = await page.evaluate(IN, a); await page.context().close(); return r; };
  const list = (k, d) => opt(k, d).split(',').filter(Boolean), q = list('--what', 'weapon,wear,layer').flatMap((what) => list('--sp', 'Mocchi,Tiger,Suezo').map((sp) => ({ sp, what, forms: list('--forms', ''), ranks: list('--ranks', '') }))); let left = 0;
  await Promise.all([0, 1].map(async () => { for (let a = q.shift(); a; a = q.shift()) {
    const [now, was] = await Promise.all([one('', a), BEFORE ? one('/before', a) : null]), rows = now.out.filter((r) => !r.none), bad = rows.filter((r) => r.cut > 1); left += bad.length; let text = `${bad.length ? 'NG' : 'OK'}: ${a.sp} ${a.what} ${rows.length}組・端で切れている組 ${bad.length}${bad.length ? ` … ${bad.map((r) => r.n).join(' ')}` : ''}`;
    if (was) { const B = new Map(was.out.map((r) => [r.n, r])), cut = rows.filter((r) => { const b = B.get(r.n); return b && !b.none && (b.cut > 1 || (r.foot !== undefined && r.out > 2)); }), big = rows.filter((r) => r.W && r.W !== (B.get(r.n) || {}).W), same = rows.filter((r) => { const b = B.get(r.n); return b && r.out <= 2 && Math.abs(r.inn - b.inn) < 12; });
      text += `\n    前は切れていた組 ${cut.length}${a.what === 'layer' ? '' : `・前と同じ絵 ${same.length}・絵の大きさが変わった組 ${big.length}・焼く時間 前${Math.round(was.ms)}ms → 後${Math.round(now.ms)}ms`}${A.includes('--list') ? `\n    ${cut.map((r) => r.n).join(' ')}` : ''}`; }
    console.log(text); } }));
  await br.close(); srv.close(); process.exitCode = left ? 1 : 0;
})();
