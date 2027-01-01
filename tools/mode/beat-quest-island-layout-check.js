#!/usr/bin/env node
// 第3章の山場で、次の攻撃・ダメージ予測・行動の順・仕掛けの目印が重ならず、画面に収まることを実際の画面で測る。
// node tools/mode/beat-quest-island-layout-check.js  先に node tools/build.js。SHOT_DIR=<フォルダ> で写真も残す
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const { openQuest } = require('./beat-quest-port-browser');

// 1場面を組んで画面に置く。round … ラウンド / foe … 敵の番 / hp … 敵の残りの割合 / lap … 4戦の周回で長い名前と弱体つき
function draw({ ep, round = 1, foe = false, hp = 1, lap = false, legend = false, loose = false, best = false }) {
  window.__bqIsland?.root.unmount(); window.__bqIsland?.slot.remove();
  const slot = document.createElement('div');
  slot.style.cssText = 'position:fixed;inset:0;z-index:100000;isolation:isolate';
  document.body.append(slot);
  const root = ReactDOM.createRoot(slot), noop = () => {}, state = BEAT_QUEST_STORE.get();
  window.__bqIsland = { root, slot };
  const members = ['Mocchi', 'Tiger', 'Suezo'].map((sp) => ({ sp, exp: 10421 })), party = { members, bank: {}, techs: {} }, seed = 7667;
  const list = Array.from({ length: 20 }, (_, i) => beatQuestArmGiftsOf(i + 1).map((v) => [i + 1, v])).flat();
  const gift = beatQuestArmGiftGive({ ...state, party, arms: beatQuestNormalizeArms({ items: [] }), armWield: {} }, list, 20);
  if (legend) {
    const w = { uid: 'legend30', ...beatQuestPortArm(30), plus: 0, dup: 0 };
    gift.arms = { ...gift.arms, items: [...gift.arms.items, w] };
    gift.armWield = beatQuestArmEquip(gift.armWield, gift.arms, 'Mocchi', 0, w.uid);
  }
  const equip = { arms: gift.arms, armWield: gift.armWield, armSlots: 4, gear: { items: [] }, loadout: {} };
  const foes = beatQuestRunPlan({ party, boss: beatQuestStoryBossOf(ep), seed });
  const b = beatQuestTurnStart({ party, boss: foes[2], tier: 2, equip, progression: true, ch: 3 });
  b.run = { step: lap ? 3 : 2, foes: lap ? [foes[0], ...foes] : foes, exp: 0, bossDealt: 0, ended: false, gained: 0, seed, story: ep, ch: 3, lap };
  b.round = round; b.foe.hp = Math.max(1, Math.round(b.foe.hpMax * hp)); b.members[1].x = 100;
  if (loose) b.foe.port.loose = true;
  if (best) b.foe.port.next = 2; // 決め技の予告(合図の札と、体の後ろの幕も出る)
  if (best && ep === 30) b.foe.port.left = 3;
  beatQuestIslandSync(b);
  if (legend) b.members[0].gravity = 1;
  if (lap) { b.members[0].name = 'クリスマスピクシー'; b.foe.xd = { taken: { v: 0.25, t: 2 }, atkDown: { v: 0.1, t: 2 } }; }
  const allies = b.queue.filter((u) => u.who === 'ally');
  b.queue = foe ? [{ who: 'foe', i: 0 }, ...allies] : [...allies, { who: 'foe', i: 0 }];
  BEAT_QUEST_BOSS_SEEN.key = [seed, b.run.step, 0].join('|');
  ReactDOM.flushSync(() => root.render(React.createElement(BeatQuestBattle, { key: JSON.stringify([ep, round, foe, hp, lap, legend, best, loose]), st: { ...state, ...gift, party, battle: b }, onBack: noop, onPlay: noop })));
}
async function measure({ ep, foe }) {
  await document.fonts.ready;
  const frame = () => new Promise((done) => requestAnimationFrame(done));
  await frame(); await frame();
  const { slot } = window.__bqIsland, fail = [], q = (s) => slot.querySelector(s);
  for (const a of slot.getAnimations({ subtree: true })) if (a.animationName === 'bqpPop') a.finish();
  const need = ['[data-port-boss="' + ep + '"]', '[data-beat-quest-foe-stage="' + ep + '"]', '.bqpt-cue', '.bqp-order', ...(foe ? ['[data-beat-quest-guard-pick]', '[data-beat-quest-hurt]'] : ['.bqp-pred', '.bqp-next'])];
  for (const s of need) if (!q(s)?.getBoundingClientRect().height) fail.push('表示なし ' + s);
  const cue = q('.bqpt-cue');
  if (cue) for (const x of cue.children) if (x.scrollWidth > cue.parentElement.getBoundingClientRect().width + 1) fail.push('仕掛けの字がはみ出す ' + x.innerText);
  const back = slot.querySelector('.bqv-mast button')?.getBoundingClientRect(), c = cue?.getBoundingClientRect();
  if (back && c && c.left < back.right - 1) fail.push('仕掛けの字と戻るボタン');
  const boxes = [...slot.querySelectorAll('.bqp-sub>.steps, .bqp-sub>.tag, .bqp-next, .bqp-pred, .bqp-order, .bqis-score, .bqpt-alert, [data-beat-quest-hurt], .bqp-plate .nm>b, .bqp-plate .hpn')];
  for (const [i, x] of boxes.entries()) {
    const a = x.getBoundingClientRect(); if (!a.width) continue;
    if (a.left < -0.5 || a.right > innerWidth + 0.5 || a.top < -0.5 || a.bottom > innerHeight + 0.5) fail.push('画面外 ' + x.className);
    for (const y of boxes.slice(i + 1)) {
      const d = y.getBoundingClientRect(); if (!d.width) continue;
      const w = Math.min(a.right, d.right) - Math.max(a.left, d.left), h = Math.min(a.bottom, d.bottom) - Math.max(a.top, d.top);
      if (w > 0.5 && h > 0.5) fail.push('重なり ' + x.className + '・' + y.className + ' ' + Math.round(w) + '×' + Math.round(h));
    }
  }
  return fail;
}
const SCENES = [];
for (let ep = 21; ep <= 30; ep++) {
  SCENES.push({ ep }, { ep, foe: true, round: 3 }, { ep, round: 4, lap: true });
  SCENES.push({ ep, round: 2, best: true }, { ep, round: 2, best: true, foe: true });
  if (ep === 28) SCENES.push({ ep, round: 2, loose: true });
  if (ep === 29) SCENES.push({ ep, round: 2, hp: 0.4 });
  if (ep === 30) SCENES.push({ ep, round: 2, legend: true }, { ep, round: 4, hp: 0.01 });
}
const PARTS = require('../ci/parts').pick(['320x568', '360x740', '375x667', '390x844', '667x375', '844x390']); // --part 320x568 のように大きさごとに分けて回せる(CI は自分で6つに分ける。無ければ全部)
(async () => {
  const dir = process.env.SHOT_DIR, only = process.env.SIZE, browser = await chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}) });
  if (dir) fs.mkdirSync(dir, { recursive: true });
  try {
    // 大きさごとに別の空の端末で、並べて測る
    const errors = [], left = PARTS.map((x) => x.split('x').map(Number)).filter(([w, h]) => !only || only === w + 'x' + h);
    const one = async ([width, height]) => {
      const { page, errors: broken } = await openQuest(browser, { island: true });
      await page.evaluate(() => { BEAT_QUEST_FOE_GL.usable = () => false; return beatQuestIslandStage({ port: { no: 30 }, look: 'BqStory30', sp: 'Pandora' }).ready; }); // 動く絵の面は置き場所を変えないので、測る間は止める(速さのため)
      await page.setViewportSize({ width, height });
      let n = 0;
      for (const s of SCENES) {
        await page.evaluate(draw, s);
        for (const f of await page.evaluate(measure, s)) { errors.push(`${width}×${height} 第${s.ep}話 ${JSON.stringify(s)} ${f}`); n++; }
        if (dir) { await page.waitForTimeout(420); await page.screenshot({ path: path.join(dir, `${width}-${s.ep}-r${s.round || 1}${s.foe ? '-foe' : ''}${s.lap ? '-lap' : ''}${s.hp ? '-hp' : ''}${s.legend ? '-legend' : ''}${s.best ? '-best' : ''}.png`) }); }
      }
      console.log(`${width}×${height}　${SCENES.length}場面　${n}件`); errors.push(...broken); await page.context().close();
    };
    await Promise.all([0, 1].map(async () => { while (left.length) await one(left.shift()); })); // ゲームの画面を同時に6枚開くと、台が混んでいる時にタブが落ちた(Target crashed)。2枚までにする
    if (errors.length) console.log([...new Set(errors)].slice(0, 60).join('\n'));
    assert.equal(errors.length, 0);
  } finally { await browser.close(); }
})().catch((e) => { console.error(e.message); process.exitCode = 1; });
