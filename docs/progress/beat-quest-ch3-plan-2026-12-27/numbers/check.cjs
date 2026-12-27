// 全表を再計算し、境界値、章の接続、報酬と台本の対応を別に照合する。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { execFileSync } = require('node:child_process');
const Q = require('./engine.cjs');
const island = require('./island.cjs');
const { need, schedules, pair, grow, roster, starter, middle, storySeed } = require('./growth.cjs');
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');
const csv = name => {
  const [first, ...rows] = read(name + '.csv').trimEnd().split('\n');
  const keys = first.split(',');
  return rows.map(line => {
    const values = line.split(',');
    assert.equal(values.length, keys.length);
    return Object.fromEntries(keys.map((k, i) => [k, values[i]]));
  });
};

assert.deepEqual([10, 20, 30, 40].map(need), [319, 792, 1438, 2319]);
assert.deepEqual([1, 2, 26, 27].map(Q.beatQuestLapMul), [1, 1.02, 1.5, 1.5]);
assert.equal(Q.beatQuestStarterChoices().filter(sp => Q.beatQuestArmCan(sp, 'spear')).length, 21);
const boss = (story, round = 1) => ({ run: { story }, round, foe: { kind: 'boss', hp: 51, hpMax: 100 } });
const sand = boss(21);
assert.deepEqual([0, 100, 100].map(d => island.strike(sand, d)), [0, 65, 125]);
sand.round++;
assert.equal(island.strike(sand, 100), 65);
for (const [no, values] of [[22, [70, 140]], [23, [80, 80, 160]], [24, [85, 85, 85, 165]],
  [26, [75, 155, 75]], [30, [80, 80, 80, 185]]]) {
  values.forEach((expected, i) => assert.equal(island.strike(boss(no, i + 1), 100), expected));
}
assert.equal(island.harm(boss(24, 4)), .5);
const wind = boss(25);
wind.members = [{ hp: 1, guts: 10 }, { hp: 3, guts: 1 }, { hp: 0, guts: 20 }];
for (const round of [3, 4]) {
  wind.round = round;
  island.beforeRecovery(wind);
  assert.deepEqual(wind.members.map(m => m.guts), round === 3 ? [10, 1, 20] : [2, 0, 20]);
}
const tag = boss(27, 2);
island.strike(tag, 1);
for (const round of [2, 3, 4]) {
  tag.round = round;
  assert.equal(island.harm(tag), round === 3 ? .55 : 1);
}
const bow = boss(28);
island.strike(bow, 449);
assert.equal(island.harm(bow), 1);
island.strike(bow, 450);
assert.equal(island.harm(bow), .75);
const sandbar = boss(29);
assert.equal(island.strike(sandbar, 100), 80);
sandbar.foe.hp = 50;
assert.equal(island.strike(sandbar, 100), 135);
assert.equal(island.harm(sandbar), 1.25);
assert.equal(island.harm(boss(30, 3)), 1.35);
assert.equal(island.harm(boss(30, 4)), 1);

const episodes = read('../episodes.md').split('\n');
const moves = read('../bosses.md').split('\n');
for (let no = 21; no <= 30; no++) {
  const row = episodes.find(line => line.startsWith('|' + no + ' '));
  assert(row.includes(Q.beatQuestStoryBossOf(no).name) && row.includes(Q.BEAT_QUEST_MATS[pair(no)[1]]));
  const powers = moves.find(s => s.startsWith('| ' + no + ' |') && /[単全]\d+/.test(s));
  const values = Array.from(powers.matchAll(/([単全])(\d+)/g), m => m[2] * (m[1] === '全' ? -1 : 1));
  const [, , mob, cycle] = island.rows[no];
  assert.deepEqual(values, [mob, ...cycle]);
  for (let i = 0; i <= cycle.length; i++) {
    const t = island.attack(boss(no, i + 1));
    assert(t.rank <= 4 && t.rank >= 1);
    assert.equal(t.power * (t.kind === 'wise' ? -1 : 1), cycle[i % cycle.length]);
  }
  for (const rate of [60, 80, 95]) for (const second of ['minion', 'elite', 'mimic']) {
    const kinds = ['minion', second, 'boss'];
    const xp = kinds.map((kind, step) => Q.beatQuestFightExp({
      over: 'win', tier: 2, armed: true, members: [{ lv: 40 }],
      run: { story: no, firstClear: true, step }, foe: { kind }, log: [{ k: 'ally', rate }]
    }, kinds)).reduce((a, b) => a + b);
    assert.equal(xp, Math.round(29 * (no + 1) * (rate / 100 / .8)));
  }
}
const index = row => [row.隊, row['成績%'], row.配分].join('/');
const bridge = new Map(csv('bridge').map(b => [index(b), b]));
assert.equal(bridge.size, 224);
const portRows = csv('port');
assert.equal(portRows.length,224);
assert.equal(new Set(portRows.map(index)).size,224);
let portLap=0;
for (const r of portRows) {
  const b=bridge.get(index(r));
  assert.equal(+b.所持種数, 19);
  assert(+b.ひびき石>=8 && +b.大岩の鼓石>=1);
  assert.equal(r.物語,'勝');
  assert.equal(r.到達戦,'3');
  for(const key of ['第20話開始Lv','現総合力20','第21話開始Lv','現総合力21']) assert.equal(r[key],b[key]);
  for(let i=1;i<=3;i++) {
    const ok=i<=Number(b.第20話後の周数);
    assert.equal(r[i+'周目'],ok?'勝':'');
    portLap+=Number(ok);
  }
}
assert.equal(portLap,480);
const details = csv('battles');
const prev = new Map();
let story = 0, lap = 0, losses = 0;
for (const row of details) {
  const k = index(row), last = prev.get(k), no = Number(row.話), count = schedules[row.配分][no - 21];
  assert.equal(row.開始Lv, last ? last.周回後Lv : bridge.get(k).第21話開始Lv);
  assert.equal(row.総合力, last ? last.周回後総合力 : bridge.get(k).現総合力21);
  assert.equal(no, last ? Number(last.話) + 1 : 21);
  assert.equal(+row.共通経験値, +row.経験値1 + +row.経験値2 + +row.経験値3);
  assert.equal(+row.経験値計, +row.共通経験値 + +row.初回経験値);
  if (row.配分 === 'なし') losses += Number(row.勝敗 === '負');
  else {
    story++;
    assert.equal(row.勝敗, '勝');
    for (let i = 1; i <= 3; i++) {
      assert.equal(row[i + '周目'], i <= count ? '勝' : '');
      if (i <= count) lap++;
    }
  }
  prev.set(k, row);
}
assert.deepEqual([story, lap, losses], [1920, 3648, 6]);
assert.deepEqual(details.filter(x=>x.勝敗==='負').map(x=>x.話+'-'+x.隊),
  ['26-14','29-9','29-11','29-14','30-22','30-26']);
// 以前の「周回なしで8敗」も同じ育成条件を戻して検査。新しい6敗との比較を残す。
const {attempt} = require('./battle.cjs');
const oldSet = Array.from({length:32},(_,i)=>grow(starter,i+1,.6,schedules.目安,false));
const noLap = roster().map((entry,i)=>grow(entry,i+1,.6,schedules.なし,'前稿'));
let oldLosses=0;
for(let no=21;no<=30;no++){
  const force=middle(oldSet.map(r=>r[no].f));
  noLap.forEach((r,i)=>{oldLosses+=Number(!attempt(no,r[no],force,storySeed(no,i+1),.6).win);});
}
assert.equal(oldLosses,8);
assert.equal(prev.size, bridge.size);
assert(Array.from(prev.values()).every(r => r.話 === '30'));
// 本文で判断に使う値も照合する。端数が出る入手量は抽選した試行の個数と区別する。
const summary = csv('summary'), rewards = csv('rewards'), craft = csv('craft');
for (const group of summary) {
  const teamRows=details.filter(row=>row.話===group.話 && row.配分===group.配分 && row['成績%']===group['成績%']);
  assert.equal(teamRows.length,32);
  assert.equal(teamRows.filter(x=>x.手順1案勝敗==='勝').length,+group.手順1案勝);
  assert.equal(teamRows.filter(x=>x.勝敗==='勝').length,+group.物語勝);
}
const numbers = read('comparison.md'), equipment = read('rewards.md');
const amount = (rows, name) => rows.reduce((total, row) => total + Number(row[name]), 0);
const showdown = csv('spear');
for (const no of Object.keys(island.rows).map(Number)) {
  const detail = summary.filter(x => +x.話 === no);
  const turns = detail.filter(x => x.配分 === '半分').map(x => (+x.山場番).toFixed(1));
  const rounds = ['半分', '目安'].map(mode => detail.find(x => x.配分 === mode).島の直前周数);
  const pair = [island.stats(no, 'minion').join('／'), island.stats(no, 'boss').join('／')];
  const stats = [...pair, detail[0].推奨, rounds.join('／'), ...turns];
  assert(numbers.includes('|' + no + ' ' + Q.beatQuestStoryBossOf(no).name + '|' + stats.join('|') + '|'));
}
for (const mode of ['半分', '目安']) {
  for (const [first, last] of [[21, 23], [24, 26], [27, 29], [30, 30]]) {
    const r = rewards.filter(x => x.配分 === mode && +x.話 >= first && +x.話 <= last);
    const expected = [amount(r, '手下数'), amount(r, 'ボス数')].map(x => x.toFixed(2)).join('／');
    const label = first === last ? first : first + '〜' + last;
    const line = equipment.split('\n').find(x => x.startsWith('|' + label + '|'));
    assert.equal(line.split('|')[mode === '半分' ? 5 : 4], expected);
  }
}
for (const r of craft.filter(x => x.武器 === 'グラビティ・プレッシャー' && x.条件 === '消費なし')) {
  const key = [r.必要数, r.ひびき石, r.かけら].join('／');
  const line = equipment.replaceAll('**', '').split('\n').find(x => x.startsWith('|' + key + '|'));
  const extra = [r['作製10%'], r['作製50%'], r['作製90%']].join('／');
  assert.equal(line.split('|')[r.配分 === '半分' ? 3 : 2], extra);
}
assert.equal(craft.length,44);
for (const [cost,normal,half] of [[30,17,19],[40,25,28],[120,90,93]]) {
  const carried=craft.filter(x=>x.条件==='港の石を持ち越す' && +x.必要数===cost);
  assert.deepEqual(carried.map(x=>+x['作製50%']),[half,normal]);
  assert(equipment.includes('|'+normal+'|'+half+'|'));
}
for (const pct of [60, 80, 95]) {
  const r = showdown.filter(x => +x['成績%'] === pct);
  assert.equal(r.length, 32);
  assert(r.every(x => x.通常槍勝敗 === '勝' && x['グラビティ・プレッシャー勝敗'] === '勝'));
  const avg = label => (amount(r, label) / r.length).toFixed(1);
  assert(equipment.includes('|' + pct + '％|' + avg('通常槍番') + ' → ' + avg('グラビティ・プレッシャー番') +
    '|' + avg('通常槍残ライフ%') + '％ → ' + avg('烈火舞槍残ライフ%') + '％|'));
}
require('./check-voyage.cjs')(csv);
for (const file of ['rewards.cjs', 'spear.cjs', 'run.cjs']) {
  execFileSync(process.execPath, [path.join(__dirname, file)], { stdio: 'inherit' });
}
if (require('./draw.cjs').hasPort) {
  execFileSync(process.execPath,[path.join(__dirname,'port.cjs')],{stdio:'inherit'});
  execFileSync(process.execPath,[path.join(__dirname,'voyage.cjs')],{stdio:'inherit'});
  console.log('港の戦い・持ち越しと島の比較を含む15表の再計算が一致');
} else {
  console.log('手元で8表を再計算。港からの接続と残りの表を照合。港の戦闘からの再計算は別の作業場所を指定');
}
