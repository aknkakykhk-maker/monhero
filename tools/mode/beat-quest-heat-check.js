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
});
