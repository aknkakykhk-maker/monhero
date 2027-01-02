#!/usr/bin/env node
// ビートクエスト: 置いておくだけで熱くなる形が戻っていないか(社長「全体的に熱持ちやすい」・2027-01-02)。先に node tools/build.js
//   1. 戦いで技を選ぶ間・敵の番・地図で、止まらない動きの絵(とその外側)に影やぼかしがかかっていない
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
  const n = await ev(() => document.getAnimations().filter((a) => a.animationName === 'bqBreath' && a.playState === 'running').length); must(n === 4, `敵と味方3体が、息づかいで動いている(${n}体)`);
  await ready('foe'); await look('戦い(敵の番)', '[data-beat-quest-battle]');
});
