// node run.cjs で全件を再計算し、同梱表と一致するか確認。--write だけがこの資料内の表を作り直す。
'use strict';
const assert = require('node:assert/strict');
const table = require('./table.cjs');
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const Q = require('./engine.cjs');
const { forms, roster, starter, schedules, grow, pair, middle, storySeed, lapSeed } = require('./growth.cjs');
const { attempt } = require('./battle.cjs');
const episodes = Array.from({ length: 10 }, (_, i) => i + 21);
const teams = roster();
const growAll = (group, pct, mode, matched) => group.map((entry, i) => grow(entry, i + 1, pct / 100, schedules[mode], matched));
const fixed = Array(32).fill(starter);
const archive = growAll(fixed, 60, '目安', false);
const anchor = growAll(fixed, 60, '目安', true);
const med = (records, no, key) => middle(records.map(r => r[no][key]));
const rec = no => med(anchor, no, 'f');
const sum = a => a.reduce((x, y) => x + y, 0);
const average = a => a.length ? +(sum(a) / a.length).toFixed(1) : '';
const won = r => r.win ? '勝' : '負';
const count = a => a.filter(r => r.win).length;
const avg = (a, key = 'turns') => average(a.filter(r => r.win).map(r => r[key]));
const kindName = { minion: '手下', elite: 'エリート', mimic: 'ミミック' };
const weapons = Object.fromEntries(Q.BEAT_QUEST_WEAPON_FORMS.map(f => [f.id, f.name]));
const teamRows = teams.map(({ team, slots }, i) => [i + 1, ...team.flatMap((sp, j) => [
  Q.beatQuestMonOf(sp).name, slots[j].map(k => weapons[forms[k]]).join('・')
])]);
function batch(pct) {
  const details = [], summary = [], bridges = [];
  for (const mode of ['半分', '目安', ...(pct === 60 ? ['なし'] : [])]) {
    const set = growAll(teams, pct, mode, true);
    set.forEach((row, idx) => {
      const port = row[20], beach = row[21];
      assert.equal(beach.total - port.total, port.initial + sum(port.loopExp));
      assert.equal(port.laps + port.loopExp.length, sum(schedules[mode]));
      bridges.push([idx + 1, pct, mode, port.laps, port.lv, port.old, port.f, port.initial, port.loopExp.length,
        sum(port.loopExp), beach.lv, beach.old, beach.f, beach.total, beach.share, beach.held,
        ...['grass','note','straw','vane','stone','skin','rock'].map(k=>beach.mats[k]||0),beach.shard]);
    });
    for (const no of episodes) {
      const story = [], laps = [], firstPlans = [];
      set.forEach((row, idx) => {
        const id = idx + 1, u = row[no], after = row[no + 1], bag = u.received;
        const result = attempt(no, u, rec(no), storySeed(no, id), pct / 100);
        assert.equal(result.second, u.second);
        story.push(result);
        const first = attempt(no, u, rec(no), storySeed(no, id), pct / 100, {tries:0});
        firstPlans.push(first);
        const loop = u.beforeLap.map((b, i) => attempt(no, b, rec(no), lapSeed(no, id, i), pct / 100, { lap: true }));
        laps.push(...loop);
        assert.equal(after.laps, u.laps + loop.length);
        assert.equal(after.total - u.total, u.initial + sum(u.loopExp));
        assert.equal(after.share - u.share, sum(u.loopExp));
        const [small, boss] = pair(no);
        details.push([id, pct, mode, no, u.laps, u.lv, u.f, rec(no), +result.scale.toFixed(5),
          kindName[result.second], won(result), result.stage, result.turns, result.boss, result.bossRounds,
          ...[0, 1, 2].flatMap(i => loop[i] ? [won(loop[i]), loop[i].turns, u.loopExp[i]] : ['', '', '']),
          u.initial, after.total - u.total, after.share - u.share,
          Q.BEAT_QUEST_MATS[small], bag.small, Q.BEAT_QUEST_MATS[boss], bag.boss, bag.shards, bag.weapons, bag.tickets,
          bag.legend ? 1 : 0, after.lv, after.f, after.shard, won(first), first.turns]);
      });
      summary.push([pct, mode, no, set[0][no].laps, rec(no), med(set, no, 'lv'), med(set, no, 'f'),
        count(story), story.length, avg(story), avg(story, 'boss'), avg(story, 'bossRounds'),
        count(laps), laps.length, avg(laps), med(set, no + 1, 'lv'), med(set, no + 1, 'f'), count(firstPlans)]);
    }
  }
  return { details, summary, bridges };
}
function compare() {
  // 旧稿と同じ3種を32通り育て、難しい技ほど低い成績で再試行。武器の係数は最新のまま。
  const reference = [];
  for (const mode of ['半分', '目安']) {
    const set = mode === '目安' ? anchor : growAll(fixed, 60, mode, true);
    for (const no of episodes) {
      const play = (lap, tries) => set.map((row, i) => attempt(no, row[no], rec(no),
        lap ? lapSeed(no, i + 1, 0) : storySeed(no, i + 1), .6, { lap, tries, harder: true }));
      const story = play(false, 5), first = play(false, 0), loop = play(true, 5);
      reference.push([mode, no, med(set, no, 'lv'), med(set, no, 'old'), med(set, no, 'f'),
        count(story), avg(story), count(first), count(loop), avg(loop),
        ...[story, first, loop].map(a => a.flatMap((r, i) => r.win ? [] : [i + 1]).join('・'))]);
    }
  }
  return { reference };
}
function worker(job) {
  return new Promise((resolve, reject) => {
    const w = new Worker(__filename, { workerData: job });
    w.once('error', reject);
    w.once('message', resolve);
    w.once('exit', n => { if (n) reject(Error('計算を中断 ' + n)); });
  });
}
async function run() {
  assert(process.argv.length === 2 || (process.argv.length === 3 && process.argv[2] === '--write'));
  assert.equal(new Set(teams.map(x => x.team.slice().sort().join('-'))).size, 32);
  assert.equal(new Set(teams.flatMap(x => x.team)).size, 29);
  for (const r of teams) assert.equal(new Set(r.slots.flat()).size, 12);
  assert.deepEqual([20, 21, 30].map(no => med(archive, no, 'old')), [4507, 4645, 5705]);
  assert.deepEqual([20, 21, 30].map(no => med(archive, no, 'f')), [4457, 4595, 5646]);
  assert.deepEqual([20, 21, 30].map(rec), [4488, 4622, 5657]);
  console.log('港の資料の値と最新の評価を同じ32隊で照合。第20話', med(archive, 20, 'old'), '→', med(archive, 20, 'f'), '→', rec(20));
  const [low, mid, high, check] = await Promise.all([60, 80, 95, '比較'].map(worker));
  const details = [low, mid, high].flatMap(t => t.details);
  const summary = [low, mid, high].flatMap(t => t.summary);
  assert.equal(details.length, 32 * 10 * (3 * 2 + 1));
  assert.equal(new Set(details.map(row => row.slice(0, 4).join('/'))).size, details.length);
  table('teams', '隊 1体目 装備1 2体目 装備2 3体目 装備3', teamRows);
  table('bridge', '隊 成績% 配分 港の直前周数 第20話開始Lv 旧総合力20 現総合力20 初回経験値 第20話後の周数 周回経験値 第21話開始Lv 旧総合力21 現総合力21 開始時累積経験値 開始時共通経験値 所持種数 鈴なり草 食べかけの音符 麦わらの弦 風車の羽根 ひびき石 割れた太鼓の皮 大岩の鼓石 強化後の残かけら', [low, mid, high].flatMap(t => t.bridges));
  table('battles', '隊 成績% 配分 話 島の直前周数 開始Lv 総合力 推奨 敵補正 2戦目 勝敗 到達戦 全番 山場番 山場ラウンド 1周目 番1 経験値1 2周目 番2 経験値2 3周目 番3 経験値3 初回経験値 経験値計 共通経験値 手下素材 手下数 ボス素材 ボス数 かけら 通常武器 修行チケット 伝説の槍 周回後Lv 周回後総合力 強化後の残かけら 手順1案勝敗 手順1案番', details);
  table('summary', '成績% 配分 話 島の直前周数 推奨 開始Lv 総合力 物語勝 物語数 全番 山場番 山場ラウンド 周回勝 周回数 周回番 周回後Lv 周回後総合力 手順1案勝', summary);
  table('reference', '配分 話 開始Lv 旧総合力 現総合力 物語勝 全番 初手順勝 周回勝 周回番 敗北番号 初手順敗北番号 周回敗北番号', check.reference);
  for (const row of summary) {
    if (row[7] !== row[8] || row[12] !== row[13]) console.log('敗北あり', row.slice(0, 3).join('・'), row[7], '/', row[8], '周回', row[12], '/', row[13]);
  }
}
if (!isMainThread) parentPort.postMessage(workerData === '比較' ? compare() : batch(workerData));
else run().catch(error => { console.error(error); process.exitCode = 1; });
