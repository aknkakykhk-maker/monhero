#!/usr/bin/env node
// モンサク: 育成ホームとトレーニングを置いておく間、動く体の外側で影を毎コマぼかし直していないか(社長「モンサクもそうだったけど」・2027-01-02)。先に node tools/build.js
//   羽やしっぽが別々に動く種族(MONSTER_IDLE_RIGS の parts がある子)は、重ねた全体に影をかけるので、ここでは見ない。測った数字: docs/progress/beat-quest-heat-0102/README.md
'use strict';
const { open } = require('./monsuc-perf-run.js'), { blurred } = require('../mode/lib/heat-look.js');
(async () => {
  let bad = 0; const must = (ok, text) => { if (!ok) bad++; console.log(`${ok ? 'OK' : 'NG'}: ${text}`); }, t = await open({ throttle: 1, dsf: 1, species: 'Mocchi' }), { p } = t;
  const press = async (re) => { await p.waitForFunction((r) => [...document.querySelectorAll('.msx button')].some((x) => new RegExp(r).test((x.innerText || '').trim()) && !x.disabled), re, { timeout: 15000 }); await p.evaluate((r) => { [...document.querySelectorAll('.msx button')].filter((x) => new RegExp(r).test((x.innerText || '').trim()) && !x.disabled).pop().click(); }, re); };
  try {
    for (const [what, re] of [['育成ホーム', '続きから'], ['トレーニングを選ぶ画面', '^トレーニング']]) {
      await press(re); await p.waitForFunction(() => document.querySelector('.msx .msxfx-tint img') && [...document.querySelectorAll('.msx .mon-idle')].some((e) => e.getAnimations().length), null, { timeout: 15000 }); await p.waitForTimeout(700);
      const l = await p.evaluate(blurred, '.msx'); must(!l.length, `${what}: 動く体に、影を毎コマかけ直す形が無い${l.length ? `\n   ${l.join('\n   ')}` : ''}`);
      must(await p.evaluate(() => /drop-shadow/.test(getComputedStyle(document.querySelector('.msx .msxfx-tint')).filter)), `${what}: 体の影は付いている`);
    }
    must(!t.errors.length, `画面のエラーが無い ${t.errors.join(' / ').slice(0, 200)}`);
  } catch (e) { must(false, String(e).slice(0, 300)); } await t.close(); console.log(bad ? `NG ${bad}件` : 'すべて OK'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`NG: ${String(e).slice(0, 300)}`); process.exit(1); });
