#!/usr/bin/env node
// 地図の「おすすめの総合力」の写真。準備した人を第1話から進ませ、その話の前の持ち物のまま地図を開く。直す前は、配る物の表だけを差し替えて同じ隊で撮る。
//   先に node tools/build.js。node tools/mode/beat-quest-force-line-shots.js --out <フォルダ> [--eps 11,14,20] [--plain … 周回も修行も強化もしない隊] [--before '{"11":3853,"14":4126,"20":4522}']
'use strict';
const fs = require('node:fs'), path = require('node:path'), { chromium } = require('playwright');
const { openQuest, chrome } = require('./beat-quest-port-browser'), { journey } = require('./beat-quest-port-journey'), { fight } = require('./beat-quest-port-run');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const out = path.resolve(arg('out', '.')), eps = arg('eps', '11,14,20').split(',').map(Number), before = arg('before') && JSON.parse(arg('before'));
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const at = {};
  const ready = !process.argv.includes('--plain'), n = ready ? 3 : 0;
  journey('Mocchi', { rate: .8, ex: true, laps: n, practice: n, forge: ready, perks: ready, armorForge: ready, between: true, learn: true, lifeFromPort: true, measureFrom: 1,
    measure: (s, opt, settle) => { if (eps.includes(opt.no)) at[opt.no] = structuredClone(s); return fight(s, opt, settle); } }, 0, Math.max(...eps));
  const browser = await chromium.launch({ executablePath: chrome });
  for (const [name, table] of [['前', before], ['後', null]].filter(([n]) => n === '後' || before)) {
    await Promise.all(eps.map(async (no) => { // 1話ごとに別の空の端末で開く
      const { page, errors } = await openQuest(browser, { table, slot: 1 });
      await page.waitForSelector('[data-rhythm-hub-quest]');
      await page.evaluate(() => document.querySelector('[data-rhythm-hub-quest]').click());
      await page.waitForSelector('[data-beat-quest-story-open]');
      const s = at[no];
      await page.evaluate(async ({ s, no }) => {
        // 着けている品を外さずに入れ替える検査があるので、付け方を空にしてから、持ち物 → 付け方の順に入れる
        const put = async (v, own) => { if (!(await BEAT_QUEST_STORE.update(() => v, own))) throw Error('持ち物を入れられない ' + Object.keys(v)); };
        const empty = { v: 1, importedFrom: 'bag_loadout_v2', members: {} };
        if (BEAT_QUEST_STORE.get().storyEquipRaw) await put({ storyEquipRaw: empty }, true);
        await put({ party: s.party, starter: s.starter, arms: s.arms, armWield: s.armWield, farm: s.farm, items: s.items, itemSet: s.itemSet, battle: null, last: null,
          gear: { items: s.gear.items.map((x) => ({ ...x, from: 'quest' })) }, story: beatQuestStoryNormalize({ started: s.story.cleared, cleared: s.story.cleared }) });
        await put({ storyEquipRaw: s.storyEquipRaw }, true);
        document.querySelector('[data-beat-quest-story-open]')?.click();
      }, { s, no });
      await page.waitForSelector(`[data-beat-quest-story-ep="${no}"]`);
      await page.evaluate((no) => document.querySelector(`[data-beat-quest-story-ep="${no}"]`).click(), no);
      await page.waitForSelector('[data-beat-quest-force]');
      for (const [w, h] of [[390, 844], [320, 568], [844, 390]]) {
        await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(900);
        await page.screenshot({ path: path.join(out, `${name}-${no}-${w}.png`) });
      }
      console.log(name, no, await page.evaluate(() => document.querySelector('[data-beat-quest-force]').innerText.replace(/\s+/g, ' ')));
      if (errors.length) console.log('画面のエラー', errors.slice(0, 3));
      await page.context().close();
    }));
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
