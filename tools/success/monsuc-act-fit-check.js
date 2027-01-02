#!/usr/bin/env node
// モンサクのトレーニングの演出(MsxTrainAct)と結果の場面で、モンスター・仲間・題字が枠で切れない・帯や字に隠れないことを、育てられる全種族で確かめる。
//   node tools/success/monsuc-act-fit-check.js            … 確かめるだけ
//   node tools/success/monsuc-act-fit-check.js --part w390-a … その分だけ(CI)
//   SHOT_DIR=<フォルダ> node tools/success/monsuc-act-fit-check.js … 種族を並べた止め絵も撮る
// 2026-12-22 社長「友情タッグのとこでモンスターが切れてるとこがあった」。全種族を1画面に並べて描き、CSS の動きの時刻を手で進めて、絵の透明でない所だけを測る
//   ① 育てる子の絵が場面の上・左右から出ない ② 友情タッグの帯が出ている間、頭が帯に隠れない ③ 帯の顔と題字が場面からはみ出さない
//   ④ タッグの仲間が下の名前の帯に隠れない ⑤ 決めの字がはみ出さない ⑥ 結果: 跳んでも枠の中・判子とリボンと札が重ならない
'use strict';
const fs = require('fs'); const path = require('path'); const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..'); const SHOT_DIR = process.env.SHOT_DIR || '';
let chromium; try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
const { quietBootSeed, updateNoticeSeed } = require('../boot/quiet-boot-seed');
const parts = require('../ci/parts').pick(['w390-a', 'w390-b', 'w390-c', 'w390-d', 'w320-a', 'w320-b', 'w320-c', 'w320-d']); // CI では台に分ける(1本で9分かかっていた。2つずつでも、混んだ台で10分の上限を超えたので4つずつ)。手で打つと全部
let failed = 0; const check = (n, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${n}${d ? ` — ${d}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const SIZES = [['390×844', 366, 452], ['320×568', 304, 214]]; // 場面(.v-scene)の大きさ。実際の画面で測った値

const inPage = async ({ w, h, mode }) => {
  /* global msxLoad, msxSuc, MSX_CSS, MsxTrainAct, MsxTrainResFx, MsxMonArt, MsxBondChips, msxMonImg, msxTfxKind */
  await msxLoad(); const SUC = msxSuc.SUC; const E = React.createElement; const all = SUC.speciesList;
  window.__box = window.__box || {};
  for (const sp of all) if (!window.__box[sp]) { // 絵の透明でない範囲(割合)
    const im = new Image(); im.src = msxMonImg(sp); await im.decode().catch(() => {}); const n = 96; const r = Math.min(n / im.naturalWidth, n / im.naturalHeight); const iw = im.naturalWidth * r, ih = im.naturalHeight * r;
    const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, (n - iw) / 2, (n - ih) / 2, iw, ih); const d = g.getImageData(0, 0, n, n).data; let x0 = n, x1 = 0, y0 = n, y1 = 0;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d[(y * n + x) * 4 + 3] > 60) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
    window.__box[sp] = { l: x0 / n, r: x1 / n, t: y0 / n, b: y1 / n };
  }
  const el = document.getElementById('fit') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'fit' }));
  el.style.cssText = 'position:absolute;left:0;top:0;width:3000px;z-index:99999;background:#0b0920;min-height:2600px'; document.documentElement.style.overflow = 'visible';
  const [, stat, kind] = mode; const tagged = kind !== 'none';
  const cells = all.map((sp) => {
    const team = ['Tiger', 'Undine', 'Golem', 'Pixie', 'Suezo', 'Kyubi'].filter((x) => all.includes(x)).map((species) => ({ kind: 'base', species }));
    const s = SUC.newRun({ id: `fit${sp}`, species: sp, aid: 'mua', team, aidBondLv: 4 }); const run = { v: 1, id: s.id, s, nick: 'もちまる', colors: [], from: { base: sp }, items: [], log: [] };
    const card = kind === 'tag4' ? { members: [0, 1, 2, 3], tags: [0, 1, 2, 'aid'], aid: true, tag: 1.2 } : kind === 'tag2' ? { members: [0, 1, 2, 5], tags: [1, 5], aid: false, tag: 0.6 } : { members: [], tags: [], aid: false };
    const o = { kind: 'train', result: mode[0] === 'res' ? mode[3] : 'great', trainLv: 1, card: { kind: 'train', stat, ...card } };
    return [sp, run, o, s];
  });
  if (window.__root) window.__root.unmount(); window.__root = ReactDOM.createRoot(el);
  const { flushSync } = ReactDOM;
  const RES = { great: ['大成功', 'great'], ok: ['成功', 'ok'], fail: ['失敗', 'ng'] };
  flushSync(() => window.__root.render(E('div', { className: 'msx v3', style: { display: 'flex', flexWrap: 'wrap', gap: 8, height: 'auto', width: 3000, overflow: 'visible', position: 'static' } }, E('style', null, MSX_CSS), cells.map(([sp, run, o, s]) => E('div', { key: `${sp}${mode.join()}`, className: `v-scene${mode[0] === 'res' ? ' msx-trres' : ''}`, 'data-sp': sp, style: { width: w, height: h, flex: 'none', overflow: 'hidden', position: 'relative' } },
    E('img', { className: 'bg', src: 'images/story-bg/forest_evening.jpg', alt: '' }),
    mode[0] === 'act' ? E(MsxTrainAct, { run, o, onDone() {} }) : E(React.Fragment, null,
      E(MsxTrainResFx, { run, o, layer: 'back' }), E(MsxMonArt, { run, className: 'mon', live: true, react: { kind: o.result === 'great' ? 'peak' : o.result, id: 1 }, style: { left: '32%', bottom: '7%', height: '44%', transform: o.result === 'fail' ? 'translateX(-50%) rotate(-12deg)' : 'translateX(-50%) rotate(6deg)' } }),
      E('div', { className: `v-stamp ${RES[o.result][1]}${/great|both/.test(msxTfxKind(o)) ? ' tfx-gold' : ''}` }, RES[o.result][0]), E(MsxTrainResFx, { run, o, layer: 'top' }), E(MsxBondChips, { s, card: o.card, add: 8 })))))));
  const bad = {}; const put = (sp, why, v) => { const k = `${why}`; if (!bad[k] || bad[k].v < v) bad[k] = { sp, v: Math.round(v), n: (bad[k] ? bad[k].n : 0) }; bad[k].n++; };
  const art = (box, sp) => { const e = box && (box.querySelector('.msxfx-act') /* 影の箱(.msxfx-tint)と同じ大きさの、外側の箱。影の箱は待機の揺れの中へ入ったので、前と同じ所を測る(2027-01-02) */ || box.querySelector('img,canvas') || box); if (!e) return null; const r = e.getBoundingClientRect(); const b = window.__box[sp]; return { l: r.left + r.width * b.l, r: r.left + r.width * b.r, t: r.top + r.height * b.t, b: r.top + r.height * b.b }; };
  const hit = (a, b) => Math.min(Math.min(a.right, b.right) - Math.max(a.left, b.left), Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const op = (e) => { let o = 1; for (let x = e; x && !x.matches('.v-scene'); x = x.parentElement) o *= Number(getComputedStyle(x).opacity); return o; };
  await new Promise((r) => setTimeout(r, 60));
  const steps = mode[0] === 'act' ? Array.from({ length: 24 }, (_, i) => 60 + i * 100) : Array.from({ length: 24 }, (_, i) => i * 80); const t0 = performance.now();
  for (const t of steps) {
    if (mode[0] === 'act') document.getAnimations().forEach((a) => { try { if (a.playState !== 'paused') a.pause(); a.currentTime = t; } catch (_) { /* 終わった動き */ } }); else await new Promise((r) => setTimeout(r, Math.max(0, t0 + t - performance.now())));
    document.querySelectorAll('#fit .v-scene').forEach((sc) => {
      const S = sc.getBoundingClientRect(); const sp = sc.dataset.sp; const m = art(sc.querySelector(mode[0] === 'act' ? '.me:not(.gh) .mon' : '.mon'), sp); if (!m) return put(sp, '絵が無い', 1);
      if (S.top - m.t > 2) put(sp, '上で切れる', S.top - m.t); if (S.left - m.l > S.width * 0.03) put(sp, '左で切れる', S.left - m.l); if (m.r - S.right > S.width * 0.03) put(sp, '右で切れる', m.r - S.right);
      if (mode[0] === 'act') {
        const cut = sc.querySelector('.tagcut'); const ban = sc.querySelector('.ban').getBoundingClientRect();
        if (cut && t >= 300 && op(cut) >= 0.98) { // 入り終わってから、消え始めるまで const c = cut.getBoundingClientRect(); if (c.bottom - m.t > S.height * 0.04) put(sp, '帯に頭が隠れる', c.bottom - m.t);
          cut.querySelectorAll('.fc,b').forEach((e) => { const r = e.getBoundingClientRect(); if (S.left - r.left > 1 || r.right - S.right > 1 || S.top - r.top > 1) put(sp, `帯の${e.className || '題字'}がはみ出す`, Math.max(S.left - r.left, r.right - S.right, S.top - r.top)); }); }
        if (t >= 500) sc.querySelectorAll('.cm').forEach((e) => { const r = e.getBoundingClientRect(); if (r.bottom - ban.top > 4) put(sp, '仲間が名前の帯に隠れる', r.bottom - ban.top); });
        sc.querySelectorAll('.tfx .word,.tfx .slam').forEach((e) => { if (op(e) < 0.3) return; const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(); if (S.left - r.left > 6 || r.right - S.right > 6 || S.top - r.top > 6) put(sp, `決めの字「${e.textContent}」がはみ出す`, Math.max(S.left - r.left, r.right - S.right, S.top - r.top)); });
        const g = document.createRange(); g.selectNodeContents(sc.querySelector('.ban')); const r = g.getBoundingClientRect(); if (r.right - S.right > 2 || r.bottom - S.bottom > 2) put(sp, '名前の帯の字がはみ出す', Math.max(r.right - S.right, r.bottom - S.bottom));
      } else {
        const rc = (q) => { const e = sc.querySelector(q); if (!e || op(e) < 0.3) return null; const g = document.createRange(); g.selectNodeContents(e); return q === '.v-tfx-rib' || q === '.v-tfx-badge' ? e.getBoundingClientRect() : g.getBoundingClientRect(); };
        const st = rc('.v-stamp'), rib = rc('.v-tfx-rib'), fl = rc('.v-tfx-flash'), bd = rc('.v-tfx-badge'), ch = rc('.v-bchips'); const tol = S.height * 0.045;
        [['判子とリボン', st, rib], ['判子と名乗り', st, fl], ['名乗りとリボン', fl, rib], ['判子と札', st, bd], ['リボンと親密度', rib, ch]].forEach(([n, a, b]) => { if (t > 400 && a && b && hit(a, b) > tol) put(sp, `${n}が重なる`, hit(a, b)); });
        const low = rib || fl; if (low && t > 150 && low.bottom - m.t > S.height * 0.06) put(sp, 'リボンに頭が隠れる', low.bottom - m.t);
        [st, rib, fl, bd].forEach((r) => { if (r && t > 400 && (S.left - r.left > 3 || r.right - S.right > 3 || S.top - r.top > 3)) put(sp, '字がはみ出す', Math.max(S.left - r.left, r.right - S.right, S.top - r.top)); });
      }
      return undefined;
    });
  }
  if (mode[0] === 'act') { const at = kind === 'none' ? 660 : 640; document.getAnimations().forEach((a) => { try { a.currentTime = at; } catch (_) { /* 無視 */ } }); }
  return { n: all.length, bad };
};

(async () => {
  const server = await new Promise((r) => { const s = http.createServer((req, res) => { const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(0, () => r(s)); });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const jobs = []; for (const z of SIZES) { for (const st of ['life', 'pow', 'wise', 'hit', 'eva', 'tough']) for (const k of ['none', 'tag2', 'tag4']) jobs.push([z, ['act', st, k]]); for (const [k, r] of [['tag2', 'great'], ['tag4', 'great'], ['tag2', 'ok'], ['none', 'great'], ['none', 'ok']]) jobs.push([z, ['res', 'pow', k, r]]); }
  const only = process.env.ONLY; const nth = {}; const partOf = ([z]) => { const w = z[0].slice(0, 3); nth[w] = (nth[w] || 0) + 1; return `w${w}-${'abcd'[(nth[w] - 1) % 4]}`; }; // 大きさごとに、順に4つへ
  const todo = jobs.filter((j) => parts.includes(partOf(j))).filter(([z, m]) => !only || `${z[0]} ${m.join(' ')}`.includes(only));
  const work = async () => {
    const page = await browser.newPage({ viewport: { width: 3000, height: 2600 } }); await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed());
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
    await page.waitForFunction(() => typeof MsxTrainAct === 'function' && typeof msxLoad === 'function' && typeof MSX_CSS === 'string', undefined, { timeout: 90000 });
    while (todo.length) { const [z, m] = todo.shift(); const r = await page.evaluate(inPage, { w: z[1], h: z[2], mode: m }); const b = Object.entries(r.bad);
      check(`${z[0]} ${m.join(' ')}(${r.n}種)`, b.length === 0, b.slice(0, 5).map(([k, v]) => `${k} ${v.sp} ${v.v}px`).join(' / '));
      if (SHOT_DIR) { fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.screenshot({ path: path.join(SHOT_DIR, `fit-${z[1]}-${m.join('-')}.jpg`), type: 'jpeg', quality: 70 }); } }
  };
  try { await Promise.all([work(), work(), work()]); } finally { await browser.close(); server.close(); }
  console.log(failed ? `NG monsuc-act-fit-check: ${failed} 件` : 'OK monsuc-act-fit-check: すべて'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
