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
const store = { mh_rhythm_hell_preview_proto: '1' }; // HELL の譜面を曲に見せる(デバッグの印と同じ)
const ctx = { localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } }, Math, Date, Number, JSON, Object, Array, Set, String };
vm.createContext(ctx);
const songsSrc = read('monster-hero/data/rhythm-mode.js');
vm.runInContext(`${songsSrc}\nthis.__songs=RHYTHM_SONGS;this.__hell=RHYTHM_HELL_CHARTS;this.__before=RHYTHM_CHART_LEVELS_BEFORE_20261228;this.__ids=RHYTHM_DEMO_SONG_IDS;`, ctx);
vm.runInContext(`${src}\nthis.D={rhythmDungeonOrderLevel,RHYTHM_DUNGEON_NEW_LEVEL_AT,rhythmDungeonCourseShown,RHYTHM_DUNGEON_PUBLIC_RELEASE,RHYTHM_DUNGEON_BEST_KEY,RHYTHM_DUNGEON_RUN_KEY,RHYTHM_DUNGEON_TITLES_KEY,RHYTHM_DUNGEON_BOONS,RHYTHM_DUNGEON_REWARD,rhythmDungeonIsBoss,rhythmDungeonFloorDiffs,rhythmDungeonPickSong,rhythmDungeonBoonChoices,rhythmDungeonNewRun,rhythmDungeonTakeBoon,rhythmDungeonPlayConfig,rhythmDungeonLiftJudgment,rhythmDungeonScaleLife,rhythmDungeonAfterFloor,rhythmDungeonFloorScore,rhythmDungeonUseRedraw,rhythmDungeonRetreat,rhythmDungeonWeekKey,rhythmDungeonNormalizeBest,rhythmDungeonMergeBest,rhythmDungeonNormalizeRun,rhythmDungeonNormalizeTitles,rhythmDungeonNewTitles,rhythmDungeonCourseReady,RHYTHM_DUNGEON_COURSES,RHYTHM_DUNGEON_TIER_IDS,RHYTHM_DUNGEON_DAILY_KEY,rhythmDungeonNormalizeDaily,rhythmDungeonLeft,rhythmDungeonUseOne,rhythmDungeonLeftAll,rhythmDungeonFloorNeed,rhythmDungeonNeedHow,rhythmDungeonPickChoices,rhythmDungeonPool};`, ctx);
const D = ctx.D;

// 公開の印
ok('公開の印は真(2026-12-10 社長の OK・ミハリの確認つきで公開)', D.RHYTHM_DUNGEON_PUBLIC_RELEASE === true);
const screen = read('monster-hero/src/parts/80-screen-rhythm-dungeon.jsx');
ok('出すのは 公開の印 か デバッグの見る印(端末だけ)のときだけ', /const rhythmDungeonOpen = \(\) => RHYTHM_DUNGEON_PUBLIC_RELEASE \|\| rhythmDungeonPreviewOn\(\);/.test(screen) && screen.includes("'mh_rhythm_dungeon_preview_proto'"));
const app = read('monster-hero/src/parts/60-app.jsx');
ok('モード選びの札は rhythmDungeonOpen() のときだけ', /onDungeon:\(typeof rhythmDungeonOpen==='function'&&rhythmDungeonOpen\(\)\)\?/.test(app));
ok('ダンジョンの演奏は自己ベスト・全国ランキングの前で抜ける', (() => { const i = app.indexOf("if(rhythmPlay.from==='dungeon'){"); const j = app.indexOf('saveRhythmBestRecord(rhythmBestRecords', i); const k = app.indexOf('submitRhythmRankingScore(rhythmPlay.song', i); return i > 0 && j > i && k > i && app.slice(i, j).includes('return;'); })());

// 保存キーは新しい物だけ
const keys = [D.RHYTHM_DUNGEON_BEST_KEY, D.RHYTHM_DUNGEON_RUN_KEY, D.RHYTHM_DUNGEON_TITLES_KEY, D.RHYTHM_DUNGEON_DAILY_KEY];
const preview = 'mh_rhythm_dungeon_preview_proto';
ok('保存キーは mh_rhythm_dungeon_*_v1 の4つ', keys.every((k) => /^mh_rhythm_dungeon_[a-z]+_v1$/.test(k)), keys.join(' '));
const existing = (read('monster-hero/src/parts/25-storage.jsx') + read('monster-hero/src/parts/13-bgm-and-rhythm-settings.jsx'));
ok('保存キーが今のキーと重ならない', keys.every((k) => !existing.includes(`'${k}'`)));

// 社長の決めごと
ok('今の潜りの強化は6種類(違う遊びの強化は v2 の印つき・rhythm-dungeon-v2-check.js)', D.RHYTHM_DUNGEON_BOONS.filter((b) => !b.v2).length === 6);
ok('回復の強化が2つ(最大ライフ+200・階ごとに回復80)', D.RHYTHM_DUNGEON_BOONS.filter((b) => b.heal).map((b) => b.id).join() === 'life200,heal80');
ok('ごほうびは「多め」 1階 +40・ボス +100', D.RHYTHM_DUNGEON_REWARD.floor === 40 && D.RHYTHM_DUNGEON_REWARD.boss === 100);
ok('ボスは5階ごと(終わりなし)', [5, 10, 15, 50].every(D.rhythmDungeonIsBoss) && ![1, 4, 6, 11].some(D.rhythmDungeonIsBoss));
const C = D.RHYTHM_DUNGEON_COURSES;
ok('段は4つ: 初級5階・中級10階・上級10階・HELL10階(社長の答え)', D.RHYTHM_DUNGEON_TIER_IDS.join() === 'beginner,middle,upper,hell' && [C.beginner.floors, C.middle.floors, C.upper.floors, C.hell.floors].join() === '5,10,10,10');
ok('段の難易度: 初級 NORMAL〜HARD・中級 HARD〜EXPERT・上級 EXPERT〜MASTER(前の形の回)・HELL は HELL だけ', `${C.beginner.low}-${C.beginner.high} ${C.middle.low}-${C.middle.high} ${C.upper.low}-${C.upper.high} ${C.hell.low}-${C.hell.high}` === 'NORMAL-HARD HARD-EXPERT EXPERT-MASTER HELL-HELL' && C.upper.range === 'EXPERT〜MASTER');
ok('上級は新しい形の回(total あり・週の区切り 12/21 4時から)だけ MASTER だけ(社長 12/17 r1217-006「週の切り替わりから新しい形」)・前の形の回は今の並び・開く条件は MASTER のまま', [1, 3, 4, 5].every((f) => D.rhythmDungeonFloorDiffs('upper', f, 5).join() === 'MASTER') && D.rhythmDungeonFloorDiffs('upper', 1).join() === 'EXPERT' && D.rhythmDungeonFloorDiffs('upper', 5).join() === 'MASTER' && D.rhythmDungeonCourseShown('upper', true).range === 'MASTER だけ' && D.rhythmDungeonCourseShown('upper', false).range === 'EXPERT〜MASTER' && C.upper.need === 'MASTER' && C.upper.floors === 10 && C.upper.perDay === 3);
ok('無限回廊の B11〜B20 は前の上級の並び(EXPERT〜MASTER)のまま: B11 は EXPERT・B14 は混ぜる・B15 から MASTER', D.rhythmDungeonFloorDiffs('endless', 11).join() === 'EXPERT' && D.rhythmDungeonFloorDiffs('endless', 13).join() === 'EXPERT' && D.rhythmDungeonFloorDiffs('endless', 14).join() === 'EXPERT,MASTER' && D.rhythmDungeonFloorDiffs('endless', 15).join() === 'MASTER' && D.rhythmDungeonFloorDiffs('endless', 20).join() === 'MASTER');
ok('1日の回数: ダンジョン各3回・無限回廊1回', D.RHYTHM_DUNGEON_TIER_IDS.every((id) => C[id].perDay === 3) && C.endless.perDay === 1 && C.endless.floors === 0);
ok('中級 B1 は HARD・B5 から EXPERT', D.rhythmDungeonFloorDiffs('middle', 1).join() === 'HARD' && D.rhythmDungeonFloorDiffs('middle', 5).join() === 'EXPERT');
ok('HELL の段はどの階も HELL だけ', [1, 4, 5, 10].every((f) => D.rhythmDungeonFloorDiffs('hell', f).join() === 'HELL'));
ok('無限回廊: B1 は HARD・B15 は MASTER・B40 も MASTER', D.rhythmDungeonFloorDiffs('endless', 1).join() === 'HARD' && D.rhythmDungeonFloorDiffs('endless', 15).join() === 'MASTER' && D.rhythmDungeonFloorDiffs('endless', 40).join() === 'MASTER');
// 曲えらび: 深くなるほど Lv. が上がる・同じ曲が続けて出ない
const songs = ctx.__songs, ids = [...ctx.__ids];
let seed = 7; const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const avg = (course, floor) => { let s = 0; for (let i = 0; i < 60; i++) s += D.rhythmDungeonPickSong({ songs, pickableIds: ids, courseId: course, floor, rand }).level; return s / 60; };
const a1 = avg('endless', 6), a2 = avg('endless', 18);
ok('深くなるほど Lv. が上がる(無限回廊 B6 → B18)', a2 > a1, `${a1.toFixed(1)} → ${a2.toFixed(1)}`);
// 前の形の回(12/17 の更新の前に始めて、階の数 total を持たずに保存された回)。更新のあとも前の形の10階のまま閉じる
const oldFormRun = (c) => { const r = { ...D.rhythmDungeonNewRun(c, 0, 'd') }; delete r.total; return r; };
let run = oldFormRun('middle');
const seen = new Set(); let dup = 0;
for (let f = 1; f <= 30; f++) { const p = D.rhythmDungeonPickSong({ songs, pickableIds: ids, courseId: 'endless', floor: f, usedOwners: [...seen], rand }); if (!p) { dup = -1; break; } if (seen.has(p.owner)) dup++; seen.add(p.owner); }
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
const nb = D.rhythmDungeonNormalizeBest({ middle: { depth: 'x', score: -5 }, endless: null });
ok('記録: 壊れた値は0へ', nb.middle.depth === 0 && nb.middle.score === 0 && nb.endless.depth === 0 && nb.hell.clears === 0);
const t0 = Date.parse('2026-12-14T05:00:00+09:00');
let best = D.rhythmDungeonMergeBest(nb, { course: 'endless', cleared: 7, score: 100 }, t0);
best = D.rhythmDungeonMergeBest(best, { course: 'endless', cleared: 7, score: 50 }, t0);
ok('記録: 深さ → 合計点の順で良い方を残す', best.endless.depth === 7 && best.endless.score === 100 && best.endless.runs === 2);
// 2026-12-22 の Lv. の付け直し: 曲の並びは週の区切り(12/28 月曜4時・日本時間)まで前の Lv. のまま。切り替わりは週間ランキングの週の頭と同じ
{const at=D.RHYTHM_DUNGEON_NEW_LEVEL_AT,rows=Object.entries(ctx.__before).flatMap(([id,r])=>Object.entries(r).map(([d,v])=>[id,d,v,d==='HELL'?ctx.__hell[id]:ctx.__songs.find(x=>x.songId===id).difficulties[d]]));
  ok('Lv. の付け直しは 2026-12-28 04:00 日本時間・週の頭から',at===Date.parse('2026-12-28T04:00:00+09:00')&&D.rhythmDungeonWeekKey(at-1)!==D.rhythmDungeonWeekKey(at));
  ok('それまでは前の Lv.、そこからは表示の Lv. で並べる',rows.length===112&&rows.every(([id,d,v,c])=>v!==c.level&&D.rhythmDungeonOrderLevel(id,d,c,at-1)===v&&D.rhythmDungeonOrderLevel(id,d,c,at)===c.level),`${rows.length}譜面`);
  ok('付け直していない譜面は、いつでも表示の Lv.',D.rhythmDungeonOrderLevel('evans','MASTER',{level:43},at-1)===43);}
ok('週は月曜4時で切り替わる', D.rhythmDungeonWeekKey(Date.parse('2026-12-14T03:59:00+09:00')) !== D.rhythmDungeonWeekKey(Date.parse('2026-12-14T04:00:00+09:00')));
const best2 = D.rhythmDungeonMergeBest(best, { course: 'endless', cleared: 2, score: 9 }, t0 + 7 * 864e5);
ok('次の週は今週の記録だけ入れ替わる', best2.endless.depth === 7 && best2.endless.weekDepth === 2);
ok('途中の状態: 日が変わったら捨てる', D.rhythmDungeonNormalizeRun({ ...r1.state }, 'other') === null && D.rhythmDungeonNormalizeRun({ ...r1.state }, 'd') !== null);
ok('途中の状態: 壊れた値は捨てる', D.rhythmDungeonNormalizeRun({ v: 2 }) === null && D.rhythmDungeonNormalizeRun('x') === null);
ok('称号の印: 無限回廊は 10・20・30 階を初めて越えたときだけ', D.rhythmDungeonNewTitles({ endless: [10] }, { course: 'endless', cleared: 22 }).join() === '20');

// 演奏の口(ダンジョンでないときは今と同じ)
const play = read('monster-hero/src/parts/30-rhythm-play.jsx');
ok('演奏: dungeon を受け取り、null なら ライフ1000 で始まる', /dungeon=null\}\)=>\{/.test(play) && /:RHYTHM_LIFE_MAX;/.test(play.slice(play.indexOf('const dungeonStartLife'), play.indexOf('const dungeonStartLife') + 220)));
ok('演奏: 判定の持ち上げは dungeon があるときだけ', /dg&&dg\.judgeLift>0&&typeof rhythmDungeonLiftJudgment/.test(play));
ok('演奏: ライフの倍率は dungeon があるときだけ', /dungeonRef\.current&&typeof rhythmDungeonScaleLife/.test(play));
ok('演奏: 結果に終わりのライフを足すのは dungeon のときだけ', /dungeonRef\.current\?\{dungeonEndLife/.test(play));
ok('演奏: ダンジョンでは NEW RECORD を出さず自己ベストを混ぜない', /const noBest=assistOn\|\|!!dungeonRef\.current;/.test(play));

// 難易度が開いていない人
const onlyEasy = (id, d) => d === 'NORMAL' || d === 'HARD';
ok('始めたばかりでも初級・中級・無限回廊は遊べる', ['beginner', 'middle', 'endless'].every((c) => D.rhythmDungeonCourseReady(songs, ids, c, onlyEasy)) && !!D.rhythmDungeonPickSong({ songs, pickableIds: ids, courseId: 'middle', floor: 8, unlocked: onlyEasy, rand }));
ok('MASTER・HELL を開いていなければ上級・HELL の段は選べない', !D.rhythmDungeonCourseReady(songs, ids, 'upper', onlyEasy) && !D.rhythmDungeonCourseReady(songs, ids, 'hell', onlyEasy));
const hellOwners = new Set(D.rhythmDungeonPool(songs, ids, ['HELL']).map((p) => p.owner)).size;
ok('HELL の段の10階を、別々の曲で組める(HELL の譜面がある曲が10曲以上)', hellOwners >= 10, `${hellOwners}曲`);
ok('HELL の段で出るのは HELL の譜面だけ', (() => { for (let f = 1; f <= 10; f++) { const p = D.rhythmDungeonPickSong({ songs, pickableIds: ids, courseId: 'hell', floor: f, rand }); if (!p || p.diffId !== 'HELL') return false; } return true; })());
// 踏破
let r10 = { ...oldFormRun('middle'), floor: 10 };
const fin = D.rhythmDungeonAfterFloor(r10, { score: 5, maxCombo: 0, cleared: true }, 500);
ok('最後の階を越えたら踏破(潜りは終わり・強化は選ばない・ボスのごほうび)', fin.state.ended && fin.state.conquered && !fin.state.down && fin.state.cleared === 10 && fin.state.picksLeft === 0 && fin.reward === 100);
ok('踏破の印は初めてのときだけ', D.rhythmDungeonNewTitles({}, fin.state).join() === 'clear' && D.rhythmDungeonNewTitles({ middle: ['clear'] }, fin.state).length === 0);
const bestC = D.rhythmDungeonMergeBest(null, fin.state, t0);
ok('踏破の回数を数える', bestC.middle.clears === 1 && bestC.middle.depth === 10);
const e5 = D.rhythmDungeonAfterFloor({ ...D.rhythmDungeonNewRun('endless', 0, 'd'), floor: 50 }, { score: 5, cleared: true }, 500);
ok('無限回廊は踏破にならない', !e5.state.ended && e5.state.floor === 51);
// 1日の回数
let daily = D.rhythmDungeonNormalizeDaily({ day: 'x', counts: { middle: 3 } }, 'd');
ok('日が変われば回数は0から', D.rhythmDungeonLeft(daily, 'middle') === 3);
daily = D.rhythmDungeonUseOne(D.rhythmDungeonUseOne(D.rhythmDungeonUseOne(daily, 'middle'), 'middle'), 'middle');
ok('各3回使うと残り0・ほかの段は残る', D.rhythmDungeonLeft(daily, 'middle') === 0 && D.rhythmDungeonLeft(daily, 'upper') === 3);
ok('無限回廊は1日1回', D.rhythmDungeonLeft(D.rhythmDungeonUseOne(daily, 'endless'), 'endless') === 0);
ok('回数の値が壊れていても0から', D.rhythmDungeonLeft(D.rhythmDungeonNormalizeDaily({ day: 'd', counts: { middle: 'x' } }, 'd'), 'middle') === 3);
// 週間ランキング(無限回廊)の SQL と通信
const sql = read('docs/sql/rhythm-dungeon/RHYTHM_DUNGEON_WEEKLY_APPLY.sql');
const sqlBody = sql.replace(/--[^\n]*/g, '').replace(/on commit drop/gi, ''); // 一時の表を片づける決まった書き方は除く
ok('SQL: 足すだけ(DROP・DELETE・TRUNCATE・ALTER TABLE の既存の表を書き換えない)', !/\b(drop|delete|truncate)\b/i.test(sqlBody) && !/alter table public\.(?!rhythm_dungeon_weekly\b)/i.test(sqlBody));
ok('SQL: 表へ直接書かせず、鍵の指紋(md5)を確かめる関数だけが書く', /revoke all on public\.rhythm_dungeon_weekly from anon, authenticated/.test(sql) && /key_hash <> md5\(p_key\)/.test(sql) && !/grant (insert|update|delete)/i.test(sql));
ok('SQL: key_hash は読ませない', /grant select \(breeder_id, week, user_name, icon, profile_frame, depth, score, updated_at\)/.test(sql));
ok('SQL: 既存の表の件数が変わったら止める', /既存の表の件数が変わりました/.test(sql) && /public\.rankings/.test(sql));
ok('SQL: 週は月曜4時(日本時間)・受け付けは今週と先週だけ', /date_trunc\('week', \(now\(\) at time zone 'Asia\/Tokyo'\) - interval '4 hours'\)/.test(sql) && /p_week not in \(wk, wk - 7\)/.test(sql));
ok('SQL: 同じ週は良い方(深さ → 合計点)だけを残す', /\(p_depth, p_score\) > \(cur\.depth, cur\.score\)/.test(sql));
const api = read('monster-hero/src/parts/39-rhythm-dungeon-rank-api.jsx');
ok('通信: 書くのは rpc の put だけ(素潜り rhythm_dungeon_weekly_put・装備あり rhythm_dungeon_weekly_gear_put。表へ直接 POST しない)', /put: 'rhythm_dungeon_weekly_put'/.test(api) && /put: 'rhythm_dungeon_weekly_gear_put'/.test(api) && /rpc\/\$\{rhythmDungeonWeeklyNames\(geared\)\.put\}/.test(api) && !/method: 'POST'[^\n]*rest\/v1\/\$\{(RHYTHM_DUNGEON_WEEKLY_TABLE|names\.table)\}/.test(api) && !/rest\/v1\/rankings/.test(api));
ok('通信: 表が無い環境では以後アクセスしない', /_rhythmDungeonWeeklyUnavailable = true/.test(api));
const kb = D.rhythmDungeonNormalizeBest({ k: 'a'.repeat(30), middle: { depth: 3 } });
ok('記録: 持ち主の鍵 k を持ち越す・形が違う鍵は捨てる', kb.k === 'a'.repeat(30) && D.rhythmDungeonNormalizeBest({ k: 'x y' }).k === undefined && D.rhythmDungeonMergeBest(kb, { course: 'endless', cleared: 2, score: 1 }, t0).k === 'a'.repeat(30));
ok('本体: 送るのは無限回廊を終えたときだけ・今週の記録だけ', /patch\.last && patch\.last\.course === 'endless' && !patch\.last\.assisted && !patch\.last\.preview && !patch\.last\.crossed && submitter/.test(screen) && /row\.week !== week/.test(app));
// アシストモードで遊んだ回(社長 2026-12-10「ランキングへ送らない」・自己ベストもふつうの曲と同じ)
const as1 = D.rhythmDungeonAfterFloor({ ...D.rhythmDungeonNewRun('endless', 0, 'd'), floor: 12 }, { score: 9, cleared: true, assist: true }, 500);
ok('アシストの階が1つでもあればその回に印・ごほうびは入る', as1.state.assisted === true && as1.reward === 40);
const as2 = D.rhythmDungeonAfterFloor(as1.state, { score: 9, cleared: true }, 500);
ok('印は潜りが終わるまで消えない', as2.state.assisted === true && D.rhythmDungeonNormalizeRun({ ...as2.state, day: 'd' }, 'd').assisted === true);
const asBest = D.rhythmDungeonMergeBest({ endless: { depth: 3, week: 'x' } }, { ...as2.state, ended: true }, t0);
ok('アシストの回は記録(最深・今週)に入れない', asBest.endless.depth === 3 && asBest.endless.week === 'x' && asBest.endless.runs === 0);
ok('アシストの回は称号の印も付けない', D.rhythmDungeonNewTitles({}, { ...as2.state, cleared: 30 }).length === 0 && D.rhythmDungeonNewTitles({}, { course: 'middle', conquered: true, cleared: 10, assisted: true }).length === 0);
ok('アシストの回は週間ランキングへ送らない', /patch\.last\.course === 'endless' && !patch\.last\.assisted && !patch\.last\.preview && !patch\.last\.crossed && submitter/.test(screen));
ok('ふつうの回は印なし', D.rhythmDungeonNewRun('endless', 0, 'd').assisted === false && D.rhythmDungeonAfterFloor(D.rhythmDungeonNewRun('endless', 0, 'd'), { score: 1, cleared: true }, 500).state.assisted === false);

// 出せる曲が無い階は、理由と開き方を出す(2026-12-26 社長 r1226-038: EXPERT が1曲も開いていないと無限の B11 から先が0曲で、押しても何も起きなかった)
{
  const openEx = (n) => { const ex = new Set(ids.slice(0, n)); return (id, d) => ['EASY', 'NORMAL', 'HARD'].includes(d) || (['EXPERT', 'MASTER'].includes(d) && ex.has(id)); };
  const un0 = openEx(0);
  const floors = Array.from({ length: 60 }, (_, i) => i + 1);
  const needAt = (courseId, floor, unlocked, total = 0) => D.rhythmDungeonFloorNeed({ songs, pickableIds: ids, courseId, floor, total, unlocked });
  const countAt = (courseId, floor, unlocked, total = 0) => D.rhythmDungeonPickChoices({ songs, pickableIds: ids, courseId, floor, total, usedOwners: ids, unlocked, rand }).length;
  ok('EXPERT が0曲: 無限の B1〜B10 は進める・B11 から先は EXPERT が要ると出す', floors.every((f) => needAt('endless', f, un0) === (f <= 10 ? '' : 'EXPERT')));
  ok('EXPERT が1曲でも開けば、無限のどの階も進める', [1, 2, 10].every((n) => floors.every((f) => needAt('endless', f, openEx(n)) === '')));
  ok('案内が出る階と、曲が出ない階がいつも同じ(押しても何も起きない階を作らない)', [0, 1, 3].every((n) => [['beginner', 3], ['middle', 3], ['upper', 5], ['hell', 5], ['endless', 0]].every(([c, t]) => (t ? floors.slice(0, t) : floors).every((f) => (needAt(c, f, openEx(n), t) !== '') === (countAt(c, f, openEx(n), t) === 0)))));
  ok('上級・HELL で曲が無くなったら、MASTER・HELL が要ると出す', needAt('upper', 1, un0, 5) === 'MASTER' && needAt('hell', 1, un0, 5) === 'HELL');
  ok('開き方は、本物の開く条件の表から出す', /RHYTHM_DIFFICULTY_UNLOCK_BY\[need\]/.test(src) && /EXPERT:'HARD'/.test(songsSrc));
  ok('案内は無限の入口と階の地図に出る・分かれ道より先に出す', (screen.match(/<RhythmDungeonNeed /g) || []).length === 2 && screen.includes('if (!need && doorsOpen && rhythmDungeonNeedsDoors(run)'));
  ok('進めない時の下のボタンは、本当の戻り先を出す(ミッションから来た時は「ミッションへ」)', screen.includes("data-rhythm-dungeon-need-leave disabled={busy} onClick={onBack}>{backLabel.replace(/戻る$/, '')}</PlateButton>") && /backLabel=\{missionBackLabel\('RHYTHM_DUNGEON','モード選びへ戻る'\)\}/.test(app));
  // 今日の残り: いま入れる段だけ
  const day0 = D.rhythmDungeonNormalizeDaily(null, 'd'); const r0 = Object.fromEntries(Object.keys(C).map((id) => [id, D.rhythmDungeonCourseReady(songs, ids, id, un0)]));
  ok('今日の残りは、いま入れる段だけを数える(初級3+中級3+無限1=7・全部開いていれば13)', D.rhythmDungeonLeftAll(day0, r0) === 7 && D.rhythmDungeonLeftAll(day0, Object.fromEntries(Object.keys(C).map((id) => [id, true]))) === 13, `${D.rhythmDungeonLeftAll(day0, r0)}`);
  ok('使った回数は合計から引く・まだ入れない段は引かない', D.rhythmDungeonLeftAll(D.rhythmDungeonUseOne(day0, 'middle'), r0) === 6 && D.rhythmDungeonLeftAll(day0, null) === 0);
}
console.log(ng ? `NG ${ng} 件` : '全部 OK');
process.exit(ng ? 1 : 0);
