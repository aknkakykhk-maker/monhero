#!/usr/bin/env node
// 立ち絵の体の真ん中が、置いた枠の真ん中に来ているかを、実際の画面で測って撮る(2026-12-22 社長「ライガーが尻尾をみてセンターライン決めてる」)。
//
//   node tools/image/art-body-axis-shoot.js                          既定の場面 × 縦390(測るだけ)
//   node tools/image/art-body-axis-shoot.js --scenes a,b --sizes tate,tate-s,yoko,rot --out <フォルダ>   止め絵も残す(枠の真ん中に点線を引く)
//   AXIS_DYE=1 … マスモンを染めて撮る(焼いた絵は道から種を引けないので、測らず止め絵で見る)
//   AXIS_BEAT_TIGER=1 … モンヒロビートのマスモンの枠をライガーだけにする
//   SHOT_REV=<コミット> を付けると、画面だけその版で測る(前後の比べ)
//
// 場面は tools/browser/visual-scenes.js の id。マスモンは体が片側に寄った絵の子ばかりにして入れる(ボットのまっさらなブラウザだけ)。
// 測り方: 絵に描かれた体の真ん中(ART_BODY_AXIS)の画面上の横の位置 − 補正を外したときの絵の箱の真ん中。CSS の計算後の値から出すので、どの書き方でも測れる
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const serveRev = require('../browser/serve-rev');
const { SCENES, tapAny } = require('../browser/visual-scenes');
const { openSession } = require('../playbot/lib/session');
const { prepareVeteran } = require('../playbot/lib/seeds');

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const SIZES = { tate: [390, 844], 'tate-s': [320, 568], yoko: [844, 390], rot: [390, 844], pc: [1280, 800] };
const FREEZE = '*,*::before,*::after{animation-play-state:paused!important;transition:none!important}';
// 名前は場面の手順が押す名前のまま、中の種族だけを寄った絵の子にする
const MASU = [['Tiger', 'ゴーレム'], ['Ghost', 'ハム'], ['Kyubi', 'モッチー'], ['Spooky', 'スエゾー'], ['Orihime', 'ピクシー'], ['Dreamy', 'ザン'], ['Kuromy', 'オボロゲソウ'], ['Tiger', 'ライガー']];
const EXTRA = [['Tiger', 'テンセイ', 30, 180], ['Orihime', 'チョウエツ', 35, 400], ['Tiger', 'シンカ', 35, 500]];

// 場面の一覧に無い、この道具だけの場面
const OWN = {
  'dex-tiger': async (s) => { const mb = SCENES.find((x) => x.id === 'mb'); if (!(await mb.go(s)) || !(await tapAny(s, /図鑑/))) return false; await s.wait(1500);
    const ok = await s.page.evaluate(() => { const b = document.querySelector('[data-dex-entry][aria-label="ライガーの図鑑を見る"]'); if (b) b.click(); return !!b; }); await s.wait(1500); return ok; },
  'dex-list': async (s) => { const mb = SCENES.find((x) => x.id === 'mb'); if (!(await mb.go(s)) || !(await tapAny(s, /図鑑/))) return false; await s.wait(1500);
    return s.page.evaluate(() => { const b = document.querySelector('[data-dex-entry][aria-label="ライガーの図鑑を見る"]'); if (b) b.scrollIntoView({ block: 'center' }); return !!b; }); },
  // 縦の端末で絵だけ横へ回した演奏(🔄横)
  'beat-play-rot': async (s) => { if (!(await SCENES.find((x) => x.id === 'beat-diff').go(s))) return false;
    if (!(await s.tapLabel(/^(🔄\s*)?横$|横画面に|横向き/, 1500))) return false;
    await s.wait(1500);
    await s.page.evaluate(() => { const b = document.querySelector('[data-rhythm-demo-start]:not([disabled])'); if (b) b.click(); });
    await s.page.waitForSelector('[data-rhythm-play-area]', { timeout: 15000 }).catch(() => {}); await s.wait(9000);
    return !!(await s.page.$('[data-rhythm-play-area]')); },
  // 演奏中の能力のカットインを、止めた絵で出す(出ている瞬間の形を CSS のまま固定する)
  'beat-cutin': async (s) => { if (!(await SCENES.find((x) => x.id === 'beat-play').go(s))) return false;
    return s.page.evaluate(() => { const es = [...document.querySelectorAll('[data-rhythm-cutin-slot]')]; es.forEach((e) => { e.style.opacity = '1'; e.style.visibility = 'visible'; }); return es.length > 0; }); },
  // 助手の部屋を歩くマスモンを、ページの中だけ全員ライガーにする(1人おきに染める)。2倍に拡大して撮る
  'life-pet': async (s) => { if (!(await SCENES.find((x) => x.id === 'life-top').go(s))) return false; await s.wait(1500);
    const n = await s.page.evaluate(() => { /* global ASSISTANT_MASMON_STORE */
      const st = JSON.parse(JSON.stringify(ASSISTANT_MASMON_STORE.state)); let k = 0;
      const walk = (o) => { if (!o || typeof o !== 'object') return; if (typeof o.monster === 'string') { o.monster = 'Tiger'; if (Math.floor(k++ / 5) % 2) o.dye = { ...(o.dye || {}), colors: ['green', 'yellow', 'red'] }; else delete o.dye; } Object.values(o).forEach(walk); };
      walk(st); ASSISTANT_MASMON_STORE.set(st); return k; });
    await s.wait(5000);
    const pets = await s.page.evaluate(() => [...document.querySelectorAll('[data-assistant-life-room-masmon-pet="Tiger"]')].map((e) => { const i = e.querySelector('img'); const r = e.getBoundingClientRect(); return i && [e.dataset.assistantLifeRoomMasmonMoving, i.src.startsWith('blob:') ? '染め' : '元', Math.round(r.width), i.style.scale, i.style.translate]; }).filter(Boolean));
    console.log(`    ライガーに替えた ${n} / 出ている絵 ${JSON.stringify(pets)}`);
    // 部屋ごとに、床の足もとを4倍に拡大して撮る(歩く向きと、枠の真ん中の点線つき)
    if (process.env.AXIS_PET_SHOT) { const boxes = await s.page.evaluate(() => [...document.querySelectorAll('[data-assistant-life-room-masmon-pet="Tiger"]')].filter((e) => e.querySelector('img')).map((e) => { const r = e.getBoundingClientRect(); const d = document.createElement('div'); d.style.cssText = 'position:absolute;left:50%;top:-6px;bottom:-4px;border-left:1px dashed #ff0;z-index:9'; e.appendChild(d); return [r.left + r.width / 2, r.top + r.height / 2]; }));
      const cdp = await s.page.context().newCDPSession(s.page);
      for (let i = 0; i < boxes.length; i++) { const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x: boxes[i][0] - 45, y: boxes[i][1] - 35, width: 90, height: 60, scale: 4 } }); fs.writeFileSync(`${process.env.AXIS_PET_SHOT}-${i}.png`, Buffer.from(data, 'base64')); } }
    return n > 0 && pets.length > 0; },
  // 図鑑の詳細で、尻尾の先が重なる右の矢印が上に出ていて押せるか
  'dex-arrow': async (s) => { if (!(await OWN['dex-tiger'](s))) return false;
    const r = await s.page.evaluate(() => { const img = document.querySelector('img[style*="--mh-art-tx"]'); const ir = img.getBoundingClientRect();
      const b = document.querySelector('[data-dex-next]'); if (!b || !ir.width) return null; const q = b.getBoundingClientRect();
      const hit = (x, y) => b.contains(document.elementFromPoint(x, y));
      const res = [hit(q.left + 4, q.top + q.height / 2), hit(q.left + q.width / 2, q.top + q.height / 2)]; b.click(); return res; });
    await s.wait(1200); const moved = await s.page.evaluate(() => !document.querySelector('img[src*="tiger.PNG"][class*="object-contain"]'));
    console.log(`    右の矢印: 左端・真ん中が押せる ${JSON.stringify(r)} / 押したら次の子へ ${moved}`); return !!r && r.every(Boolean); },
};

// data の表を読む(ページの中の名前は版によって無いので、手元の表を渡す)
const readAxis = () => {
  const text = fs.readFileSync(path.join(ROOT, 'monster-hero', 'data', 'images', 'images-ally.js'), 'utf8');
  const take = (from, to) => text.slice(text.indexOf(from), text.indexOf(to));
  const axis = Object.fromEntries([...take('// <art-body-axis>', '// </art-body-axis>').matchAll(/"(monsters\/[^"]+)":\s*([\d.]+)/g)].map((m) => [m[1], Number(m[2])]));
  const boxes = Object.fromEntries([...take('// <art-content-boxes>', '// </art-content-boxes>').matchAll(/"(monsters\/[^"]+)":\s*\[([^\]]+)\]/g)].map((m) => [m[1], m[2].split(',').map(Number)]));
  const alias = {};
  const names = Object.fromEntries(Object.keys(axis).map((k) => [k.replace(/^monsters\//, '').replace(/\.png$/i, '').replace(/-/g, '').toLowerCase(), k]));
  for (const dir of ['monster-battle', 'monster-thumbs']) {
    const full = path.join(ROOT, 'monster-hero', 'images', dir);
    if (fs.existsSync(full)) for (const f of fs.readdirSync(full)) { const k = names[f.replace(/\.\w+$/, '').replace(/-/g, '').toLowerCase()]; if (k) alias[`${dir}/${f}`] = k; }
  }
  return { axis, boxes, alias };
};

// ページの中で測る
const measureInPage = ({ axis, boxes, alias, line, root = '' }) => {
  const out = [];
  document.querySelectorAll('.__axisline').forEach((e) => e.remove());
  for (const img of document.querySelectorAll(`${root} img`)) {
    const file = decodeURIComponent((img.currentSrc || img.src || '').split('?')[0]).replace(/^.*\/images\//, '');
    const key = axis[file] !== undefined ? file : alias[file];
    if (!key || !img.complete || !img.naturalWidth) continue;
    const cs = getComputedStyle(img);
    const rect = img.getBoundingClientRect();
    if (!(rect.width > 3) || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
    const cover = cs.objectFit === 'cover', contain = cs.objectFit === 'contain' || cs.objectFit === 'scale-down';
    const pl = parseFloat(cs.paddingLeft) || 0, pr = parseFloat(cs.paddingRight) || 0, pt = parseFloat(cs.paddingTop) || 0, pb = parseFloat(cs.paddingBottom) || 0;
    const B = img.offsetWidth, C = img.clientWidth - pl - pr, H = img.clientHeight - pt - pb;
    const kw = C / img.naturalWidth, kh = H / img.naturalHeight;
    const dw = cover ? img.naturalWidth * Math.max(kw, kh) : contain ? img.naturalWidth * Math.min(kw, kh) : C;
    const posX = cs.objectPosition.trim();
    const m = /^(-?[\d.]+)(%|px)/.exec(posX);
    const left = pl + (!m ? (C - dw) / 2 : m[2] === '%' ? (C - dw) * Number(m[1]) / 100 : Number(m[1]));
    // 回転の無い、縦横そのままの重ねだけを測る。左右の反転は積の符号で見る
    let sx = 1, skew = false; const clips = [];
    for (let e = img; e && e.nodeType === 1; e = e.parentElement) {
      const c = getComputedStyle(e);
      if (c.transform && c.transform !== 'none') { const t = new DOMMatrix(c.transform); if (Math.abs(t.b) > 0.02 || Math.abs(t.c) > 0.02) skew = true; if (t.a < 0) sx = -sx; }
      if (e !== img && /(hidden|clip|auto|scroll)/.test(`${c.overflowX}`)) clips.push(e.getBoundingClientRect());
    }
    if (skew) continue;
    const at = (v) => (sx > 0 ? rect.left + (v / B) * rect.width : rect.right - (v / B) * rect.width);
    const body = at(left + axis[key] * dw);
    const box = boxes[key] || [0, 0, 1, 1];
    const e0 = at(left + box[0] * dw), e1 = at(left + box[2] * dw);
    const L = Math.min(e0, e1), R = Math.max(e0, e1);
    // 枠の真ん中: 補正だけを外した絵の箱。倍率をそろえる transform(% の translate と scale)も外す。% で置いた絵は親の箱
    const keep = [img.style.translate, img.style.scale, img.style.transform];
    let frame;
    if (img.style.left && /%$/.test(img.style.left) && /%$/.test(img.style.width) && !cs.objectPosition.includes('calc') && cs.position === 'absolute' && !img.style.translate) frame = img.parentElement.getBoundingClientRect();
    else {
      img.style.translate = 'none'; img.style.scale = 'none';
      if (/translate\(-?[\d.]+%, -?[\d.]+%\) scale\(/.test(keep[2])) img.style.transform = keep[2].replace(/translate\(-?[\d.]+%, -?[\d.]+%\) scale\([^)]*\)/, '').trim() || 'none';
      frame = img.getBoundingClientRect();
      [img.style.translate, img.style.scale, img.style.transform] = keep;
    }
    const mid = frame.left + frame.width / 2;
    if (!root && (rect.bottom < 0 || rect.top > innerHeight || mid < -40 || mid > innerWidth + 40)) continue;
    const cut = Math.max(0, ...clips.map((c) => Math.max(c.left - L, R - c.right)));
    out.push({ key, off: Math.round((body - mid) * 10) / 10, frame: Math.round(frame.width), cut: Math.round(cut * 10) / 10, fit: cs.objectFit, form: ((img.closest('[data-form]') || {}).dataset || {}).form, chk: !!img.closest('.chk'),
      at: (img.closest('[class]') && `${img.className || ''} < ${(img.parentElement || {}).className || ''}`).slice(0, 110) });
    if (line && frame.width > 24) {
      const d = document.createElement('div'); d.className = '__axisline';
      d.style.cssText = `position:fixed;left:${mid - 0.5}px;top:${Math.min(frame.top, rect.top)}px;height:${Math.max(frame.height, rect.height)}px;width:0;border-left:1px dashed #ff0;z-index:2147483647;pointer-events:none`;
      document.body.appendChild(d);
    }
  }
  return out;
};

// gallery … ページの中で共通の部品を並べる関数(検査が渡す)。場面の前に1回測る
async function run({ scenes, sizes, out = '', port = 8850, log = () => {}, gallery = null }) {
  const playwright = (() => { try { return require('playwright'); } catch (e) { return require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); } })();
  const fromRev = serveRev.make(ROOT);
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (f.startsWith(ROOT) && serveRev.serve(fromRev, ROOT, f, res, MIME[path.extname(f)])) return;
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((ok) => server.listen(port, ok));
  const table = readAxis();
  const rows = [], missed = []; let galleryResult = null;
  const one = async (tag) => {
    const [w, h] = SIZES[tag];
    const botOut = path.join(ROOT, 'tools', 'out', 'art-body-axis', `${port}-${tag}`);
    fs.mkdirSync(botOut, { recursive: true });
    let seed = 12345; const rand = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 2 ** 32; };
    const report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
    const s = await openSession({ playwright, pageUrl: `http://localhost:${port}/monster-hero/index.html`, port, out: botOut, rand, persona: `axis-${tag}`, report, viewport: { width: w, height: h } });
    try {
      await prepareVeteran(s);
      await s.page.addInitScript(({ masu, extra, rot, dye, slots }) => { try {
        if (localStorage.getItem('__axis_seed')) return; localStorage.setItem('__axis_seed', '1');
        const now = Date.now();
        localStorage.setItem('mh_masu_mons', JSON.stringify([...masu.map(([baseId, name], i) => ({ id: `shot-${i}`, baseId, name, bondXp: [900000, 400000, 120000, 60000, 30000, 9000, 2500, 400][i], ...(dye ? { colors: ['green', 'yellow', 'red', 'cyan', 'purple'] } : {}), createdAt: now - i * 1000 })),
          ...extra.map(([baseId, name, rebirthCount, levelCap], i) => ({ id: `shot-x${i}`, baseId, name, bondXp: 1e13, rebirthCount, levelCap, ...(name === 'シンカ' ? { transcended: true, soulRankStage: 0 } : {}), createdAt: now - 9000 - i }))]));
        const u = JSON.parse(localStorage.getItem('mh_unlocked_monsters') || '[]');
        localStorage.setItem('mh_unlocked_monsters', JSON.stringify([...new Set(['Tiger', 'Ghost', 'Kyubi', 'Spooky', 'Orihime', 'Dreamy', 'Kuromy', ...u])]));
        localStorage.setItem('mh_rhythm_monsters_v1', JSON.stringify(slots));
        localStorage.setItem('mh_owned_items', JSON.stringify({ rainbow_psyche: 6000, hero_proof: 30 }));
        if (rot) localStorage.setItem('mh_force_landscape_v1', JSON.stringify(true));
      } catch (e) {} }, { masu: MASU, extra: EXTRA, rot: tag === 'rot', dye: process.env.AXIS_DYE === '1', slots: process.env.AXIS_BEAT_TIGER === '1' ? ['shot-0', 'shot-7'] : ['shot-0', 'shot-1', 'shot-2', 'shot-3'] });
      await s.boot();
      if (gallery && tag === sizes[0]) {
        const mons = await s.page.evaluate(gallery);
        await s.page.addStyleTag({ content: `#axis-gallery *{animation:none!important}` });
        galleryResult = { mons, rows: await s.page.evaluate(measureInPage, { ...table, line: false, root: '#axis-gallery' }) };
        if (process.env.AXIS_SHOT) await s.page.screenshot({ path: process.env.AXIS_SHOT });
        await s.page.evaluate(() => { const e = document.getElementById('axis-gallery'); if (e) e.remove(); });
      }
      for (const id of scenes) {
        const sc = SCENES.find((x) => x.id === id);
        let ok = false; const t0 = Date.now();
        try { await s.backHome(); await s.dismissOverlays(10); ok = OWN[id] ? await OWN[id](s) : !!sc && await sc.go(s); } catch (e) { ok = false; }
        if (!ok) missed.push(`${tag}/${id}`);
        await s.wait(700);
        const tagStyle = await s.page.addStyleTag({ content: FREEZE }).catch(() => null);
        const got = await s.page.evaluate(measureInPage, { ...table, line: !!out }).catch(() => []);
        got.forEach((r) => rows.push({ scene: id, size: tag, ...r }));
        if (out) { fs.mkdirSync(path.join(out, tag), { recursive: true }); await s.page.screenshot({ path: path.join(out, tag, `${id}.png`) }).catch(() => {}); }
        await s.page.evaluate(() => document.querySelectorAll('.__axisline').forEach((e) => e.remove())).catch(() => {});
        if (tagStyle) await tagStyle.evaluate((e) => e.remove()).catch(() => {});
        log(`  ${tag} ${id} ${ok ? '' : '(開けなかった) '}絵 ${got.length} ずれ最大 ${Math.max(0, ...got.map((r) => Math.abs(r.off)))}px ${((Date.now() - t0) / 1000).toFixed(1)}秒`);
      }
    } finally { await s.close(); }
  };
  try { await Promise.all(sizes.map(one)); } finally { server.close(); }
  return { rows, missed, gallery: galleryResult };
}
module.exports = { run, readAxis, measureInPage };

if (require.main === module) {
  const argv = process.argv.slice(2);
  const opt = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : ''; };
  const list = (v, d) => (v ? v.split(',') : d);
  run({ scenes: list(opt('--scenes'), ['battle-hero', 'battle-play', 'temple-regen']), sizes: list(opt('--sizes'), ['tate']), out: opt('--out') && path.resolve(opt('--out')), port: Number(opt('--port')) || 8850, log: console.log })
    .then(({ rows, missed }) => {
      if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify(rows));
      const seen = new Map();
      rows.forEach((r) => { const k = [r.scene, r.size, r.key, r.at, r.frame].join('|'); if (!seen.has(k)) seen.set(k, r); });
      [...seen.values()].sort((a, b) => Math.abs(b.off) - Math.abs(a.off)).slice(0, 60).forEach((r) => console.log(`${r.off}px 切れ${r.cut}px 枠${r.frame} ${r.scene}/${r.size} ${r.key} ${r.at}`));
      if (missed.length) console.log(`開けなかった場面: ${missed.join(' ')}`);
      process.exit(0);
    });
}
