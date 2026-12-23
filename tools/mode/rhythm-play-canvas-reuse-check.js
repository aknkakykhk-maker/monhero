#!/usr/bin/env node
// 演奏中に canvas を作っては捨てていないか・500コンボの虹色の数字を1コマでまとめて焼いていないかを確かめる(2026-12-23)。
//
//   node tools/mode/rhythm-play-canvas-reuse-check.js                       約25秒
//   node tools/mode/rhythm-play-canvas-reuse-check.js --root <写しの置き場>   前の版の配信物で動かす(落ちることを確かめるとき)
//
// 【なぜ要るか】
//   捨てた canvas は、ブラウザの大きなごみ集めが、1回の止まりの中で1枚ずつ始末する。演奏中にたまるほど、その1回が長くなる
//   (手元を4倍遅くした測り: 0枚 36ms → 200枚 99ms → 400枚 185ms)。
//   判定の字を板へ移した 12/06 の版は、「FAST 12ms」のように中身が変わるたびに canvas を作って捨てていた。「ずれの表示」を ms にした人だけ、
//   約330個叩くごとに 100〜150ms 止まっていた(その版を手元で動かすと、48秒で392枚・ごみ集め1回 147ms)。
//   もう1つ、500コンボで数字が虹色になる瞬間に、30字を1コマで焼いて canvas を123枚作っていた(4倍の遅さで 113ms)。
//   どちらも見た目は変わらないので、測らないと気づけない。資料: docs/progress/beat/small-text-gc-2026-12-23/README.md
// 【見る物】
//   ① ずれの ms を150種類出しても、canvas を新しく作らない。GPU の絵は、覚えておく枚数を超えたら自分で消す
//   ② 300コンボから500コンボへ進む間、1コマに焼く数字は1字まで。届いた瞬間には焼かない(4桁の1000コンボも同じ)
//   ③ 演奏をやめたら、置いていた小さい字の絵を全部消す
//   ④ 数え方が空振りしていない(いきなり500コンボにすると、1コマで30字焼くのが見える)
//   ⑤ いまの版のふだんの表示のまま、本物の演奏を10秒進めても、叩くたびに canvas を作らない
// ①〜④は判定の字を板(RHYTHM_STAGE_HUD)へ描く表示の話。演奏中の表示「刃」を公開した後の版では、その印を切にして開いて見る。「刃」の側は⑤で見る
// Playwright が無い環境では SKIP。
'use strict';
const path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const AT = process.argv.indexOf('--root'), SITE = AT > 0 ? process.argv[AT + 1] : undefined;
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

// ページの中: 作った canvas・GPU の絵の出し入れ・コンボの数字を焼く所が作ったグラデーションの数(虹色の数字1字につき1回)を数える
const COUNT = `(() => {
  const L = window.__reuse = { canvas: 0, made: 0, gone: 0, grad: 0, who: {} };
  const ce = Document.prototype.createElement;
  Document.prototype.createElement = function (t, ...a) {
    const el = ce.call(this, t, ...a);
    if (String(t).toLowerCase() === 'canvas') { L.canvas++; const w = String(new Error().stack).split('\\n').slice(2, 6).map(x => (x.match(/at (?:new )?([\\w$.]+)/) || [])[1] || '').join('<'); L.who[w] = (L.who[w] || 0) + 1; }
    return el;
  };
  const G = WebGLRenderingContext.prototype, c = G.createTexture, d = G.deleteTexture;
  G.createTexture = function () { L.made++; return c.call(this); };
  G.deleteTexture = function (t) { if (t) L.gone++; return d.call(this, t); };
  const P = CanvasRenderingContext2D.prototype, g = P.createLinearGradient;
  P.createLinearGradient = function (...a) { if (/bakeDigits|stepEarly/.test(new Error().stack)) L.grad++; return g.apply(this, a); };
})();`;

(async () => {
  try { require(path.join(ROOT, 'tools/node_modules/playwright')); } catch { try { require('playwright'); } catch { console.log('SKIP: playwright が無い'); process.exit(0); } }
  const { openPlay } = require('./lib/rhythm-play-session');
  const PLAY = { song: 'almagest', diff: 'HELL', view: '縦', from: 33000, lead: 700, raster: false, step: true, root: SITE, init: COUNT, settings: { laneStyle: 'ECLIPSE_STILL', timingDisplay: 'MS' } };
  { // ⑤ 印に触らず、ふだんの表示のまま
    const q = await openPlay(PLAY);
    try {
      await q.page.evaluate(() => window.__mhStep.start(33000));
      const r = await q.page.evaluate(async () => { const V = window.__mhStep, L = window.__reuse, run = window.__mhTestHooks.__mhPerfRun(), hits = () => Object.values(run.counts).reduce((a, b) => a + (Number(b) || 0), 0); for (let i = 0; i < 120; i++) await V.frame(1000 / 60); const c = L.canvas, h = hits(), w = { ...L.who }; for (let i = 0; i < 600; i++) await V.frame(1000 / 60); return { canvas: L.canvas - c, hits: hits() - h, who: Object.entries(L.who).filter(([k, v]) => v > (w[k] || 0)).map(([k, v]) => `${v - (w[k] || 0)}枚 ${k}`) }; });
      check('⑤ ふだんの表示のまま10秒演奏しても、叩くたびに canvas を作らない(10枚まで)', r.hits >= 60 && r.canvas <= 10 && !q.errors.length, `判定 ${r.hits}回・新しい canvas ${r.canvas}枚 ${r.who.slice(0, 3).join(' / ')}${q.errors.length ? ` エラー ${q.errors[0]}` : ''}`);
    } finally { await q.browser.close(); }
  }
  const p = await openPlay({ ...PLAY, flags: { RHYTHM_HUD_LOOK_RELEASE: false } });
  try {
    await p.page.evaluate(() => window.__mhStep.start(33000));
    const r = await p.page.evaluate(async () => {
      const V = window.__mhStep, L = window.__reuse, H = RHYTHM_STAGE_HUD, run = window.__mhTestHooks.__mhPerfRun(), out = {};
      const frame = () => V.frame(1000 / 60), snap = () => ({ ...L, who: { ...L.who } });
      // 本物のコンボの数字が出るまで叩かせてから、残りのノーツを済みにする(このあとの判定で書き換えられないように)
      const num = () => document.querySelector('[data-rhythm-combo]');
      for (let i = 0; i < 600 && !num(); i++) await frame();
      run.notes.forEach(n => { n.done = true; n._rhythmCanvasSettled = true; });
      for (let i = 0; i < 40; i++) await frame();
      out.active = RHYTHM_STAGE_HUD_DEBUG().active; out.real = !!num() && num().dataset.stageHud === '1';
      const text = document.querySelector('[data-rhythm-judgment-text]');
      // ① ずれの字を150種類
      let a = snap(), d0 = H.drawn;
      for (let i = 0; i < 150; i++) { H.judgment(text, false, 'GREAT', '', `${i % 2 ? 'FAST' : 'SLOW'} ${i + 1}ms`, i % 2 ? 'FAST' : 'SLOW'); await frame(); }
      let b = snap();
      out.small = { canvas: b.canvas - a.canvas, made: b.made - a.made, gone: b.gone - a.gone, drawn: H.drawn - d0, who: Object.entries(b.who).filter(([k, v]) => v > (a.who[k] || 0)).map(([k, v]) => `${v - (a.who[k] || 0)}枚 ${k}`) };
      // コンボの数を進める(本物の部品 RhythmHudCombo の writeNum と同じく、桁数ぶんの透明な字と数を渡す)
      const setCombo = async v => { const el = num(), text = '0'.repeat(String(v).length); if (el.textContent !== text) el.textContent = text; H.combo(el, v, rhythmComboTier(v)); await frame(); };
      const climb = async (from, to) => { let most = 0, sum = 0; const c0 = L.canvas; for (let v = from; v <= to; v++) { const g = L.grad; await setCombo(v); const n = L.grad - g; most = Math.max(most, n); sum += n; } return { most, sum, canvas: L.canvas - c0 }; };
      await setCombo(120);
      out.c500 = await climb(296, 505); out.tier = RHYTHM_STAGE_HUD_DEBUG().tier;
      out.c1000 = await climb(796, 1005);
      // ④ 先に焼く間を与えずに500コンボへ(幅を変えて、前に焼いた物を使えなくする)
      num().parentElement.style.minWidth = '131px'; H.dirty(); await setCombo(130); { const g = L.grad; await setCombo(500); await setCombo(501); out.jump = L.grad - g; }
      // ③ やめる
      a = snap(); H.stop(); b = snap(); out.stop = { gone: b.gone - a.gone };
      return out;
    });
    check('判定の字を板へ描く道が動いている(本物のコンボの数字で確かめる)', r.active === true && r.real && r.small.drawn >= 100, `描いた回数 ${r.small.drawn}`);
    check('① ずれの ms を150種類出しても、canvas を新しく作らない(焼く台1枚まで)', r.small.canvas <= 1, `${r.small.canvas}枚 ${r.small.who.join(' / ')}`);
    check('① 字ごとに GPU の絵を置き、覚えておく枚数(96)を超えたら自分で消す', r.small.made >= 140 && r.small.made - r.small.gone <= 98, `置いた ${r.small.made}・消した ${r.small.gone}`);
    check('② 300 → 500コンボ: 1コマに焼く虹色の数字は1字まで', r.tier === 7 && r.c500.most <= 1 && r.c500.sum === 30, `1コマの最大 ${r.c500.most}字・合計 ${r.c500.sum}字・新しい canvas ${r.c500.canvas}枚`);
    check('② 800 → 1000コンボ: 1コマに焼く虹色の数字は1字まで', r.c1000.most <= 1 && r.c1000.sum === 40, `1コマの最大 ${r.c1000.most}字・合計 ${r.c1000.sum}字`);
    check('② 下書きの canvas を使い回している(500コンボまでに新しく作るのは3枚まで)', r.c500.canvas <= 3, `${r.c500.canvas}枚`);
    check('③ 演奏をやめたら、小さい字の絵を全部消す', r.stop.gone >= 90, `消した ${r.stop.gone}`);
    check('④ いきなり500コンボにすると、まとめて焼くのが見える(空振りしていない)', r.jump >= 30, `${r.jump}字`);
    check('ページでエラーが出ていない', p.errors.length === 0, p.errors.slice(0, 2).join(' / '));
  } finally { await p.browser.close(); }
  console.log(failed ? `✗ ${failed}件` : '✓ 演奏中に canvas を作って捨てない: OK'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error('✗ 検査を回せなかった:', e && e.stack || e); process.exit(1); });
