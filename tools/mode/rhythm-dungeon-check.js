#!/usr/bin/env node
// ビートダンジョンの決まり(monster-hero/src/parts/39-rhythm-dungeon.jsx)の計算を確かめる(2026-12-10・r1209-017)。
//   node tools/mode/rhythm-dungeon-check.js
// 見ること: 社長の決めごと(終わりなし・ボス5階ごと・ごほうび +40/+100・力尽きても全部・回復2つ)、
// 演奏へ渡す値(ダンジョンでない演奏は今と同じ)、保存の形(壊れた値でも既定へ・今の mh_* を使わない)、
// 公開の印が偽のあいだは出さないこと、演奏(30-rhythm-play.jsx)の口が null のとき今と同じであること。
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let ng = 0;
const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note ? ` (${note})` : ''}`); };

const src = read('monster-hero/src/parts/39-rhythm-dungeon.jsx');
const store = {};
const ctx = { localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } }, Math, Date, Number, JSON, Object, Array, Set, String };
vm.createContext(ctx);
const songsSrc = read('monster-hero/data/rhythm-mode.js');
vm.runInContext(`${songsSrc}\nthis.__songs=RHYTHM_SONGS;this.__ids=RHYTHM_DEMO_SONG_IDS;`, ctx);
vm.runInContext(`${src}\nthis.D={RHYTHM_DUNGEON_PUBLIC_RELEASE,RHYTHM_DUNGEON_BEST_KEY,RHYTHM_DUNGEON_RUN_KEY,RHYTHM_DUNGEON_TITLES_KEY,RHYTHM_DUNGEON_BOONS,RHYTHM_DUNGEON_REWARD,rhythmDungeonIsBoss,rhythmDungeonFloorDiffs,rhythmDungeonPickSong,rhythmDungeonBoonChoices,rhythmDungeonNewRun,rhythmDungeonTakeBoon,rhythmDungeonPlayConfig,rhythmDungeonLiftJudgment,rhythmDungeonScaleLife,rhythmDungeonAfterFloor,rhythmDungeonFloorScore,rhythmDungeonUseRedraw,rhythmDungeonRetreat,rhythmDungeonWeekKey,rhythmDungeonNormalizeBest,rhythmDungeonMergeBest,rhythmDungeonNormalizeRun,rhythmDungeonNormalizeTitles,rhythmDungeonNewTitles,rhythmDungeonCourseReady};`, ctx);
const D = ctx.D;

// 公開の印
ok('公開の印は偽のまま(社長の OK と公開の PR まで)', D.RHYTHM_DUNGEON_PUBLIC_RELEASE === false);
const screen = read('monster-hero/src/parts/80-screen-rhythm-dungeon.jsx');
ok('出すのは 公開の印 か デバッグの見る印(端末だけ)のときだけ', /const rhythmDungeonOpen = \(\) => RHYTHM_DUNGEON_PUBLIC_RELEASE \|\| rhythmDungeonPreviewOn\(\);/.test(screen) && screen.includes("'mh_rhythm_dungeon_preview_proto'"));
const app = read('monster-hero/src/parts/60-app.jsx');
ok('モード選びの札は rhythmDungeonOpen() のときだけ', /onDungeon:\(typeof rhythmDungeonOpen==='function'&&rhythmDungeonOpen\(\)\)\?/.test(app));
ok('ダンジョンの演奏は自己ベスト・全国ランキングの前で抜ける', (() => { const i = app.indexOf("if(rhythmPlay.from==='dungeon'){"); const j = app.indexOf('saveRhythmBestRecord(rhythmBestRecords', i); const k = app.indexOf('submitRhythmRankingScore(rhythmPlay.song', i); return i > 0 && j > i && k > i && app.slice(i, j).includes('return;'); })());

// 保存キーは新しい物だけ
const keys = [D.RHYTHM_DUNGEON_BEST_KEY, D.RHYTHM_DUNGEON_RUN_KEY, D.RHYTHM_DUNGEON_TITLES_KEY];
const preview = 'mh_rhythm_dungeon_preview_proto';
ok('保存キーは mh_rhythm_dungeon_*_v1 の3つ', keys.every((k) => /^mh_rhythm_dungeon_[a-z]+_v1$/.test(k)), keys.join(' '));
const existing = (read('monster-hero/src/parts/25-storage.jsx') + read('monster-hero/src/parts/13-bgm-and-rhythm-settings.jsx'));
ok('保存キーが今のキーと重ならない', keys.every((k) => !existing.includes(`'${k}'`)));

// 社長の決めごと
ok('強化は6種類', D.RHYTHM_DUNGEON_BOONS.length === 6);
ok('回復の強化が2つ(最大ライフ+200・階ごとに回復80)', D.RHYTHM_DUNGEON_BOONS.filter((b) => b.heal).map((b) => b.id).join() === 'life200,heal80');
ok('ごほうびは「多め」 1階 +40・ボス +100', D.RHYTHM_DUNGEON_REWARD.floor === 40 && D.RHYTHM_DUNGEON_REWARD.boss === 100);
ok('ボスは5階ごと(終わりなし)', [5, 10, 15, 50].every(D.rhythmDungeonIsBoss) && ![1, 4, 6, 11].some(D.rhythmDungeonIsBoss));
ok('浅い道 B1 は HARD・B5 から EXPERT', D.rhythmDungeonFloorDiffs('shallow', 1).join() === 'HARD' && D.rhythmDungeonFloorDiffs('shallow', 5).join() === 'EXPERT');
ok('深い道 B1 は EXPERT・B30 は MASTER', D.rhythmDungeonFloorDiffs('deep', 1).join() === 'EXPERT' && D.rhythmDungeonFloorDiffs('deep', 30).join() === 'MASTER');

// 曲えらび: 深くなるほど Lv. が上がる・同じ曲が続けて出ない
const songs = ctx.__songs, ids = [...ctx.__ids];
let seed = 7; const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const avg = (course, floor) => { let s = 0; for (let i = 0; i < 60; i++) s += D.rhythmDungeonPickSong({ songs, pickableIds: ids, courseId: course, floor, rand }).level; return s / 60; };
const a1 = avg('shallow', 6), a2 = avg('shallow', 14);
ok('深くなるほど Lv. が上がる(浅い道 B6 → B14)', a2 > a1, `${a1.toFixed(1)} → ${a2.toFixed(1)}`);
let run = D.rhythmDungeonNewRun('shallow', 0, 'd');
const seen = new Set(); let dup = 0;
for (let f = 1; f <= 30; f++) { const p = D.rhythmDungeonPickSong({ songs, pickableIds: ids, courseId: 'deep', floor: f, usedOwners: [...seen], rand }); if (!p) { dup = -1; break; } if (seen.has(p.owner)) dup++; seen.add(p.owner); }
ok('30階潜っても同じ曲が出ない', dup === 0, `重なり ${dup}`);

// ライフと強化
const cfg0 = D.rhythmDungeonPlayConfig(run);
ok('始めはふつうの演奏と同じ(ライフ1000・倍率1・判定そのまま)', cfg0.startLife === 1000 && cfg0.damageScale === 1 && cfg0.judgeLift === 0);
run = { ...run, picksLeft: 1, life: 600 };
run = D.rhythmDungeonTakeBoon(run, 'life200');
ok('最大ライフ+200: 上限1200・いまも200戻る', run.maxLife === 1200 && run.life === 800 && run.picksLeft === 0);
const cfg1 = D.rhythmDungeonPlayConfig(run);
ok('上限1200のとき 中の値は割合・減りは 1000/1200', cfg1.startLife === 667 && Math.abs(cfg1.damageScale - 1000 / 1200) < 1e-9);
ok('判定の幅: 1つで BAD→GOOD・2つで GOOD→GREAT・MISS はそのまま', D.rhythmDungeonLiftJudgment('BAD', 1) === 'GOOD' && D.rhythmDungeonLiftJudgment('GOOD', 1) === 'GOOD' && D.rhythmDungeonLiftJudgment('GOOD', 2) === 'GREAT' && D.rhythmDungeonLiftJudgment('MISS', 2) === 'MISS');
ok('減りの倍率: 減るときだけ掛ける', D.rhythmDungeonScaleLife(500, 450, 2) === 400 && D.rhythmDungeonScaleLife(500, 600, 2) === 600 && D.rhythmDungeonScaleLife(30, 0, 2) === 0);

// 1階クリア → 回復80・×2 は外れる・ごほうび
run = { ...run, boons: [...run.boons, 'heal80', 'x2'] };
const r1 = D.rhythmDungeonAfterFloor(run, { score: 900000, maxCombo: 250, cleared: true }, 500, { songId: 's', diffId: 'HARD', level: 10 });
ok('クリアで次の階へ・ライフは割合を戻して回復80', r1.cleared && r1.state.floor === 2 && r1.state.life === 680, `life ${r1.state.life}`);
ok('点数×2 は次の階だけ(使ったら外れる)', !r1.state.boons.includes('x2') && r1.state.boons.includes('heal80'));
ok('この階の点数は×2', r1.state.score === 1800000);
ok('B1 のごほうびは +40・強化は1つ選ぶ', r1.reward === 40 && r1.state.picksLeft === 1);
const boss = D.rhythmDungeonAfterFloor({ ...r1.state, floor: 5 }, { score: 1, maxCombo: 0, cleared: true }, 100);
ok('ボスの階は +100・強化は2つ選ぶ', boss.reward === 100 && boss.state.picksLeft === 2);
const down = D.rhythmDungeonAfterFloor(boss.state, { score: 1, cleared: false }, 0);
ok('力尽きたら終わり・越えた階はそのまま・ごほうびは取り上げない', down.state.ended && down.state.down && down.state.cleared === 5 && down.reward === 0 && down.state.points === boss.state.points);
ok('コンボ倍率: 100コンボごとに +5%', D.rhythmDungeonFloorScore({ boons: ['combo'] }, { score: 1000000, maxCombo: 300 }) === 1150000);
ok('帰還は終わりの印だけ', D.rhythmDungeonRetreat(r1.state).ended === true && D.rhythmDungeonRetreat(r1.state).down === false);
const rd = D.rhythmDungeonUseRedraw({ ...r1.state, boons: ['redraw', 'heal80'], next: { songId: 'x' } });
ok('引き直しは1回使うと消える', !rd.boons.includes('redraw') && rd.next === null);
const ch = D.rhythmDungeonBoonChoices({ boons: ['wide', 'wide', 'redraw', 'x2'] }, rand);
ok('出す強化は3つ・持てる数を超える物は出さない', ch.length === 3 && !ch.includes('wide') && !ch.includes('redraw') && !ch.includes('x2'), ch.join());

// 保存の形
const nb = D.rhythmDungeonNormalizeBest({ shallow: { depth: 'x', score: -5 }, deep: null });
ok('記録: 壊れた値は0へ', nb.shallow.depth === 0 && nb.shallow.score === 0 && nb.deep.depth === 0);
const t0 = Date.parse('2026-12-14T05:00:00+09:00');
let best = D.rhythmDungeonMergeBest(nb, { course: 'shallow', cleared: 7, score: 100 }, t0);
best = D.rhythmDungeonMergeBest(best, { course: 'shallow', cleared: 7, score: 50 }, t0);
ok('記録: 深さ → 合計点の順で良い方を残す', best.shallow.depth === 7 && best.shallow.score === 100 && best.shallow.runs === 2);
ok('週は月曜4時で切り替わる', D.rhythmDungeonWeekKey(Date.parse('2026-12-14T03:59:00+09:00')) !== D.rhythmDungeonWeekKey(Date.parse('2026-12-14T04:00:00+09:00')));
const best2 = D.rhythmDungeonMergeBest(best, { course: 'shallow', cleared: 2, score: 9 }, t0 + 7 * 864e5);
ok('次の週は今週の記録だけ入れ替わる', best2.shallow.depth === 7 && best2.shallow.weekDepth === 2);
ok('途中の状態: 日が変わったら捨てる', D.rhythmDungeonNormalizeRun({ ...r1.state }, 'other') === null && D.rhythmDungeonNormalizeRun({ ...r1.state }, 'd') !== null);
ok('途中の状態: 壊れた値は捨てる', D.rhythmDungeonNormalizeRun({ v: 2 }) === null && D.rhythmDungeonNormalizeRun('x') === null);
ok('称号の印: B5・B10 を初めて越えたときだけ', D.rhythmDungeonNewTitles({ shallow: [5] }, { course: 'shallow', cleared: 12 }).join() === '10');

// 演奏の口(ダンジョンでないときは今と同じ)
const play = read('monster-hero/src/parts/30-rhythm-play.jsx');
ok('演奏: dungeon を受け取り、null なら ライフ1000 で始まる', /dungeon=null\}\)=>\{/.test(play) && /:RHYTHM_LIFE_MAX;/.test(play.slice(play.indexOf('const dungeonStartLife'), play.indexOf('const dungeonStartLife') + 220)));
ok('演奏: 判定の持ち上げは dungeon があるときだけ', /dg&&dg\.judgeLift>0&&typeof rhythmDungeonLiftJudgment/.test(play));
ok('演奏: ライフの倍率は dungeon があるときだけ', /dungeonRef\.current&&typeof rhythmDungeonScaleLife/.test(play));
ok('演奏: 結果に終わりのライフを足すのは dungeon のときだけ', /dungeonRef\.current\?\{dungeonEndLife/.test(play));
ok('演奏: ダンジョンでは NEW RECORD を出さず自己ベストを混ぜない', /const noBest=assistOn\|\|!!dungeonRef\.current;/.test(play));

// 難易度が開いていない人
const onlyHard = (id, d) => d === 'HARD';
ok('EXPERT を開いていなくても浅い道で遊べる(HARD を混ぜる)', D.rhythmDungeonCourseReady(songs, ids, 'shallow', onlyHard) && !!D.rhythmDungeonPickSong({ songs, pickableIds: ids, courseId: 'shallow', floor: 8, unlocked: onlyHard, rand }));
ok('MASTER を開いていなければ深い道は選べない', !D.rhythmDungeonCourseReady(songs, ids, 'deep', onlyHard));
console.log(ng ? `NG ${ng} 件` : '全部 OK');
process.exit(ng ? 1 : 0);
