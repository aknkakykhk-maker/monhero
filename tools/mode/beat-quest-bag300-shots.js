#!/usr/bin/env node
// ビートクエストの持ち物をたくさん持った時の画面(全部・武器・防具・まとめて分解・戦利品でいっぱい)を撮り、開く速さを測る。保存は撮るブラウザの中だけ。
//   node tools/mode/beat-quest-bag300-shots.js --gear 300 --arms 300 --shots <フォルダ> [--size 390x844] [--cpu 4]   … 先に node tools/build.js
'use strict';
require('./lib/beat-quest-battle-page')(async ({ page, must, ev, wait, click, shot, argOf }) => {
  const G = Number(argOf('--gear', 300)), A = Number(argOf('--arms', 300));
  await ev(([g, a]) => {
    const names = beatQuestGcList('armor').concat(beatQuestGcList('acc')), R = ['N', 'N', 'U', 'N', 'U', 'R', 'N', 'U', 'N', 'L'];
    const gear = Array.from({ length: g }, (_, i) => { const r = R[(i * 7) % 10]; return { ...beatQuestGcMake(names[(i * 5) % names.length], r, 1 + (i % 4), `bqa-t${String(i).padStart(4, '0')}`, () => 0.5), from: 'quest', ...(i % 23 === 0 ? { plus: 3 } : {}) }; });
    const plan = beatGearArmorPlan({ gear: { items: gear, mats: { shard: 500, stone: 5, soul: 5, keeper: 5 } }, loadout: {}, codex: {} }, BEAT_GEAR_ARMOR_EMPTY, 'seed-1', '');
    const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)), P = 'mh_beat_quest_open_', forms = BEAT_QUEST_WEAPON_FORMS.map((f) => f.id).filter((f) => beatQuestTrialFormOk(f));
    put(P + 'bag_v2', plan.gear); put(P + 'bag_armor_v2', plan.final);
    put(P + 'weapons_v3', { v: 3, items: Array.from({ length: a }, (_, i) => ({ uid: `a${i}`, form: forms[(i * 3) % forms.length], rarity: R[(i * 3) % 10], tier: 1 + (i % 4), plus: i % 17 === 0 ? 4 : 0, dup: 0, ...(R[(i * 3) % 10] === 'L' ? { lock: true } : {}) })) });
    put(P + 'wield_v3', { Mocchi: ['a0', 'a1', null, null], Tiger: ['a2', null, null, null], Suezo: ['a3', null, null, null] });
    put(P + 'ui_v2', { sort: 'new', seen: [...gear.map((x) => x.uid), ...Array.from({ length: a }, (_, i) => `a${i}`)].slice(0, -4) });
  }, [G, A]);
  await ev(() => BEAT_QUEST_STORE.load());
  await ev(() => BEAT_QUEST_STORE.update((s) => ({ gear: s.gear }))); // 本体の形で書き直す(袋に入りきらない品は、周回の記録へ分かれる)
  // 押してから次の絵が出るまで(2コマ)。続けて止まった一番長い時間も見る
  const time = (sel) => ev((s) => new Promise((done) => { const x = document.querySelector(s); if (!x) return done(-1); const t = performance.now(); x.click(); requestAnimationFrame(() => requestAnimationFrame(() => done(Math.round(performance.now() - t)))); }), sel);
  const rest = () => page.waitForTimeout(700);
  // 地図から入口へ戻り、「装備」を開く
  await click('[data-beat-quest-map] .mh-screen-head > button[aria-label]'); await wait('[data-rhythm-hub-gear]:not(:disabled)'); await rest();
  await click('[data-rhythm-hub-gear]'); await wait(':is([data-beat-quest-gear=loadout],[data-beat-quest-gear=board])'); await rest();
  const ms = {}; ms['持ち物を開く'] = await time('[data-beat-quest-gear-inv-open]'); await wait('[data-beat-quest-gear="inv"]'); await rest();
  const tab = (i) => `[data-beat-quest-gear-tabs] button:nth-child(${i})`;
  await shot('1-zenbu'); ms['武器の札'] = await time(tab(2)); await rest(); await shot('2-buki'); ms['防具の札'] = await time(tab(3)); await rest(); await shot('3-bougu'); ms['全部の札'] = await time(tab(1)); await rest();
  // 下まで送ると、全部の品が並ぶ
  for (let i = 0, was = -1; i < 40; i++) { const n = await ev(() => { const l = document.querySelector('.mhqg-list'); l.scrollTop = l.scrollHeight; return document.querySelectorAll('.mhqg-list .mhqg-tile').length; }); if (n === was && n >= G + A) break; was = n; await page.waitForTimeout(120); }
  const all = await ev(() => document.querySelectorAll('.mhqg-list .mhqg-tile').length); must(all === G + A, `下まで送ると全部並ぶ ${all}/${G + A}`); await shot('8-shita');
  for (let i = 1; await ev((n) => !!document.querySelectorAll('[data-beat-quest-gear-sort] button')[n], i); i++) { ms[`並べ替え${i}`] = await time(`[data-beat-quest-gear-sort] button:nth-child(${i + 1})`); await rest(); await shot(`4-narabi${i}`); }
  ms['まとめて分解を開く'] = await time('[data-beat-quest-gear-salv-open]'); await rest(); await shot('5-bunkai');
  ms['レア以下'] = await time('[data-beat-quest-gear-salv-u]'); await rest(); await shot('6-bunkai-rare');
  must((await ev(() => document.querySelectorAll('.mhqg-tile .chk').length)) > 0, '選べている');
  console.log('速さ(ms) ' + JSON.stringify(ms) + ' 札の数 ' + await ev(() => document.querySelectorAll('.mhqg-tile').length) + ' 部品の数 ' + await ev(() => document.querySelectorAll('*').length));
  const before = await ev(() => [BEAT_QUEST_STORE.get().gear.items.length, BEAT_QUEST_STORE.get().arms.items.length]);
  // 保存の大きさ。分解のまとめ書きの途中で、いちばん大きくなった所も見る(字の数。端末の入れ物は、ふつう約520万字)
  await ev(() => { const sum = () => Object.entries(localStorage).reduce((n, [k, v]) => n + k.length + v.length, 0), set = Storage.prototype.setItem; window.SIZE = { before: sum(), peak: 0, bag: ['bag_v2', 'bag_armor_v2', 'weapons_v3'].map((k) => (localStorage.getItem('mh_beat_quest_open_' + k) || '').length) }; Storage.prototype.setItem = function (k, v) { set.call(this, k, v); SIZE.peak = Math.max(SIZE.peak, sum()); }; });
  ms['分解する'] = await time('[data-beat-quest-gear-salv-go]'); await page.waitForTimeout(1500); await shot('7-bunkai-go');
  console.log('保存の大きさ(字) ' + JSON.stringify(await ev(() => ({ ...SIZE, more: SIZE.peak - SIZE.before }))));
  console.log('分解 ' + JSON.stringify([before, await ev(() => [BEAT_QUEST_STORE.get().gear.items.length, BEAT_QUEST_STORE.get().arms.items.length])]));
});
