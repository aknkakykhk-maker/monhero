#!/usr/bin/env node
// node tools/build.js の後に実行する。手元の配信物の出発ボタンが呼ぶ関数と、編集元の測定を別々に動かす。
// データ2の空の検査用端末だけを使う。敵の出現時を調べる検査で、勝率や通しプレイには数えない。
'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { openQuest, chrome } = require('./beat-quest-port-browser');
const { Q, begin, advance, range, chapter, suggested } = require('./beat-quest-port-run');

async function inspect({ no, mode, spotId, lv, size }) {
  const store = BEAT_QUEST_STORE;
  const path = [mode, no, spotId, lv].filter(Boolean).join('/');
  const requireOk = (v, msg) => { if (!v) throw Error(path + ' ' + msg); };
  const story = beatQuestStoryNormalize({
    started: Array.from({ length: no }, (_, i) => i + 1),
    cleared: Array.from({ length: no - (mode === 'story' ? 1 : 0) }, (_, i) => i + 1),
  });
  // 名前の入力や物語再生を挟まないように、物語は初勝利前の敗北からやり直す。山場だけの再戦は禁止。
  const last = mode !== 'story' ? null : { over: 'lose', run: { story: no, ended: true } };
  const pick = 'Mocchi', joined = beatQuestStarterMatesOf(pick).slice(0, size - 1);
  const starter = { v: 1, pick, joined };
  const party = { members: [pick, ...beatQuestStarterMatesOf(pick)].map(sp => ({ sp, exp: 2150 })), bank: {}, techs: {} };
  const ok = await store.update(s => {
    const start = { ...s, party, starter, arms: beatQuestNormalizeArms({ items: [] }), armWield: {} };
    const gift = beatQuestArmGiftGive(start, story.cleared.filter(n => n <= 10)
      .flatMap(n => beatQuestArmGiftLeft(start.arms, n).map(g => [n, g])), no);
    return { party, starter, story, battle: last, last: null, arms: start.arms, armWield: {}, ...gift,
      ...(mode === 'train' ? { farm: { ...s.farm, ticket: 2 } } : {}) };
  });
  requireOk(ok, '出発準備ができない');
  const spot = spotId && BEAT_QUEST_TRAIN_SPOTS[Math.ceil(no / 10)].find(z => z.id === spotId);
  const tier = 2;
  const start = mode === 'story' ? await beatQuestStoryBegin(no, tier, false, store.get().battle)
    : mode === 'lap' ? await beatQuestLapBegin(no, tier) : await beatQuestTrainBegin(spot, tier, lv, '');
  requireOk(start, '実際の出発処理が失敗');
  const s = store.get(), b = s.battle;
  requireOk(b?.armed && b.members.length === size, '装備か人数が違う');
  if (mode === 'story') requireOk(b.run.firstClear && !b.run.replayPlan, '初回でない');
  // 地図と修行の出発前に使う札を描き、画面の表示値そのものを読む。段の計算からの逆算はしない。
  const target = document.createElement('div'), root = ReactDOM.createRoot(target);
  ReactDOM.flushSync(() => root.render(React.createElement(BeatQuestForceNote, {
    lv: lv || no, no: spot ? 0 : no, trainCh: spot ? beatQuestTrainChapter(spot) : 0,
    party: s.party, starter: s.starter, equip: beatQuestEquipOf(s, true),
  })));
  const sign = target.querySelector('[data-beat-quest-force]');
  requireOk(sign, '推奨の札を表示できない');
  const [force, need] = Array.from(sign.querySelectorAll('dd')).slice(0, 2).map(d => Number(d.textContent.replace(/\D/g, '')));
  const note = { force, need, low: sign.firstElementChild.className === 'low', shift: Number(sign.dataset.beatQuestForce) };
  root.unmount();
  const states = [];
  // 1戦ずつ、次戦を呼ぶ前の敵を記録。勝利と精算の印だけを与え、敵の初期値と次の敵の生成は画面に任せる。
  for (let i = 0; i < b.run.foes.length; i++) {
    const x = store.get().battle;
    requireOk(x.run.step === i && !x.over, '戦いの順が違う');
    const dan = beatQuestDanStory(x, s.arms);
    states.push({ foe: x.foe, queue: x.queue, dan, note: i === 0 ? note : null,
      attack: x.members.map(m => m.techs.map(id => beatQuestTechDan(beatQuestTechById(m.sp, id, m), x.tier, dan))),
      guard: (x.foe.port ? x.foe.techs.concat(x.foe.techs) : x.foe.techs).map((_, acts) => {
        const foe = { ...x.foe, acts, ...(x.foe.port ? { port: { ...x.foe.port, acts } } : {}) };
        if (foe.port?.next != null) {
          foe.port.next = acts % foe.techs.length;
          if (foe.port.no === 20) foe.port.breath = acts < 3 ? 2 : 5;
        }
        const t = beatQuestFoeTechNow({ ...x, foe, round: 1 + acts });
        requireOk(t, '防ぐ技がない');
        // 上限なしの Infinity は JSON 化すると null になる。上限の対象外と区別する。
        // 港では技の表から威力・対象・潮の属性を補う。敵の技IDと譜面の段だけでは違いを見落とす。
        return [t.name, t.rank, t.power, beatQuestTechTarget(t), t.portMul ?? 1, t.portSurge ?? 1, t.portEl ?? null,
          x.foe.port ? 'なし' : null, beatQuestTechDan(t, x.tier, dan, true)];
      }),
      allies: x.members.map(m => [m.sp, m.lv, m.hpMax, m.pow, m.wise, m.tough, m.speed, m.techs, m.wt]) });
    if (i === b.run.foes.length - 1) break;
    requireOk(await store.update(() => ({ battle: { ...x, over: 'win',
      run: { ...x.run, settled: i, ...(x.run.lap ? { lapDone: i } : {}) } } })), '次戦の準備が失敗');
    requireOk(await (mode === 'lap' ? beatQuestLapGo() : beatQuestRunAdvance()), '次戦が失敗');
  }
  const { gear, armWield, arms, farm, loadout, storyEquipRaw, items, itemSet } = s;
  return { states, seed: b.run.seed, tier,
    s: { party: s.party, starter: s.starter, story: s.story, armOk: true, gear, arms, armWield, farm, loadout, storyEquipRaw, items, itemSet },
    powerOn: !!(BEAT_QUEST_STORY_POWER[10] && BEAT_QUEST_LAP_POWER[10] && BEAT_QUEST_STORY_POWER[20] && BEAT_QUEST_LAP_POWER[20]) };
}
function same(b, arms, observed, label) {
  const allies = b.members.map(m => [m.sp, m.lv, m.hpMax, m.pow, m.wise, m.tough, m.speed, m.techs, m.wt]);
  // 実行環境の違いを除いて、値は全項目を比較。最初の敵だけ抜けても必ず止める。
  const plain = x => JSON.parse(JSON.stringify(x));
  assert.deepEqual(plain(b.foe), plain(observed.foe), label + ' 敵が画面と違う');
  assert.deepEqual(plain(b.queue), observed.queue, label + ' 最初の手番が画面と違う');
  assert.deepEqual(plain(allies), plain(observed.allies), label + ' 味方が画面と違う');
  const dan = Q.beatQuestDanStory(b, arms);
  assert.deepEqual(plain(dan), plain(observed.dan), label + ' 譜面の条件が画面と違う');
  if (!b.run.step) assert.deepEqual({
    force: Q.beatQuestForceSum(b.members), need: suggested(b, arms), low: Q.beatQuestDanShift(Q.beatQuestForceSum(b.members) / suggested(b, arms)) > 0, shift: Q.beatQuestDanShift(dan.ratio),
  }, observed.note, label + ' 出発前の総合力・推奨・譜面と戦闘が違う');
  const attack = b.members.map(m => m.techs.map(id => Q.beatQuestTechDan(Q.beatQuestTechById(m.sp, id, m), b.tier, dan)));
  const guard = (b.foe.port ? b.foe.techs.concat(b.foe.techs) : b.foe.techs).map((_, acts) => {
    const foe = { ...b.foe, acts, ...(b.foe.port ? { port: { ...b.foe.port, acts } } : {}) };
    if (foe.port?.next != null) {
      foe.port.next = acts % foe.techs.length;
      if (foe.port.no === 20) foe.port.breath = acts < 3 ? 2 : 5;
    }
    const t = Q.beatQuestFoeTechNow({ ...b, foe, round: 1 + acts });
    return [t.name, t.rank, t.power, Q.beatQuestTechTarget(t), t.portMul ?? 1, t.portSurge ?? 1, t.portEl ?? null,
      b.foe.port ? 'なし' : null, Q.beatQuestTechDan(t, b.tier, dan, true)];
  });
  assert.deepEqual(plain(attack), observed.attack, label + ' 攻撃の譜面が違う');
  assert.deepEqual(plain(guard), observed.guard, label + ' 敵の技か防御の譜面が違う');
}
function cases() {
  const rows = [];
  for (const no of range(1, 30)) {
    const size = no < 3 ? 1 : no < 5 ? 2 : 3;
    rows.push({ no, mode: 'story', size });
    rows.push({ no, mode: 'lap', size });
  }
  for (const ch of [1, 2, 3]) for (const spot of Q.BEAT_QUEST_TRAIN_SPOTS[ch]) {
    const no = ch * 10;
    for (const lv of Q.beatQuestTrainLevels({ cleared: range(1, no) }, spot))
      rows.push({ no, mode: 'train', spotId: spot.id, lv, size: 3 });
  }
  return rows;
}
async function look(browser, rows, counts) {
  const { page, errors } = await openQuest(browser, { island: true });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(async () => {
    await BEAT_QUEST_STORE.load();
    if (BEAT_QUEST_STORE.get().entryRead !== 'ready') throw Error('データ2が読み込めない');
  });
  // 強化・技による回復を混ぜず、ラウンド終了処理そのものを画面と計算で照合する。
  const gutsRound = await page.evaluate(() => {
    const st = { members: [{ hp: 1, guts: 30 }], foe: {} };
    beatQuestArmRoundEnd(st);
    return st.members[0].guts - 30;
  });
  const check = { members: [{ hp: 1, guts: 30 }], foe: {} };
  Q.beatQuestArmRoundEnd(check);
  assert.equal(gutsRound, check.members[0].guts - 30, '画面と計算のガッツ回復が異なる');
  assert.equal(gutsRound, Q.beatQuestArmGutsBack(check.members[0]));
  for (;;) {
    const row = rows.shift();
    if (!row) break;
    const { no, mode, spotId, lv } = row;
    const live = await page.evaluate(inspect, row);
    assert.equal(live.powerOn, Q.powerOn, '手元の配信物を作り直すこと');
    const spot = spotId && Q.BEAT_QUEST_TRAIN_SPOTS[chapter(no)].find(z => z.id === spotId);
    let b = begin(live.s, { no, mode, spot, lv, seed: live.seed, tier: live.tier });
    const n = mode === 'story' ? 3 : mode === 'lap' ? 4 : 1;
    assert.equal(live.states.length, n);
    for (let i = 0; i < n; i++) {
      const label = (spotId ? spotId + ' Lv' + lv : '第' + no + '話 ' + (mode === 'story' ? '物語' : '周回')) + ' ' + (i + 1) + '戦目';
      same(b, live.s.arms, live.states[i], label);
      counts[mode]++;
      if (i + 1 < n) b = advance(live.s, { ...b, over: 'win', run: { ...b.run, settled: i, ...(b.run.lap ? { lapDone: i } : {}) } });
    }
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(await page.evaluate(() => [1, 3].map(n => localStorage.getItem(beatQuestSlotKey(BEAT_QUEST_STORY_KEY, n)))), [null, null]);
}
async function verify() {
  const browser = await chromium.launch({ headless: true, executablePath: chrome, args: ['--no-sandbox', '--disable-gpu', '--disable-webgl'] });
  const counts = { story: 0, lap: 0, train: 0 }, rows = cases(), all = rows.length;
  try {
    // 1つずつ別の空の端末。残りの列を分け合うだけで、調べる数は減らさない
    await Promise.all(Array.from({ length: 3 }, () => look(browser, rows, counts)));
    assert(Q.powerOn, '第1〜3章の強さの表がありません');
    assert.equal(counts.story / 3 + counts.lap / 4 + counts.train, all, '調べていない戦いがある');
    console.error('データ2で画面と一致。物語' + counts.story + '戦、周回' + counts.lap + '戦、修行' + counts.train + '戦。');
    return counts;
  } finally {
    await browser.close();
  }
}
if (require.main === module) verify().catch(e => { console.error(e); process.exitCode = 1; });
module.exports = { verify, cases, same };
