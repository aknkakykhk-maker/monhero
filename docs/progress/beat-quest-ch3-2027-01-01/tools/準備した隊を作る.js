// 第1話から自力で第20話まで進んだ、準備した人(成績80%)の記録を作る。通しで遊ぶ道具(beat-quest-playthrough.js --state)と、動画の始まりに使う。
//   node docs/progress/beat-quest-ch3-2027-01-01/tools/準備した隊を作る.js <出力.json> [相棒] [どの話まで]
'use strict';
const fs = require('fs'), path = require('path'), T = path.resolve(__dirname, '../../../../tools/mode');
const { journey } = require(T + '/beat-quest-port-journey'), { fight } = require(T + '/beat-quest-port-run'), { openQuest, chrome } = require(T + '/beat-quest-port-browser');
const out = process.argv[2], pick = process.argv[3] || 'Mocchi', last = Number(process.argv[4] || 20);
let kept = null;
// 次の話の始まりに着いた時の持ち物を取る
journey(pick, { rate: .8, ex: true, laps: 3, practice: 3, forge: true, perks: true, armorForge: true, between: true, learn: true, lifeFromPort: true, measureFrom: last + 1,
  measure: (s, o, settle) => { if (!kept) kept = structuredClone(s); return fight(s, o, settle); } }, 0, last + 1);
(async () => {
  const b = await require('playwright').chromium.launch({ headless: true, executablePath: chrome });
  try {
    const { page } = await openQuest(b, { slot: 1, island: true });
    const got = await page.evaluate(async ({ s, last }) => {
      const cleared = Array.from({ length: last }, (_, i) => i + 1);
      await BEAT_QUEST_STORE.load();
      localStorage.setItem('mh_beat_quest_open_story_v2', JSON.stringify({ v: 1, started: cleared, cleared }));
      const put = async (keys) => ((await BEAT_QUEST_STORE.update(() => Object.fromEntries(keys.filter((k) => s[k] !== undefined).map((k) => [k, s[k]])))) ? '' : keys.join('・'));
      const bad = []; for (const keys of [['starter'], ['party'], ['arms', 'armWield'], ['gear', 'mats'], ['farm'], ['items', 'itemSet']]) { const x = await put(keys); if (x) bad.push(x); }
      const ok = !bad.length;
      localStorage.setItem(BEAT_QUEST_STORY_EQUIP_KEY, JSON.stringify(s.storyEquipRaw)); // 付けている防具とアクセ。次に開いた時に読む
      await new Promise((r) => setTimeout(r, 1500));
      const o = {}; for (const k of Object.keys(localStorage)) if (/^mh_/.test(k)) o[k] = localStorage.getItem(k);
      const st = BEAT_QUEST_STORE.get();
      return { ok, bad, o, see: { exp: st.party.members.map((m) => [m.sp, beatQuestLevelOf(m.exp).lv]), arms: st.arms.items.length, gear: st.gear.items.length, wield: st.armWield, shard: st.farm.shard } };
    }, { s: kept, last });
    fs.writeFileSync(out, JSON.stringify(got.o));
    console.log(got.ok ? '保存した' : '★保存できなかった ' + got.bad, JSON.stringify(got.see), Object.keys(got.o).filter((k) => /quest/.test(k)).join(' '));
  } finally { await b.close(); }
})().catch((e) => { console.error(e); process.exitCode = 1; });
