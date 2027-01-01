// 第3章の通しの写真。お話の見せ場・ボスの戦い・修行の場・耳飾りを、本物の画面で撮る(同時に4枚ずつ・約1分)。先に node tools/build.js
//   node docs/progress/beat-quest-ch3-2027-01-01/tools/通しの写真.js <出力フォルダ> [390x844,844x390] [話 23,24,26,27,28,30] [story,boss,train,gear]
'use strict';
const fs = require('fs'), path = require('path'), { openQuest, chrome } = require(path.resolve(__dirname, '../../../../tools/mode/beat-quest-port-browser'));
const out = path.resolve(process.argv[2] || 'shots'), sizes = (process.argv[3] || '390x844,844x390').split(','), eps = (process.argv[4] || '23,24,26,27,28,30').split(',').map(Number), what = (process.argv[5] || 'story,boss,train,gear').split(',');
// [話, 場面, 行の文の頭の一部, 名前]
const LINES = [
  [23, 'start', '', '始まり'], [23, 'read', '足が瓦を離れる', 'ボスの前'], [24, 'start', '', '始まり'], [24, 'read', '向かい風で海藻が', 'ボスの前'],
  [26, 'end', '船が着いた', '着岸'], [26, 'read', '夜の船が迫る', 'ボスの前'], [27, 'read', '棚から飛び出した長い荷札', 'ボスの前'], [27, 'end', '金の箱をのぞいたチェレ', '箱をのぞくチェレ'], [27, 'end', 'はしごの横のひも', '大きな箱'],
  [28, 'start', '隊長が受け取りの紙', '受け取り'], [28, 'mid', '荷車は配達の人を', '荷車'], [28, 'end', '色のあせた道具屋', '回想1'], [28, 'end', 'いつもはひじで返す', '回想2'], [28, 'end', '鈴を抱いて身をすくめた', '鈴を抱くチェレ'], [28, 'end', 'いきなり手ぇ出したら', 'ごめん'], [30, 'end', '開けてみて', '開けてみて'],
  [30, 'end', 'チェレがお辞儀して鈴を振る', '曲が鳴る行'], [30, 'end', '小さな手が重なる', 'お城'],
];
const TRAIN = ['c3_beach', 'c3_grove', 'c3_hill', 'c3_quay'];
const fight = ({ no, train }) => {
  document.querySelector('#root').style.display = 'none';
  const slot = document.createElement('div'); slot.style.cssText = 'position:fixed;inset:0;z-index:100000;isolation:isolate;overflow:hidden'; document.body.append(slot);
  const app = ReactDOM.createRoot(slot), st = BEAT_QUEST_STORE.get(), seed = 7667, party = { members: ['Mocchi', 'Tiger', 'Suezo'].map((sp) => ({ sp, exp: 9000 })), bank: {}, techs: {} };
  const list = Array.from({ length: no }, (_, i) => beatQuestArmGiftsOf(i + 1).map((v) => [i + 1, v])).flat(), gift = beatQuestArmGiftGive({ ...st, party, arms: beatQuestNormalizeArms({ items: [] }), armWield: {} }, list, no);
  const equip = { arms: gift.arms, armWield: gift.armWield, armSlots: beatQuestArmSlotsAt(no), gear: { items: [] }, loadout: {} };
  let b;
  if (train) {
    const spot = beatQuestTrainSpot(train), foes = [beatQuestTrainLord(spot, spot.lv)];
    b = beatQuestTurnStart({ party, boss: foes[0], tier: 2, equip, progression: true, ch: 3, seed }); b.run = { step: 0, foes, exp: 0, bossDealt: 0, ended: false, gained: 0, seed, trainLv: spot.lv, train, ch: 3 };
  } else {
    const foes = beatQuestRunPlan({ party, boss: beatQuestStoryBossOf(no), seed });
    b = beatQuestTurnStart({ party, boss: foes[2], tier: 2, equip, progression: true, ch: 3, seed }); b.run = { step: 2, foes, exp: 0, bossDealt: 0, ended: false, gained: 0, seed, story: no, ch: 3 };
    b = beatQuestItemBegin(beatQuestStoryFightBegin(b), 'dino', false, []); b.foe.port.next = 2; // 決め技の予告
  }
  BEAT_QUEST_BOSS_SEEN.key = seed + '|' + b.run.step + '|0'; BEAT_QUEST_SCENE_SEEN.key = beatQuestSceneKey(b);
  ReactDOM.flushSync(() => app.render(React.createElement(BeatQuestBattle, { st: { ...st, ...gift, party, battle: b }, onBack() {}, onPlay() {} })));
  window.__end = () => { app.unmount(); slot.remove(); document.querySelector('#root').style.display = ''; };
  return b.foe.name + ' ライフ' + b.foe.hpMax;
};
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const jobs = sizes.flatMap((z) => [
    ...(what.includes('story') ? [0, 1].map((k) => ({ z, lines: LINES.filter((l) => eps.includes(l[0])).filter((_, i) => i % 2 === k) })) : []),
    ...(what.includes('boss') || what.includes('train') ? [{ z, fights: [...(what.includes('boss') ? eps.map((no) => ({ no })) : []), ...(what.includes('train') ? TRAIN.map((train) => ({ no: 26, train })) : [])] }] : [])]);
  const br = await require('playwright').chromium.launch({ headless: true, executablePath: chrome }), bad = [];
  const one = async ({ z, lines = [], fights = [] }) => {
    const [width, height] = z.split('x').map(Number), { page, errors } = await openQuest(br, { slot: 1, island: true });
    await page.setViewportSize({ width, height });
    const snap = async (name) => { await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].filter((i) => i.src).map((i) => i.decode().catch(() => 0))); }); await page.waitForTimeout(1300); await page.screenshot({ path: path.join(out, `${name}-${width}.jpg`), type: 'jpeg', quality: 88 }); };
    for (const f of fights) { const s = await page.evaluate(fight, f); await snap(f.train ? '修行-' + f.train : 'ボス-' + f.no); console.log(z, f.train || f.no, s); await page.evaluate(() => window.__end()); }
    if (fights.length && what.includes('gear')) { // 耳飾りを、持ち物の札(40px)と大きい絵(96px)で
      await page.evaluate(() => { const s = document.createElement('div'); s.id = 'gear'; s.style.cssText = 'position:fixed;inset:0;z-index:100001;background:#10182c;color:#fff;font:700 11px sans-serif;display:grid;align-content:center;justify-content:center;gap:6px;grid-template-columns:repeat(' + (innerWidth > 600 ? 8 : 4) + ',88px)'; document.body.append(s);
        ReactDOM.flushSync(() => ReactDOM.createRoot(s).render(Array.from({ length: 16 }, (_, i) => React.createElement('div', { key: i, style: { textAlign: 'center' } }, React.createElement('div', { style: { width: innerWidth > 600 ? 64 : 80, margin: 'auto' } }, React.createElement(BeatQuestItemArt, { baseId: 'earring', rank: i + 1 })), React.createElement('div', { style: { width: 40, height: 40, margin: '0 auto' } }, React.createElement(BeatQuestItemArt, { baseId: 'earring', rank: i + 1 })), 'ランク' + (i + 1))))); for (const x of s.querySelectorAll('img')) { x.style.width = '100%'; if (!/charm-earring/.test(x.src)) document.body.dataset.bad = x.src; } });
      await snap('耳飾り'); const x = await page.evaluate(() => { document.querySelector('#gear').remove(); return document.body.dataset.bad || ''; }); if (x) bad.push('耳飾りの絵が違う ' + x);
    }
    for (const [no, part, text, name] of lines) {
      const id = `bq_ch3_ep${no - 20}_${part}`; await page.evaluate((id) => { window.mhBeatQuestPlayStory(id); }, id); await page.waitForSelector(`[data-event-story="${id}"]`, { timeout: 15000 });
      let hit = false; for (let i = 0; i < 120 && !hit; i++) {
        await page.waitForTimeout(120);
        hit = await page.evaluate((t) => { const s = document.querySelector('[data-event-story]'); if (!s) return 'gone'; const say = s.innerText.replace(/\s+/g, ''); if (/第3章宝箱の島/.test(say) && !t) { /* 題の札は飛ばす */ } else if (!t || say.includes(t.replace(/\s+/g, ''))) return true;
          const bs = [...s.querySelectorAll('button')].filter((x) => x.getClientRects().length), b = bs.find((x) => /^(次へ|ふたを閉じる|もう一度開ける)/.test(x.innerText.trim())) || bs.find((x) => x.matches('[data-bq-box-assist],[data-bq-box-next],[data-bq-box-one]:not([disabled])')); (b || s.querySelector('[data-story-sheet]') || s).click(); return false; }, text);
      }
      if (hit !== true) bad.push(`${z} 第${no}話 ${name}: 行が出ない`); else await snap(`お話-${no}-${name}`);
      for (let i = 0; i < 20 && await page.evaluate(() => { const s = document.querySelector('[data-event-story]'); if (!s) return false; [...s.querySelectorAll('button')].find((x) => /^スキップ/.test(x.textContent.trim()))?.click(); return true; }); i++) await page.waitForTimeout(200);
    }
    bad.push(...errors.map((e) => z + ' ' + e)); await page.context().close();
  };
  try { await Promise.all([0, 1, 2].map(async () => { for (let j; (j = jobs.shift());) await one(j); })); } finally { await br.close(); }
  console.log(bad.length ? 'NG ' + bad.join('\n') : 'OK'); process.exitCode = bad.length ? 1 : 0;
})().catch((e) => { console.error(e); process.exitCode = 1; });
