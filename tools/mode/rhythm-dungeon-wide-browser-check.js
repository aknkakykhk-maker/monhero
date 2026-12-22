// ダンジョン・無限回廊の横画面を、実際に全部の画面を開いて測る(社長 12/17「横画面を全部作り直す」「縦横ボタンをいつでも」)。
//   node tools/mode/rhythm-dungeon-wide-browser-check.js
// 開き方は2つ: 端末が横(844×390・568×320)と、端末が縦のまま縦横ボタンで横にした形(390×844・320×568 で開いて押す。社長のスマホと同じ)
// 各画面で見る:
//   ・縦横ボタン(data-rhythm-orientation-toggle)がある・画面の中に見えている
//   ・見えている向きが横で、横の並べ方(RHYTHM_DUNGEON_WIDE_CSS)になっている・画面が横長(横倒しの絵でない)
//   ・ボタンどうし、ボタンと字が重ならない(同じ部品の中どうしは除く)・字どうしが重ならない
//   ・ボタンと字が画面の外へ切れていない(中で巻き取る欄の中の物は、その欄が画面に収まっていればよい)
//   ・ボタンが指で押せる大きさ(大きい板 PlateButton は短い辺 40px 以上・ほかは 32px 以上。44px 未満は参考に名前を出す)
// 画面を開く道筋は rhythm-dungeon-wide-walk.js(写真を撮る道具 rhythm-dungeon-turn-shots.js と同じ)
'use strict';
const path = require('path'), http = require('http'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..');
let playwright;
try { playwright = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); } catch (_) { try { playwright = require('playwright'); } catch (e) { console.log('SKIP: playwright が無いので測れません'); process.exit(0); } }
const { SEED, walk } = require('./rhythm-dungeon-wide-walk');
let failed = 0;
// 通った物は数だけ。1行ずつ出すと run-checks が後ろ 6000 字しか残さず、前の NG が消える(12/17 CI で6件中2件しか見えなかった)
let passed = 0;
const check = (name, ok, detail = '') => { if (ok) { passed++; return; } console.log(`NG: ${name}${detail ? ` — ${detail}` : ''}`); failed++; };
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.json': 'application/json', '.svg': 'image/svg+xml' };

// 画面の中を測る(ページの中で走る)
const MEASURE = () => {
  const root = document.querySelector('[data-rhythm-dungeon]');
  if (!root) return { missing: true };
  const vw = window.innerWidth, vh = window.innerHeight;
  const seen = (el) => { if (el.closest('[aria-hidden="true"],[data-rhythm-orientation-note],style,script')) return false; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false; const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
  const scrollerOf = (el) => { for (let p = el.parentElement; p && p !== root.parentElement; p = p.parentElement) { const cs = getComputedStyle(p); if ((/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 1) || (/(auto|scroll)/.test(cs.overflowX) && p.scrollWidth > p.clientWidth + 1)) return p; } return null; };
  const name = (el) => ((el.innerText || el.getAttribute('aria-label') || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 24));
  const buttons = [...root.querySelectorAll('button,[role="button"]')].filter(seen);
  const texts = [...root.querySelectorAll('*')].filter((el) => !el.closest('button,[role="button"]') && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && seen(el));
  const parts = [...buttons.map((el) => ({ el, kind: 'ボタン' })), ...texts.map((el) => ({ el, kind: '字' }))];
  // 見えている所だけの四角。中で巻き取る欄(overflow)の外へ出た部分は画面に映らないので、欄の四角で切る
  // (送れる札の並びの下の札が、欄の下の注意書きと「重なる」と数えていた)
  const rectOf = (el) => {
    const r = el.getBoundingClientRect();
    let l = r.left, t = r.top, rt = r.right, b = r.bottom;
    for (let p = el.parentElement; p && p !== root.parentElement; p = p.parentElement) {
      const cs = getComputedStyle(p);
      if (/(auto|scroll|hidden|clip)/.test(cs.overflowX + cs.overflowY)) { const q = p.getBoundingClientRect(); l = Math.max(l, q.left); t = Math.max(t, q.top); rt = Math.min(rt, q.right); b = Math.max(t, Math.min(b, q.bottom)); }
    }
    rt = Math.max(l, rt);
    return { left: l, top: t, right: rt, bottom: b, width: rt - l, height: b - t };
  };
  // 重なり: 同じ部品の中どうし(親と子)は除く。4px 四方より大きく重なったら崩れとみる
  const overlaps = [];
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
    const a = parts[i], b = parts[j];
    if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
    const ra = rectOf(a.el), rb = rectOf(b.el);
    const w = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left), h = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
    if (w > 4 && h > 4) overlaps.push(`${a.kind}「${name(a.el)}」と${b.kind}「${name(b.el)}」`);
  }
  // 切れ: 画面(窓)の外へはみ出す。中で巻き取る欄の中の物は、その欄が窓に収まっていればよい
  const out = (r) => r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1;
  const clipped = [];
  for (const p of parts) { const sc = scrollerOf(p.el); const r = (sc || p.el).getBoundingClientRect(); if (out(r)) clipped.push(`${p.kind}「${name(p.el)}」${sc ? '(の欄)' : ''}`); }
  // 押せる大きさ
  const small = [], under44 = [];
  for (const b of buttons) { const r = b.getBoundingClientRect(); const side = Math.min(r.width, r.height); const plate = b.classList.contains('mhg-plate'); if (side < (plate ? 40 : 32)) small.push(`「${name(b)}」${Math.round(r.width)}×${Math.round(r.height)}`); else if (side < 44) under44.push(`「${name(b)}」${Math.round(side)}px`); }
  const turn = root.querySelector('[data-rhythm-orientation-toggle]');
  const tr = turn && turn.getBoundingClientRect();
  const wideCss = typeof RHYTHM_DUNGEON_WIDE_CSS === 'string' && [...root.querySelectorAll('style')].some((s) => s.textContent.includes(RHYTHM_DUNGEON_WIDE_CSS.slice(0, 120)));
  return {
    turn: !!turn && seen(turn) && !out(tr), landscape: typeof orientationIsLandscape === 'function' && orientationIsLandscape(), wideCss,
    wideShape: root.offsetWidth > root.offsetHeight, shape: `${root.offsetWidth}×${root.offsetHeight}`,
    overlaps: overlaps.slice(0, 6), overlapCount: overlaps.length, clipped: clipped.slice(0, 6), clippedCount: clipped.length, small, under44, buttonCount: buttons.length,
  };
};

(async () => {
  const server = await new Promise((r) => { const s = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  }).listen(0, () => r(s)); });
  const url = process.env.MH_BASE_URL ? `${process.env.MH_BASE_URL.replace(/\/+$/, '')}/monster-hero/index.html` : `http://localhost:${server.address().port}/monster-hero/index.html`;
  const browser = await playwright.chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const errors = [];
  // CI では4つの見方を別々の台で回す。手で打つときは全部
  const parts = require('../ci/parts').pick(['land844', 'land568', 'turn390', 'turn320']);
  const jobs = [
    { W: 844, H: 390, rotate: false, label: '端末が横 844×390' },
    { W: 568, H: 320, rotate: false, label: '端末が横 568×320' },
    { W: 390, H: 844, rotate: true, label: '縦のままボタンで横 390×844' },
    { W: 320, H: 568, rotate: true, label: '縦のままボタンで横 320×568' },
  ].filter((j) => parts.includes((j.rotate ? 'turn' : 'land') + j.W));
  const notes = [];
  for (const j of jobs) {
    const ctx = await browser.newContext({ viewport: { width: j.W, height: j.H }, isMobile: true, hasTouch: true });
    await ctx.addInitScript(SEED);
    await ctx.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`${j.label}: ${e.message}`));
    const seenScreens = [];
    await walk(page, { url, rotate: j.rotate, log: (m) => check(`${j.label}: ${m}`, false), visit: async (name) => {
      seenScreens.push(name);
      const m = await page.evaluate(MEASURE);
      const at = `${j.label} ${name}`;
      if (m.missing) { check(`${at}: 画面がある`, false); return; }
      check(`${at}: 縦横ボタンが見えている`, m.turn);
      check(`${at}: 見えている向きが横で、横の並べ方`, m.landscape && m.wideCss, `横 ${m.landscape}・並べ方 ${m.wideCss}`);
      check(`${at}: 画面が横長(横倒しでない)`, m.wideShape, m.shape);
      check(`${at}: ボタンと字が重ならない`, m.overlapCount === 0, `${m.overlapCount}か所 ${m.overlaps.join(' / ')}`);
      check(`${at}: 画面の外へ切れていない`, m.clippedCount === 0, `${m.clippedCount}か所 ${m.clipped.join(' / ')}`);
      check(`${at}: ボタンが指で押せる大きさ`, m.small.length === 0, m.small.join(' / '));
      if (m.under44.length) notes.push(`${at}: 44px 未満 ${m.under44.join(' ')}`);
    } });
    check(`${j.label}: 全部の画面を開けた(装備を除いて、曲の3択を入れて15画面)`, seenScreens.filter((x) => x !== '11-gear').length >= 15 && seenScreens.includes('03-choose'), seenScreens.join(','));
    await ctx.close();
  }
  check('ページの例外が出ない', errors.length === 0, errors.slice(0, 3).join(' / '));
  if (notes.length) console.log(`\n参考(落ちにはしない): 押す所が 44px 未満のボタン\n  ${notes.slice(0, 12).join('\n  ')}${notes.length > 12 ? `\n  ほか ${notes.length - 12} 画面` : ''}`);
  await browser.close(); server.close();
  console.log(`\nOK ${passed}件`);
  console.log(failed ? `${failed}件 NG` : 'すべてOK');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
