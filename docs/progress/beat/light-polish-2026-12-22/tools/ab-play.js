// 版どうしを同時に開き、曲を1コマずつ進めながら、短く交互に回して重さを比べる(0.1ms ほどの差を見たいとき)
//   node docs/progress/beat/light-polish-2026-12-22/tools/ab-play.js --who now=/前の版の写し,new,on [--song almagest] [--from 33500] [--frames 1200] [--view 縦|横] [--quarter 4]
//   版は 名前=フォルダ[:印]。フォルダを省くと今の作業ツリー。印は mh_rhythm_light_v1 に入れる値(on・hit・scene・off)で、名前がその値ならそのまま印になる
//   前の版の写しは、ビルドした monster-hero を tools/out/<名前>/monster-hero に置く(絵と音源は元へのつなぎでよい)
//   出すのは 計算(コマの合図の中)・見た目の計算(style と layout)・塗り(readPixels で待った時間)と、1つめの版との差(± は標準誤差)
// ★順番は毎回くじ引き・版を替えるたびに待つ・上下1割を除いた平均、の3つを外さない(理由は README「測るときにつまずいた所」)
'use strict';
const path = require('path'), G = path.join(__dirname, '../../../../..'), S = require(path.join(G, 'tools/mode/lib/rhythm-play-session.js'));
const arg = (n, d = '') => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const FROM = +arg('from', 33500), NN = +arg('n', 24), GAP = +arg('gap', 333), ROUND = +arg('round', 8), REP = +arg('rep', 5), SONG = arg('song', 'almagest'), VIEW = arg('view', '縦');
const WHO = arg('who', 'cur,on').split(',').map(w => { const [n, rest] = w.split('='); if (rest) { const [root, mark = ''] = rest.split(':'); return { n, root, mark }; } return { n, root: G, mark: ['on', 'hit', 'scene', 'off'].includes(n) ? n : '' }; });
const med = a => { const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; }, mean = a => a.reduce((x, y) => x + y, 0) / a.length, se = a => { const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / Math.max(1, a.length - 1) / a.length); };
(async () => {
  for (const w of WHO) { w.p = await S.openPlay({ song: SONG, diff: 'HELL', from: FROM, lead: 900, view: VIEW, raster: true, step: true, dpr: 2, settings: { autoEffectDown: false, noteSpeed: +arg('speed', 9.5), luckyRush: false, ...JSON.parse(arg('settings', '{}')) }, root: w.root, storage: w.mark ? { mh_rhythm_light_v1: w.mark } : {} });
    await w.p.page.evaluate(async ({ ms, seen }) => { const V = window.__mhStep, cv = document.querySelector('[data-rhythm-note-canvas]'), gl = cv.getContext('webgl'), px = new Uint8Array(4), R = V.real; await V.start(ms); let g = 0, s = 0; V.after = () => { let t = R.now(); document.documentElement.getBoundingClientRect(); s = R.now() - t; if (seen) { t = R.now(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); g = R.now() - t; } };
      window.__run = async n => { let j = 0, a = 0, b = 0, top = 0; for (let i = 0; i < n; i++) { const v = await V.frame(1000 / 60); j += v; a += s; b += g; if (v > top) top = v; } return [j / n, a / n, b / n, top]; }; await window.__run(60); }, { ms: FROM, seen: arg('gpu', '1') === '1' }); w.j = []; w.s = []; w.g = []; w.t = []; }
  const BLOCK = +arg('block', 12), N = Math.round(+arg('frames', 900) / BLOCK);
  // 順番は毎回くじ引き(いつも同じ版の直後だと、前の版の後片付けが重なって偏る)。版を替えるたびに少し待つ
  let seed = 7; const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296, shuffle = a => { const o = a.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; }, rest = () => new Promise(r => setTimeout(r, +arg('rest', 40)));
  for (let k = 0; k < N; k++) for (const w of shuffle(WHO)) { await rest(); const [j, s, g, top] = await w.p.page.evaluate(n => window.__run(n), BLOCK); w.j.push(j); w.s.push(s); w.g.push(g); w.t.push(top); }
  console.log(`${SONG} HELL ${VIEW} ${FROM}ms から ${N * BLOCK}コマ(同時に開き、${BLOCK}コマずつ交互に・動かしながら)`); const b = WHO[0], cut = a => { const s = a.slice().sort((x, y) => x - y), n = Math.floor(s.length * .1); return mean(s.slice(n, s.length - n)); };
  const show = (w, k) => { const d = w[k].map((v, i) => v - b[k][i]); return cut(w[k]).toFixed(3) + 'ms' + (w === b ? '' : ` (差 ${cut(d) >= 0 ? '+' : ''}${cut(d).toFixed(3)} ±${se(d).toFixed(3)})`); };
  for (const w of WHO) { console.log(w.n.padEnd(6), '計算', show(w, 'j'), ' 見た目の計算', show(w, 's'), ' 塗り', show(w, 'g')); await w.p.browser.close(); }
  const Q = +arg('quarter', 0); if (Q) for (const w of WHO.slice(1)) { const d = w.j.map((v, i) => v + w.s[i] - b.j[i] - b.s[i]), n = Math.floor(d.length / Q); console.log('  ' + w.n + ' 計算+見た目の計算の差を ' + Q + 'つに分けて:', Array.from({ length: Q }, (_, i) => { const x = d.slice(i * n, (i + 1) * n); return (mean(x) >= 0 ? '+' : '') + mean(x).toFixed(3) + '±' + se(x).toFixed(3); }).join('  ')); }
})().catch(e => { console.error('NG', e); process.exit(1); });
