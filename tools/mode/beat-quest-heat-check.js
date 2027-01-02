#!/usr/bin/env node
// ビートクエスト: 置いておくだけで熱くなる形が戻っていないか(社長「全体的に熱持ちやすい」・2027-01-02)。先に node tools/build.js
//   1. 戦いで技を選ぶ間・敵の番・地図で、止まらない動きの絵(とその外側)に影やぼかしがかかっていない
//      ゆっくりした動きは1つの時計が毎秒30回でまとめて進め、動く背景は見える所だけの大きさ(docs/progress/beat-quest-calm-0102/README.md)
//   2. お話の間、裏に隠れた画面の動きが止まっている。閉じると、また動く
//   測った数字と測り方: docs/progress/beat-quest-heat-0102/README.md
'use strict';
const { blurred, behind } = require('./lib/heat-look.js');
require('./lib/beat-quest-battle-page')(async ({ page, must, ev, has, fresh, until, coach }) => {
  const look = async (what, root) => { const l = await ev(blurred, root); must(!l.length, `${what}: 動く絵に、影やぼかしを毎コマかけ直す形が無い${l.length ? `\n   ${l.join('\n   ')}` : ''}`); };
  await page.waitForSelector('.road-sign.open', { timeout: 15000 }); await look('地図', '[data-beat-quest-map]');
  const sign = () => ev(() => { const e = document.querySelector('.road-sign.open'), a = e && e.getAnimations()[0]; return a ? a.playState : '無い'; }); must(await sign() === 'running', '地図の、次の話の札が動いている');
  await ev(() => { void window.mhBeatQuestPlayStory(beatQuestStoryIdOf(5, 'start')); }); await page.waitForSelector('[data-event-story]', { timeout: 15000 }); await page.waitForTimeout(600);
  const back = await ev(behind, '[data-event-story]'); must(!back.length, `お話の間、裏に隠れた画面は止まっている${back.length ? `\n   ${back.join('\n   ')}` : ''}`);
  for (let i = 0; i < 60 && await has('[data-event-story]'); i++) { await ev(() => { const e = document.querySelector('[data-event-story]'); if (e) ([...e.querySelectorAll('button')].find((x) => /^スキップ/.test(x.innerText.trim())) || e).click(); }); await page.waitForTimeout(150); }
  await page.waitForTimeout(400); must(await sign() === 'running', 'お話を閉じると、地図の札がまた動く');
  const ready = async (who) => { await until(who); for (let i = 0; i < 6; i++) { await coach(); await page.waitForTimeout(120); } await page.waitForFunction(() => document.querySelectorAll('.bqp-allies .bqbr').length === 3 && [...document.querySelectorAll('.bqp-field img')].every((x) => x.complete), null, { timeout: 20000 }); await page.waitForTimeout(500); };
  await fresh(5); await ready('ally'); await look('戦い(技を選ぶ間)', '[data-beat-quest-battle]');
  // ゆっくりした動きは、1つの時計(39-beat-quest-calm.jsx)がまとめて進める。1つでも外れて自分で走ると、画面全体を毎秒60回重ね直す形に戻る
  const calm = () => ev(async (ms) => { const pick = () => document.getAnimations().filter((a) => a.effect.target.closest('[data-beat-quest-battle]') && a.effect.getComputedTiming().iterations === Infinity), was = new Map(pick().map((a) => [a, a.currentTime])), seen = new Set(), t0 = performance.now(); while (performance.now() - t0 < ms) { await new Promise((ok) => setTimeout(ok, 4)); seen.add([...was.keys()].map((a) => Math.round(a.currentTime)).join()); } const sec = (performance.now() - t0) / 1000; return pick().filter((a) => was.has(a)).map((a) => ({ n: a.animationName, s: a.playState, v: (a.currentTime - was.get(a)) / sec / 1000, r: seen.size / sec })); }, 1500);
  await page.waitForFunction(() => document.getAnimations().some((a) => a.animationName === 'bqgoWait' && a.effect.getComputedTiming().progress !== null), null, { timeout: 15000 }); await page.waitForTimeout(300); // 決定ボタンの光は、4秒待ってから始まる
  const c = await calm(), names = (k) => c.filter((x) => x.n === k).length; must(names('bqBreath') === 4 && names('bqpSky') === 1 && names('bqpNear') === 1 && names('bqgoWait') === 1 && c.every((x) => x.v > 0.7 && x.v < 1.3), `敵と味方3体の息づかい・背景の空と手前・決定ボタンの光が、元の速さで動いている ${JSON.stringify(c)}`);
  must(c.every((x) => x.s === 'paused' && x.r <= 36), `待っている間の動きは、1つの時計が毎秒30回でまとめて進めている(${c.filter((x) => x.s !== 'paused').map((x) => x.n).join('・') || `毎秒${c.length ? Math.round(c[0].r) : 0}回`})`);
  const layer = await ev(() => { const f = document.querySelector('.bqp-field').getBoundingClientRect(); return [...document.querySelectorAll('.bqp-bg i')].reduce((m, e) => { const r = e.getBoundingClientRect(); return m + r.width * r.height; }, 0) / (f.width * f.height); }); must(layer < 1.3, `動く背景2枚は、透けて見えない所を持たない大きさ(戦場の ${layer.toFixed(2)} 倍)`);
  // EX のゲージが3体とも満タンの時と、撃つ板を開いた時も、同じ時計で進める(docs/progress/beat-quest-ex-2027-01-02/README.md)
  await ev(() => BEAT_QUEST_STORE.update((s) => { const b = JSON.parse(JSON.stringify(s.battle)); b.members.forEach((m) => Object.assign(m, { x: 100, xq: 0.96 })); return { battle: b }; })); await page.waitForFunction(() => document.querySelectorAll('.bqx-g.full .flow').length === 3, null, { timeout: 15000 }); await page.waitForTimeout(2600);
  const ex = async (what, n) => { await look(what, '[data-beat-quest-battle]'); const l = await calm(), out = l.filter((x) => x.s !== 'paused' || x.r > 36); must(l.filter((x) => x.n === 'bqxFlow').length === 3 && l.length >= n && !out.length, `${what}: 止まらない動き${l.length}個が、全部1つの時計で進んでいる ${out.map((x) => `${x.n} ${x.s} 毎秒${Math.round(x.r)}回`).join('・')}`); };
  await ex('EX が3体とも満タン', 10); for (const i of [0, 1, 2]) { await ev((k) => document.querySelectorAll('[data-beat-quest-mem]')[k].querySelector('[data-beat-quest-ex-pick]').click(), i); await page.waitForTimeout(900); } await ex('EX を撃つ板(3体)', 9); await ev(() => document.querySelector('[data-beat-quest-ex-cancel]').click()); await page.waitForTimeout(600);
  await ready('foe'); await look('戦い(敵の番)', '[data-beat-quest-battle]');
  // お話の印が付いている間に始まった戦いも、印が外れたら同じ時計で動く
  await ev(() => document.documentElement.setAttribute('data-mh-story', '')); await fresh(5); await page.waitForSelector('.bqp-allies .bqbr', { timeout: 15000 }); await page.waitForTimeout(800); const held = await calm();
  await ev(() => document.documentElement.removeAttribute('data-mh-story')); await ready('ally'); const freed = (await calm()).filter((x) => x.n !== 'bqgoWait');
  must(held.filter((x) => x.n === 'bqBreath').length === 4 && held.every((x) => Math.abs(x.v) < 0.05), `お話の印の間は、戦いの動きが止まっている ${JSON.stringify(held.map((x) => [x.n, x.v]))}`);
  must(freed.filter((x) => x.n === 'bqBreath').length === 4 && freed.every((x) => x.s === 'paused' && x.v > 0.7 && x.v < 1.3), `お話の印の間に始まった戦いも、印が外れると1つの時計で動く ${JSON.stringify(freed.map((x) => [x.n, x.s, x.v]))}`);
  // 技の演出: 不透明な幕が覆っている間だけ裏を描かない。幕が薄くなる時には、もう戻っている。覆っている間は、裏の動きの時計も止まる
  const veil = async (late) => {
    await until('ally'); for (let i = 0; i < 6; i++) { await coach(); await page.waitForTimeout(120); }
    await ev((late) => { const R = window.__cover = []; const f = () => { const e = [...document.querySelectorAll('.mhqs')].pop(), b = document.querySelector('.bqp-field'), a = document.getAnimations().find((x) => x.animationName === 'bqpSky'); if (b) R.push([e ? +getComputedStyle(e).opacity : 0, getComputedStyle(b).visibility, a ? Math.round(a.currentTime) : -1]); window.__coverId = requestAnimationFrame(f); }; f();
      // late 'timer' … タイマーだけが0.6秒遅れる / 'stall' … 幕が薄くなる頃に、画面ごと0.6秒固まる
      const S = window.__late = { st: window.setTimeout, on: late }; if (late === 'timer') window.setTimeout = (g, ms, ...a) => S.st.call(window, g, ms > 900 ? ms + 600 : ms, ...a);
      if (late === 'stall') { const w = () => { const e = document.querySelector('.mhqs[data-bq-full]'); if (!e) { requestAnimationFrame(w); return; } S.st.call(window, () => { const t = performance.now(); while (performance.now() - t < 600); }, Math.max(0, window.__coverMs - 120)); }; w(); }
      const k = new MutationObserver(() => { const on = !!document.querySelector('.mhqs[data-bq-full]'); if (on && !S.t0) S.t0 = performance.now(); if (!on && S.t0 && !S.ms) S.ms = performance.now() - S.t0; }); k.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-bq-full'] }); S.k = k; }, late);
    await ev(async () => { const b = BEAT_QUEST_STORE.get().battle, now = beatQuestTurnNow(b); await beatQuestTurnDone({ judgments: { MARVELOUS: 36, MISS: 4 }, fullCombo: false, cleared: true, precise: 36, maxCombo: 36 }, { turn: true, techId: b.members[now.i].techs[0] }); });
    await page.waitForSelector('.mhqs[data-bq-full]', { timeout: 20000 }); await page.waitForFunction(() => !document.querySelector('.mhqs'), null, { timeout: 20000 }); await page.waitForTimeout(300);
    return ev(() => { cancelAnimationFrame(window.__coverId); const S = window.__late; window.setTimeout = S.st; S.k.disconnect(); if (!S.on) window.__coverMs = S.ms; return window.__cover; });
  };
  for (const [late, what] of [['', ''], ['timer', '(タイマーが0.6秒遅れた時)'], ['stall', '(画面が0.6秒固まった時)']]) {
    const cov = await veil(late), dark = cov.filter((x) => x[1] === 'hidden');
    must(dark.length > 5 && dark.every((x) => x[0] === 1) && cov[cov.length - 1][1] === 'visible', `技の演出の幕が覆っている間だけ、裏の戦いの画面を描かない${what}(${dark.length}コマ・幕の濃さ ${Math.min(...dark.map((x) => x[0]))}〜)`);
    if (!late) { const t = dark.slice(3).map((x) => x[2]); must(t.length > 3 && t[0] >= 0 && t.every((x) => x === t[0]), `幕が覆っている間は、裏の動きの時計も止まっている(${t[0]}〜${t[t.length - 1]})`); }
  }
  // 山場の敵: 動く人形に替わった後、見えない元の絵の動きが残っていない
  await ev(() => BEAT_QUEST_STORE.update((x) => { const b = x.battle, n = beatQuestTurnStart({ party: x.party, boss: beatQuestStoryBossOf(10), tier: 2, equip: beatQuestEquipOf(x, true), progression: true, ch: 1 }); return { battle: { ...n, armed: true, run: { ...b.run, step: b.run.foes.length - 1, story: 10 } } }; }));
  await page.waitForSelector('.bqfl.rock', { timeout: 20000 }); const live = await page.waitForSelector('.bqfl.rock.live', { timeout: 15000 }).then(() => true, () => false);
  if (!live) console.log('SKIP: この機械では、山場の敵の人形が出ない(WebGL なし)'); else { await until('ally'); await page.waitForTimeout(600); const lost = await ev(() => document.getAnimations().filter((a) => { const t = a.effect.target; return a.playState === 'running' && a.effect.getComputedTiming().iterations === Infinity && t.closest('.bqp-field') && !t.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true }); }).map((a) => a.animationName)); must(!lost.length, `山場の敵: 見えない絵の動きが残っていない${lost.length ? `(${lost.join('・')})` : ''}`);
    // 人形は、背景と同じ時計の同じ回で描く。自分の時計で描くと、画面を重ね直す回数が足し算になる
    const beat = await ev(async () => { const c = document.querySelector('.bqfl .puppet'), gl = c.getContext('webgl'), P = Animation.prototype, d = Object.getOwnPropertyDescriptor(P, 'currentTime'), r = { all: 0, same: 0 }; let on = false, seen = false;
      Object.defineProperty(P, 'currentTime', { ...d, set(v) { on = true; seen = false; queueMicrotask(() => { on = false; }); d.set.call(this, v); } }); const o = gl.drawElements; gl.drawElements = function (...a) { r.all++; if (on && !seen) { r.same++; seen = true; } return o.apply(this, a); };
      await new Promise((ok) => setTimeout(ok, 1500)); delete gl.drawElements; Object.defineProperty(P, 'currentTime', d); return r; });
    must(beat.all > 8 && beat.same === beat.all, `山場の敵の人形は、背景と同じ時計で描いている(${beat.all}回のうち ${beat.same}回)`); }
});
