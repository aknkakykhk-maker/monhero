#!/usr/bin/env node
// ビートダンジョン・無限回廊の「装備・強化を除いた点」(素の数え)を確かめる(2026-12-19 社長 案A・称号と解放も数える)。
//   node tools/mode/rhythm-dungeon-bare-check.js
// 資料: docs/progress/beat-dungeon-hiscore-2026-12-18/README.md
// 見ること:
//   1. 素の点 = 強化なしで同じ手を打ったふつうの点(強化なし・判定の幅＋・盾・不屈の4通り。ホールドの刻み・CHAIN SLIDE の節・ライフ0で止まる所も)
//   2. 保存は新しいキー mh_rhythm_dungeon_bare_best_v1 だけ(いつもの mh_rhythm_best_v1/_v2 には書かない)・二重に数えない・壊れた値は空から
//   3. 見せる記録は「高い方」・印はどちらかで取れていれば(次の難易度・HELL が開く)・素の点が高いときだけ「ダンジョン」の印
//   4. 演奏画面(30-rhythm-play.jsx)のつなぎ目・数えない階(片手だけ・助手・アシスト)・全国ランキングへ送らない
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let ng = 0;
const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note ? ` (${note})` : ''}`); };
const grab = (src, from, end = '\n};') => { const i = src.indexOf(from), j = src.indexOf(end, i); if (i < 0 || j < i) throw new Error(`見つからない: ${from}`); return src.slice(i, j + end.length); };
const grabLine = (src, from) => { const i = src.indexOf(from); if (i < 0) throw new Error(`見つからない: ${from}`); return src.slice(i, src.indexOf('\n', i)); };

const settings = read('monster-hero/src/parts/13-bgm-and-rhythm-settings.jsx');
const effects = read('monster-hero/src/parts/39-rhythm-dungeon-effects.jsx');
const play = read('monster-hero/src/parts/30-rhythm-play.jsx');
const storage = read('monster-hero/src/parts/25-storage.jsx');
const app = read('monster-hero/src/parts/60-app.jsx');
const screens = read('monster-hero/src/parts/29-rhythm-screens.jsx');

const store = {};
const ctx = { localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } }, Math, Date, Number, JSON, Object, Array, Set, Map, String, console };
vm.createContext(ctx);
vm.runInContext(read('monster-hero/data/rhythm-mode.js'), ctx);
const pieces = [
  grabLine(settings, 'const RHYTHM_JUDGMENT_IDS = '),
  grabLine(settings, 'const rhythmComboAfter = '),
  grab(settings, 'const rhythmCalculateScore = '),
  grabLine(settings, 'const RHYTHM_TICK_SCORE_WEIGHT='),
  grab(settings, 'const rhythmCalculateScoreTicks = '),
  grab(settings, 'const rhythmResultAchievements = '),
  grab(settings, 'const normalizeRhythmBestRecord = '),
  grab(settings, 'const mergeRhythmBestRecord = '),
  grabLine(settings, 'const RHYTHM_BEST_LEGACY_SHOWN = '),
  grab(settings, 'const RHYTHM_DUNGEON_BARE_BEST_KEY', '\n// 曲えらびで、その曲・難易度のベストがダンジョン'),
  grabLine(settings, 'const rhythmBestShowsDungeon = '),
  grab(effects, 'const rhythmDungeonBareOn = ', '\n// 演奏の終わりに結果へ入れる形'),
  grab(effects, 'const rhythmDungeonBareResult = '),
];
// normalizeRhythmBestRecords は曲の一覧を引くので、検査では渡した形をそのまま使う(曲の数に依らない)
vm.runInContext(`const normalizeRhythmBestRecords=(v)=>JSON.parse(JSON.stringify(v&&typeof v==='object'?v:{}));let __tagFn=()=>'';\n${pieces.join('\n').replace(/rhythmChartResetTag/g,'__tagFn')}\nthis.B={rhythmDungeonBareOn,rhythmDungeonBareStart,rhythmDungeonBareRest,rhythmDungeonBareTicks,rhythmDungeonBareJudge,rhythmDungeonBareScore,rhythmDungeonBareResult,rhythmCalculateScore,rhythmCalculateScoreTicks,rhythmResultAchievements,rhythmComboAfter,RHYTHM_DUNGEON_BARE_BEST_KEY,normalizeRhythmDungeonBareBest,rhythmDungeonBareBestMerge,rhythmBestRecordsWithDungeonBare,rhythmBestShowsDungeon,setTag:(f)=>{__tagFn=f;}};`, ctx);
const B = ctx.B;
const J = vm.runInContext('RHYTHM_JUDGMENTS', ctx);
const rate = (j) => J.find((x) => x.id === j).scoreRate;
const lifeAfter = vm.runInContext('rhythmLifeAfterWithMonsterAbilities', ctx);
const lift = (j, n) => (n >= 1 && j === 'BAD' ? 'GOOD' : n >= 2 && j === 'GOOD' ? 'GREAT' : j);

// ── 1. 演奏の数え方を小さく写した物(30-rhythm-play.jsx の applyJudgment・comboTicks と同じ順) ──
// notes … [{ j: 持ち上げる前の判定, pre: [{ ok, g }] 押さえている間の刻み, rest: 放したときに残る刻みの数, node }]
// opt … { lift, shield, startLife(0〜1000), scale(減りの倍率), heal(良い判定ごとの戻り), revive, bare(素の数えをするか) }
const simulate = (notes, opt = {}) => {
  const totalNotes = notes.length;
  const tickTotal = notes.reduce((s, n) => s + n.pre.length + n.rest, 0);
  const maxScore = 1000000;
  const run = { counts: Object.fromEntries(B.rhythmDungeonBareStart && Object.keys(B.rhythmDungeonBareStart().counts).map((k) => [k, 0])), combo: 0, maxCombo: 0, tickJust: 0, tickMiss: 0, nodeLoss: 0, life: opt.startLife ?? 1000, depleted: false, locked: 0, offset: 0, score: 0, revived: false, shieldUsed: 0, bare: opt.bare ? B.rhythmDungeonBareStart() : null };
  const args = () => ({ tickRules: true, tickJust: run.tickJust, nodeLoss: run.nodeLoss, tickTotal, totalNotes, maxScore });
  const ticks = (ok, drop) => {
    if (run.bare) B.rhythmDungeonBareTicks(run.bare, ok, drop, false);
    if (drop > 0) { run.tickMiss += drop; run.combo = 0; }
    if (ok > 0) { run.tickJust += ok; run.combo += ok; run.maxCombo = Math.max(run.maxCombo, run.combo); }
  };
  for (const n of notes) {
    const raw = n.j;
    let j = lift(raw, opt.lift || 0);
    if (opt.shield > 0 && j === 'MISS' && run.shieldUsed < opt.shield) { run.shieldUsed++; j = 'GOOD'; }
    for (const t of n.pre) { if (t.ok && n.node) run.nodeLoss += 1 - rate(t.g); ticks(t.ok ? 1 : 0, t.ok ? 0 : 1); }
    if (n.rest > 0) {
      if (run.bare) B.rhythmDungeonBareRest(run.bare, n.rest, j, raw, n.node);
      const bad = j === 'BAD' || j === 'MISS';
      if (!bad && n.node) run.nodeLoss += n.rest * (1 - rate(j));
      ticks(bad ? 0 : n.rest, bad ? n.rest : 0);
    }
    run.combo = B.rhythmComboAfter(run.combo, j); run.maxCombo = Math.max(run.maxCombo, run.combo); run.counts[j]++;
    if (run.bare) B.rhythmDungeonBareJudge(run.bare, raw, { abilities: null, songTimeMs: 0, scoreNow: () => B.rhythmDungeonBareScore(run.bare, args()) });
    const before = run.life;
    let life = lifeAfter(run.life, j, null, 0);
    if (life < before) life = Math.max(0, before - (before - life) * (opt.scale ?? 1));
    if (opt.heal > 0 && j !== 'BAD' && j !== 'MISS') life = Math.min(1000, life + opt.heal);
    run.life = life;
    let revived = false;
    if (opt.revive && run.life <= 0 && !run.revived) { run.revived = true; run.life = 300; revived = true; }
    const calc = Math.floor(B.rhythmCalculateScoreTicks({ judgments: run.counts, maxCombo: run.maxCombo, totalNotes, maxScore, tickJust: run.tickJust - run.nodeLoss, tickTotal }));
    if (!run.depleted) run.score = calc - run.offset;
    if (!run.depleted && run.life === 0) { run.depleted = true; run.locked = run.score; }
    if (revived && run.depleted && run.life > 0) { run.offset = Math.max(0, calc - run.locked); run.score = run.locked; run.depleted = false; }
  }
  const score = run.depleted ? run.locked : run.score;
  const ach = B.rhythmResultAchievements(run.counts, totalNotes, run.tickMiss, null);
  return { score, judgments: { ...run.counts }, maxCombo: run.maxCombo, cleared: run.life > 0, ...ach, bare: run.bare ? B.rhythmDungeonBareResult(run.bare, args(), { tickMiss: run.tickMiss, scoreVersion: 2 }) : null };
};
// 手を作る(決まった種で毎回同じ)
let seed = 12345; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const pick = (table) => { const r = rnd(); let a = 0; for (const [k, w] of table) { a += w; if (r < a) return k; } return table[table.length - 1][0]; };
const makeHand = (n, table) => Array.from({ length: n }, () => {
  const kind = rnd();
  const node = kind > 0.85, hold = kind > 0.6;
  const pre = hold ? Array.from({ length: Math.floor(rnd() * 4) }, () => ({ ok: rnd() > 0.1, g: pick([['MARVELOUS', 0.6], ['EXCELLENT', 0.2], ['GREAT', 0.15], ['GOOD', 0.05]]) })) : [];
  return { j: pick(table), pre, rest: hold ? 1 + Math.floor(rnd() * 3) : 0, node };
});
const same = (a, b) => a.score === b.score && a.maxCombo === b.maxCombo && a.cleared === b.cleared && a.fullCombo === b.fullCombo && JSON.stringify(a.judgments) === JSON.stringify(b.judgments);
const cases = [
  ['強化なし', { bare: true }],
  ['判定の幅＋ 1つ(BAD→GOOD)', { bare: true, lift: 1 }],
  ['判定の幅＋ 2つ(GOOD→GREAT も)', { bare: true, lift: 2 }],
  ['盾 3回(MISS→GOOD)', { bare: true, shield: 3 }],
  ['不屈(ライフ0から3割)・始まりのライフ6割・減り2倍', { bare: true, revive: true, startLife: 600, scale: 2 }],
  ['最大ライフ+(減り0.5倍)・回復・判定の幅＋・盾 を全部', { bare: true, lift: 2, shield: 2, scale: 0.5, heal: 15 }],
];
const hands = [
  ['うまい手', [['MARVELOUS', 0.7], ['EXCELLENT', 0.15], ['GREAT', 0.1], ['GOOD', 0.03], ['BAD', 0.01], ['MISS', 0.01]]],
  ['崩れる手(ふつうならライフ0で止まる)', [['MARVELOUS', 0.3], ['EXCELLENT', 0.1], ['GREAT', 0.1], ['GOOD', 0.1], ['BAD', 0.2], ['MISS', 0.2]]],
  ['FULL COMBO の手', [['MARVELOUS', 0.8], ['EXCELLENT', 0.2]]],
];
for (const [label, opt] of cases) {
  let all = true, detail = '';
  for (const [hl, table] of hands) {
    for (let k = 0; k < 20; k++) {
      const notes = makeHand(120 + Math.floor(rnd() * 200), table);
      if (table.length === 2) notes.forEach((x) => x.pre.forEach((t) => { t.ok = true; }));
      const normal = simulate(notes, {});
      const dg = simulate(notes, opt);
      if (!same(dg.bare, normal)) { all = false; detail = `${hl}: 素 ${dg.bare.score} / ふつう ${normal.score} / ダンジョンの演奏の点 ${dg.score}`; break; }
    }
    if (!all) break;
  }
  ok(`素の点 = 強化なしで同じ手を打ったふつうの点: ${label}`, all, detail);
}
{ // 強化が効いた階では、ダンジョンの演奏の点は素の点より高い(差し引けている)
  const notes = makeHand(200, hands[1][1]);
  const dg = simulate(notes, { bare: true, lift: 2, shield: 3, scale: 0.5, heal: 15 });
  ok('強化が効いた階は、演奏の点 > 素の点(強化のぶんを差し引いている)', dg.score > dg.bare.score, `${dg.score} > ${dg.bare.score}`);
  ok('ふつうならライフ0で止まる手は、素の点もクリアにならない', dg.bare.cleared === false && simulate(notes, {}).cleared === false);
}

// ── 2. 保存(新しいキーだけ・二重に数えない・壊れた値) ──
ok('新しいキーは mh_rhythm_dungeon_bare_best_v1', B.RHYTHM_DUNGEON_BARE_BEST_KEY === 'mh_rhythm_dungeon_bare_best_v1');
ok('新しいキーは今のキーと重ならない', !/'mh_rhythm_dungeon_bare_best_v1'/.test(storage) && (settings.match(/'mh_rhythm_dungeon_bare_best_v1'/g) || []).length === 1);
const emptyStore = B.normalizeRhythmDungeonBareBest(null);
ok('壊れた値・無い値は空から', JSON.stringify(emptyStore) === '{"v1":{},"v2":{}}' && JSON.stringify(B.normalizeRhythmDungeonBareBest({ v1: [1], v2: 'x' })) === '{"v1":{},"v2":{}}'
  && JSON.stringify(B.normalizeRhythmDungeonBareBest({ v2: { s1: { MASTER: 5, hard: { bestScore: 9 } } } })) === '{"v1":{},"v2":{}}');
const res1 = { score: 900000, judgments: { MARVELOUS: 10 }, maxCombo: 10, cleared: true, fullCombo: true, allExcellent: false, allMarvelous: false };
const s1 = B.rhythmDungeonBareBestMerge(null, 2, 's1', 'MASTER', res1);
const s2 = B.rhythmDungeonBareBestMerge(s1, 2, 's1', 'MASTER', res1);
ok('同じ結果を2回通しても値は増えない', JSON.stringify(s1) === JSON.stringify(s2) && s2.v2.s1.MASTER.bestScore === 900000);
const s3 = B.rhythmDungeonBareBestMerge(s2, 2, 's1', 'MASTER', { ...res1, score: 800000, fullCombo: false, cleared: false });
ok('低い点では上書きしない・取れた印は下げない', s3.v2.s1.MASTER.bestScore === 900000 && s3.v2.s1.MASTER.fullCombo === true && s3.v2.s1.MASTER.clear === true);
ok('元の値は書き換えない', JSON.stringify(s1) === JSON.stringify(s2) && s1 !== s2);
ok('点の物差しの版(v1/v2)を分ける', JSON.stringify(s1.v1) === '{}' && B.rhythmDungeonBareBestMerge(null, 1, 's1', 'HARD', res1).v1.s1.HARD.bestScore === 900000);

// ── 3. 見せる記録(高い方・印・「ダンジョン」の印・譜面の作り直し) ──
const rec = (score, marks = {}) => ({ bestScore: score, maxCombo: 50, played: score > 0, clear: false, fullCombo: false, allExcellent: false, allMarvelous: false, judgments: { MARVELOUS: 1, EXCELLENT: 0, GREAT: 0, GOOD: 0, BAD: 0, MISS: 0 }, ...marks });
const records = { s1: { EXPERT: rec(950000, { clear: true }), MASTER: rec(0) }, s2: { MASTER: rec(990000, { clear: true }) } };
const before = JSON.stringify(records);
const bareStore = B.rhythmDungeonBareBestMerge(B.rhythmDungeonBareBestMerge(null, 2, 's1', 'MASTER', res1), 2, 's2', 'MASTER', { ...res1, score: 700000, allMarvelous: true });
const shown = B.rhythmBestRecordsWithDungeonBare(records, bareStore, 2);
ok('いつもの記録は書き換えない', JSON.stringify(records) === before);
ok('素の点が高い所は素の点を見せる・クリアの印が立つ(次の難易度・HELL が開く)', shown.s1.MASTER.bestScore === 900000 && shown.s1.MASTER.clear === true && shown.s1.MASTER.fullCombo === true && !('chart' in shown.s1.MASTER));
ok('いつもの記録が高い所はいつもの点のまま・印はどちらかで取れていれば', shown.s2.MASTER.bestScore === 990000 && shown.s2.MASTER.allMarvelous === true && shown.s2.MASTER.clear === true);
ok('「ダンジョン」の印は素の点が高い所だけ', B.rhythmBestShowsDungeon('s1', 'MASTER') === true && B.rhythmBestShowsDungeon('s2', 'MASTER') === false && B.rhythmBestShowsDungeon('s1', 'EXPERT') === false);
ok('違う版(v1)の素の点は重ねない', B.rhythmBestRecordsWithDungeonBare(records, bareStore, 1).s1.MASTER.bestScore === 0);
B.setTag((song, diff) => (song === 's1' && diff === 'MASTER' ? 'r2' : ''));
ok('譜面を作り直したあとは、前の版の素の点を重ねない', B.rhythmBestRecordsWithDungeonBare(records, bareStore, 2).s1.MASTER.bestScore === 0);
B.setTag(() => '');
{
  const unlockBy = vm.runInContext('RHYTHM_DIFFICULTY_UNLOCK_BY', ctx);
  const target = Object.keys(unlockBy).find((d) => unlockBy[d] === 'MASTER');
  if (target) {
    const unlocked = vm.runInContext('rhythmDifficultyUnlocked', ctx);
    ok(`MASTER を素の点でクリアすると ${target} が開く(いつもの記録だけなら開かない)`, unlocked('s1', target, shown) === true && unlocked('s1', target, records) === false);
  }
}

// ── 4. 演奏画面などのつなぎ目 ──
ok('数えない階: 片手だけ・助手・アシスト・ビートクエスト', B.rhythmDungeonBareOn({ }, { chartCurses: 'swap,onehand' }) === 'onehand' && B.rhythmDungeonBareOn({}, { buddyLane: 2 }) === 'buddy'
  && B.rhythmDungeonBareOn({}, { assist: true }) === 'assist' && B.rhythmDungeonBareOn({ quest: {} }) === '' && B.rhythmDungeonBareOn(null) === '' && B.rhythmDungeonBareOn({}, { chartCurses: 'swap' }) === 'on');
const iLift = play.indexOf('const bareRaw=judgment;'), iLiftFn = play.indexOf('judgment=rhythmDungeonLiftJudgment(judgment,dg.judgeLift)');
ok('持ち上げる前の判定を控えてから「判定の幅＋」「盾」を通す', iLift > 0 && iLiftFn > iLift);
const iSet = play.indexOf('if(run.bare)note._rhythmBareJ=bareRaw;'), iTicks = play.indexOf('comboTicksRef.current(note,judgment);', iLift);
ok('残りの刻みの清算の前に、持ち上げる前の判定を渡す', iSet > iLift && iTicks > iSet);
const iJudge = play.indexOf('if(run.bare)rhythmDungeonBareJudge('), iCounts = play.indexOf('run.counts[judgment]++', iLift), iLife = play.indexOf('const lifeBefore=run.life;', iLift);
ok('ノーツの素の数えは本体の数え終わりのあと・ライフの前', iJudge > iCounts && iLife > iJudge);
ok('刻みの清算と刻みのコンボにつないでいる', /rhythmDungeonBareRest\(run\.bare,rest,judgment,note\._rhythmBareJ/.test(play) && /if\(run\.bare\)rhythmDungeonBareTicks\(run\.bare,ok,drop,/.test(play));
ok('素の数えは練習・タイミング合わせ・デバッグ演奏では作らない', /const bareOff=!tutorial&&!calibrating&&!debugPlay&&/.test(play) && /bare:bareOff==='on'\?rhythmDungeonBareStart\(\):null/.test(play));
ok('結果に dungeonBare(数えない階は dungeonBareOff)を入れる', /dungeonBare:rhythmDungeonBareResult\(run\.bare,bareScoreArgs\(run\)/.test(play) && /\{dungeonBareOff:run\.bareOff\}/.test(play));
const iDg = app.indexOf("if(rhythmPlay.from==='dungeon'){"), iRet = app.indexOf('return;', app.indexOf('rhythmDungeonFinishFloor(result)', iDg));
const dgBranch = app.slice(iDg, iRet);
ok('ダンジョンの分かれ目で新しいキーにだけ書く(いつもの自己ベスト・全国ランキングには書かない)', dgBranch.includes('saveRhythmDungeonBareBest(') && !dgBranch.includes('saveRhythmBestRecord(') && !dgBranch.includes('submitRhythmRankingScore('));
ok('見せる記録(loadRhythmBestRecordsNow)の最後に重ねる', /return rhythmBestRecordsWithDungeonBare\(shown,bare,tick\?2:1\);/.test(storage) && /storeSet\(RHYTHM_DUNGEON_BARE_BEST_KEY,rhythmDungeonBareBestMerge\(/.test(storage));
ok('新しいキーへ書くのは saveRhythmDungeonBareBest だけ', (storage + app + play).split('storeSet(RHYTHM_DUNGEON_BARE_BEST_KEY').length === 2);
ok('曲えらびのベストに「ダンジョン」の印', /rhythmBestShowsDungeon\(song\.songId,difficulty\.id\)&&<span data-rhythm-demo-dungeon-best/.test(screens));

console.log(ng ? `\nNG ${ng} 件` : '\nすべてOK');
process.exit(ng ? 1 : 0);
