#!/usr/bin/env node
// 演奏画面(月蝕で道が動く譜面)で、iPhone が持つ「画面いっぱいの面」が増えていないかを見張る(2026-12-24 r1223-166)。
//
//   node tools/mode/rhythm-play-layers-check.js [--root <見る版の置き場>]
//
// 【なぜ要るか】
//   iPhone のブラウザ(WebKit)は、動く部品(will-change:transform など)の上に重なる部品を、1つずつ別の面(画素の入れ物)にする。
//   画面いっぱいの部品1つで約10MB(画素3倍)。道の仕切り線6本・背景の星と幕・奥をぼかすマスクが全部別々の面になり、
//   演奏に入った瞬間に約240MB 使っていた。Chrome は1枚にまとめるので、ふつうの測りでは見えない。
//   WebKit の実物で測ると、部品をまとめた後は約60MB(docs/progress/beat/play-layers-2026-12-24/README.md)。
// 【見る物】 Chromium で開いた本物の画面から、WebKit の決まりで面の数と大きさを見積もる(実物の数字ではなく、増えた事に気づくための物)
//   ・面の合計が上限までか  ・動かす箱に直にマスクが付いていないか(付くと面がもう1枚+毎コマの重ね直し)
//   ・背景が負の重なり順で演奏の箱を二重の面にしていないか  ・背景より小さい重なり順の物が、背景の後ろに隠れていないか
//     (背景を 0 に上げた時、同じ朝に別の PR で入った SINGULARITY の吊りジャケット(-1)が隠れた。2026-12-24)
// 落ちたら: 重なりの順を持つ箱(z-index か isolation)で、いっしょに動く物・止まっている物どうしをまとめる。
// Playwright が無い環境では SKIP。
'use strict';
const path = require('path');
const HERE = path.resolve(__dirname, '../..'), at = process.argv.indexOf('--root'), ROOT = at > 0 ? path.resolve(process.argv[at + 1]) : HERE;
let S; try { S = require('./lib/rhythm-play-session'); } catch (e) { console.log('SKIP: 演奏を開く部品が使えない', String(e.message || e).split('\n')[0]); process.exit(0); }
let failed = 0; const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

// ページの中で動く。面になる部品の一覧 [{名前, MB, 訳}] を返す
const measure = () => {
  const area = document.querySelector('[data-rhythm-play-area]'); if (!area) return null;
  const A = area.getBoundingClientRect(), MB = 4 * 9 / 1048576, out = [];
  const nameOf = (e, p) => e.localName + '[' + ([...e.attributes].map((a) => a.name).find((n) => /^data-/.test(n)) || e.className || '') + ']' + (p || '');
  const seen = (c) => c && !/^(transparent|rgba\([^)]*, 0\))$/.test(c);
  const css = (e, p) => getComputedStyle(e, p), gone = (s) => s.display === 'none', masked = (s) => (s.maskImage || s.webkitMaskImage || 'none') !== 'none';
  const moves = (s) => /transform|opacity/.test(s.willChange) || /3d/.test(s.transform);
  const context = (s) => (s.position !== 'static' && s.zIndex !== 'auto') || s.opacity !== '1' || s.transform !== 'none' || s.filter !== 'none' || masked(s) || s.clipPath !== 'none' || s.isolation === 'isolate' || /transform|opacity/.test(s.willChange);
  // 自分だけで色を置いているか(絵・canvas は中身がそのまま面になるので数えない)
  const own = (e, s, p) => s.visibility !== 'hidden' && (seen(s.backgroundColor) || s.backgroundImage !== 'none' || s.boxShadow !== 'none' ||
    ['Top', 'Right', 'Bottom', 'Left'].some((k) => parseFloat(s['border' + k + 'Width']) > 0 && seen(s['border' + k + 'Color'])) ||
    (!p && (e.localName === 'svg' || [...e.childNodes].some((t) => t.nodeType === 3 && t.data.trim()))));
  const pseudo = (e) => ['::before', '::after'].map((p) => [p, css(e, p)]).filter(([, s]) => s.content && s.content !== 'none' && s.content !== 'normal' && !gone(s));
  const any = (e) => { const s = css(e); if (gone(s) || s.opacity === '0') return false; if (own(e, s)) return true; if (pseudo(e).some(([p, q]) => own(e, q, p))) return true; return e.localName !== 'svg' && [...e.children].some(any); };
  const inner = (e) => e.localName !== 'svg' && [...e.children].some((c) => { const s = css(c); return !gone(s) && (moves(s) || inner(c)); });
  const add = (e, p, why, s) => { const r = e.getBoundingClientRect(), w = Math.min(r.width, A.width * 2), h = Math.min(r.height, A.height * 2), mb = w * h * MB; out.push({ name: nameOf(e, p), mb, why }); if (masked(s) && why !== '中') out.push({ name: nameOf(e, p) + ' のマスク', mb, why: 'マスク' }); };
  const walk = (e) => { for (const c of e.children) { const s = css(c); if (gone(s) || /^(style|script|img|canvas)$/.test(c.localName)) continue;
    if (context(s)) {
      if (inner(c)) { if (own(c, s)) add(c, '', '箱', s); if (s.zIndex !== 'auto' && +s.zIndex < 0) for (const w of ['演奏の箱の地', '演奏の箱の中身']) out.push({ name: w, mb: A.width * A.height * MB, why: '負の重なり順' }); for (const [p, q] of pseudo(c)) if (own(c, q, p)) add(c, p, '上に重なる', q); walk(c); }
      else if (any(c)) add(c, '', moves(s) ? '動く' : '上に重なる', s);
    } else { if (own(c, s) && s.position !== 'static') add(c, '', '上に重なる', s); for (const [p, q] of pseudo(c)) if (own(c, q, p)) add(c, p, '上に重なる', q); walk(c); } } };
  walk(area);
  const back = area.querySelector(':scope > [data-eclipse-backdrop]'), bz = back ? +css(back).zIndex || 0 : -99;
  const under = [...area.children].filter((c) => c !== back && !/^(style|script)$/.test(c.localName) && !gone(css(c)) && css(c).zIndex !== 'auto' && +css(c).zIndex < bz).map((c) => nameOf(c) + ' ' + css(c).zIndex);
  return { under, hung: !!area.querySelector(':scope > [data-hl-screen]'), size: [Math.round(A.width), Math.round(A.height)], move: area.hasAttribute('data-eclipse-move'), list: out.filter((x) => x.mb >= .3).map((x) => ({ ...x, mb: Math.round(x.mb * 10) / 10 })).sort((a, b) => b.mb - a.mb) };
};

(async () => {
  for (const [diff, view, limit] of [['HELL', '縦', 50], ['HELL', '横', 50], ['SINGULARITY', '縦', 65]]) {
    let p; try { p = await S.openPlay({ song: 'kiki_issen', diff, view, from: 30000, lead: 700, raster: false, step: true, dpr: 1, root: ROOT, settings: { autoEffectDown: false, laneStyle: 'ECLIPSE' }, storage: { mh_rhythm_singularity_notice_v1: '1', mh_rhythm_best_v1: JSON.stringify({ kiki_issen: Object.fromEntries(['EASY', 'NORMAL', 'HARD', 'EXPERT', 'MASTER', 'HELL'].map((d) => [d, { bestScore: 900000, maxCombo: 10, played: true, clear: true }])) }) } }); }
    catch (e) { const m = String(e.message || e); if (/Executable doesn't exist|Cannot find module|playwright/i.test(m)) { console.log('SKIP: ブラウザが無い', m.split('\n')[0]); process.exit(0); } throw e; }
    try {
      await p.page.evaluate((ms) => window.__mhStep.start(ms), 30000); await p.page.evaluate(async () => { for (let i = 0; i < 30; i++) await window.__mhStep.frame(1000 / 60); });
      const r = await p.page.evaluate(measure), name = `${diff}・${view}`; check(`${name}: 道が動く月蝕の画面を測っている`, !!r && r.move, r ? r.size.join('x') : '演奏の箱が無い'); if (!r) continue;
      const total = Math.round(r.list.reduce((a, x) => a + x.mb, 0)), top = r.list.slice(0, 12).map((x) => `${x.name} ${x.mb}MB(${x.why})`).join(' / ');
      check(`${name}: 画面の面の見積もりが ${limit}MB まで`, total <= limit, `${total}MB: ${top}`);
      const mask = r.list.filter((x) => x.why === 'マスク' && x.mb > 7); check(`${name}: 画面いっぱいのマスクが、動かす箱に直に付いていない`, !mask.length, mask.map((x) => x.name).join(' / '));
      check(`${name}: 背景の後ろに隠れる物が無い`, !r.under.length, r.under.join(' / '));
      if (diff === 'SINGULARITY') check(`${name}: 吊りジャケットが、演奏の箱の中にある(隠れていないかを見る相手)`, r.hung);
      // 仕切りの間の線は、道の絵(SVG)の中に描く。別の箱に戻すと、画面いっぱいの面が1枚増える
      const half = await p.page.evaluate(() => { const a = document.querySelector('[data-rhythm-play-area]'), box = a.querySelector('[data-rhythm-sublane-lines]'), l = [...a.querySelectorAll('[data-rhythm-lane-svg] [data-lane-half]')]; return { lines: l.length, want: RHYTHM_LANE_COUNT, box: box ? getComputedStyle(box).display : 'none' }; });
      check(`${name}: 仕切りの間の線が、道の絵の中にある(別の面を使わない)`, half.lines === half.want && half.box === 'none', JSON.stringify(half));
      const back = r.list.filter((x) => x.why === '負の重なり順'); check(`${name}: 背景が、演奏の箱を二重の面にしていない`, !back.length, back.map((x) => x.name).join(' / '));
    } finally { await p.browser.close(); }
  }
  // ライフ0の赤いふち。小さな絵(img)を引き伸ばす(img は、枠や地の色が付いていなければ面を持たない)。濃さは、前の4本のグラデーション(左右 15%・上下 13%)と同じ
  { const p = await S.openPlay({ song: 'kiki_issen', diff: 'EASY', view: '縦', from: 1000, lead: 300, raster: false, step: true, dpr: 1, root: ROOT, settings: { autoEffectDown: false } });
    try { const v = await p.page.evaluate(async () => { const im = new Image(); im.src = rhythmDownVignetteUrl(); await im.decode(); const c = document.createElement('canvas'), W = c.width = 400, H = c.height = 800, x = c.getContext('2d'); x.imageSmoothingQuality = 'low'; x.drawImage(im, 0, 0, W, H); const d = x.getImageData(0, 0, W, H).data; let worst = 0;
      const ramp = (at, len, a) => a * Math.max(0, 1 - at / len); for (let y = 1; y < H - 1; y += 7) for (let q = 1; q < W - 1; q += 5) { const u = (q + .5) / W, w = (y + .5) / H; let t = 1; for (const a of [ramp(u, .15, .45), ramp(1 - u, .15, .45), ramp(w, .13, .34), ramp(1 - w, .13, .34)]) t *= 1 - a; worst = Math.max(worst, Math.abs(d[(y * W + q) * 4 + 3] - (1 - t) * 255)); }
      const probe = document.createElement('img'); probe.setAttribute('data-rhythm-down-vignette', ''); document.body.append(probe); const s = getComputedStyle(probe), out = { size: im.naturalWidth + 'x' + im.naturalHeight, small: im.naturalWidth * im.naturalHeight <= 65536, worst: Math.round(worst * 10) / 10, plain: s.backgroundImage === 'none' && s.backgroundColor === 'rgba(0, 0, 0, 0)' && s.boxShadow === 'none' && s.borderTopWidth === '0px', anim: s.animationName }; probe.remove(); return out; });
      check('ライフ0の赤いふち: 小さな絵で、濃さが前のグラデーションと同じ(255段のうち 4段まで)', v.small && v.worst <= 4, JSON.stringify(v)); check('ライフ0の赤いふち: 絵に地の色や枠が無い(付けると、画面いっぱいの面を持つ)・明滅は同じ', v.plain && v.anim === 'mhRhythmDownVignette', JSON.stringify(v));
    } finally { await p.browser.close(); } }
  console.log(failed ? `${failed} 件 NG` : 'すべて OK'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('NG: 測れなかった', String(e.message || e).split('\n')[0]); process.exit(1); });
