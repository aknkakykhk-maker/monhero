#!/usr/bin/env node
// ビートダンジョンの「違う遊び」(r1210-101・社長の方向 r1210-102)の計算を確かめる。段1: 呪いの階・分かれ道・遊びの変わる強化
//   node tools/mode/rhythm-dungeon-v2-check.js
// 見ること: 公開の印が偽のあいだは出さない・印を入れずに始めた潜りは今と同じ・呪いの効き方・扉の作り方・歌わない部屋・新しい強化・保存の形
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let ng = 0;
const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note ? ` (${note})` : ''}`); };

const src = read('monster-hero/src/parts/39-rhythm-dungeon.jsx');
const ctx = { Math, Date, Number, JSON, Object, Array, Set, String };
vm.createContext(ctx);
vm.runInContext(`${src}\nthis.D={rhythmDungeonMergeBest,rhythmDungeonNewTitles,RHYTHM_DUNGEON_V2_RELEASE,RHYTHM_DUNGEON_BOONS,RHYTHM_DUNGEON_CURSES,RHYTHM_DUNGEON_ROOMS,rhythmDungeonNewRun,rhythmDungeonBoonChoices,rhythmDungeonNeedsDoors,rhythmDungeonDoorChoices,rhythmDungeonChooseDoor,rhythmDungeonSwapBoon,rhythmDungeonSkipSwap,rhythmDungeonCurseSettings,rhythmDungeonPlayConfig,rhythmDungeonScaleLife,rhythmDungeonAfterFloor,rhythmDungeonFloorScore,rhythmDungeonNormalizeRun,rhythmDungeonTakeBoon};`, ctx);
const D = ctx.D;
let seed = 11; const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// 公開の印と見る印
ok('公開の印は偽(段1〜5 をそろえて社長の OK のあとで真にする)', D.RHYTHM_DUNGEON_V2_RELEASE === false);
const screen = read('monster-hero/src/parts/80-screen-rhythm-dungeon.jsx');
ok('違う遊びは 公開の印 か デバッグの見る印(端末だけ)のときだけ', /const rhythmDungeonV2On = \(\) => RHYTHM_DUNGEON_V2_RELEASE \|\| rhythmDungeonV2PreviewOn\(\);/.test(screen) && screen.includes("'mh_rhythm_dungeon_v2_preview_proto'"));
ok('潜り始めに印を読んで run に入れる(途中で変えない)', /rhythmDungeonNewRun\(course, Date\.now\(\), day, rhythmDungeonV2On\(\)\)/.test(screen));

// 印を入れずに始めた潜り(今と同じ)
const old = D.rhythmDungeonNewRun('middle', 0, 'd');
ok('今の潜りには v2 の項目が無い', !('v2' in old) && !('doors' in old) && !('room' in old));
ok('今の潜りには扉が出ない', !D.rhythmDungeonNeedsDoors({ ...old, floor: 3 }));
let ch = new Set(); for (let i = 0; i < 40; i++) D.rhythmDungeonBoonChoices(old, rand).forEach((b) => ch.add(b));
ok('今の潜りには新しい強化が出ない', [...ch].every((id) => !D.RHYTHM_DUNGEON_BOONS.find((b) => b.id === id).v2), [...ch].join());
const oldCfg = D.rhythmDungeonPlayConfig(old);
ok('今の潜りの演奏の値は今と同じ(呪いの項目なし)', !('curses' in oldCfg) && !('noHeal' in oldCfg) && oldCfg.damageScale === 1);

// 違う遊びの潜り
let run = D.rhythmDungeonNewRun('middle', 0, 'd', true);
ok('v2 の潜りは印と空の扉を持つ', run.v2 === true && Array.isArray(run.doors) && run.room === null);
ch = new Set(); for (let i = 0; i < 80; i++) D.rhythmDungeonBoonChoices(run, rand).forEach((b) => ch.add(b));
ok('v2 の潜りには新しい強化(ボス殺し・予知・呪い返し・完璧の加護)も出る', ['bossguard', 'foresight', 'cursebreak', 'perfect'].every((id) => ch.has(id)));
ok('B1 とボスの階は扉なし(1本道)', !D.rhythmDungeonNeedsDoors(run) && !D.rhythmDungeonNeedsDoors({ ...run, floor: 5 }) && D.rhythmDungeonNeedsDoors({ ...run, floor: 2 }));
ok('強化を選んでいる間・曲が決まった後は扉を出さない', !D.rhythmDungeonNeedsDoors({ ...run, floor: 2, picksLeft: 1 }) && !D.rhythmDungeonNeedsDoors({ ...run, floor: 2, next: { songId: 'x' } }));

// 扉の作り方
let allNormal = true, kinds = new Set(), anteBad = false, twoAt2 = true, dbl = true;
for (let i = 0; i < 300; i++) {
  const f = 2 + (i % 17);
  const st = { ...run, floor: f, boons: i % 2 ? ['heal80'] : [] };
  const ds = D.rhythmDungeonDoorChoices(st, rand);
  if (!ds.some((d) => d.kind === 'normal')) allNormal = false;
  ds.forEach((d) => kinds.add(d.kind));
  if (ds.some((d) => d.kind === 'ante') && ((f + 1) % 5 !== 0 || !st.boons.length)) anteBad = true;
  if (f === 2 && ds.length !== 2) twoAt2 = false;
  if (f >= 20 && ds.some((d) => d.kind === 'curse' && d.curses.length !== 2)) dbl = false;
}
ok('扉には普通の部屋が必ず1つ(呪いを避けられる)', allNormal);
ok('扉の種類: 普通・呪い・休憩所・謎・番人の前室', ['normal', 'curse', 'rest', 'mystery', 'ante'].every((k) => kinds.has(k)), [...kinds].join());
ok('番人の前室は次がボスの階で強化を持っているときだけ', !anteBad);
ok('B2 は扉2つ・B3 から3つ', twoAt2);
ok('B20 から呪いの部屋は呪い2つ', dbl);
const seeing = D.rhythmDungeonDoorChoices({ ...run, floor: 3, boons: ['foresight'] }, rand, (s) => ({ songId: `s${s.used.length}`, owner: `o${s.used.length}`, diffId: 'HARD', level: 12 }));
ok('予知: 歌う扉の先の曲を先に決める(同じ曲は出さない)', seeing.filter((d) => d.kind !== 'rest' && d.kind !== 'ante' && !(d.kind === 'mystery' && d.inner === 'rest')).every((d) => d.pick) && new Set(seeing.filter((d) => d.pick).map((d) => d.pick.owner)).size === seeing.filter((d) => d.pick).length);

// 扉を選ぶ
const at3 = { ...run, floor: 3, cleared: 2, life: 500, maxLife: 1000, doors: [{ kind: 'rest' }, { kind: 'curse', curses: ['mirror'] }, { kind: 'mystery', inner: 'curse', curses: ['heavy'] }] };
const rest = D.rhythmDungeonChooseDoor(at3, 0);
ok('休憩所: 曲なしでライフ +300・1階進む(ビートPなし)', rest.state.life === 800 && rest.state.floor === 4 && rest.state.cleared === 3 && rest.state.points === at3.points && rest.state.floors.slice(-1)[0].room === 'rest');
const cur = D.rhythmDungeonChooseDoor(at3, 1);
ok('呪いの部屋: room に呪いが入る・階はまだ進まない', cur.state.room.kind === 'curse' && cur.state.room.curses.join() === 'mirror' && cur.state.floor === 3);
const mys = D.rhythmDungeonChooseDoor(at3, 2);
ok('謎の部屋: 決めてあった中身になる', mys.state.room.kind === 'curse' && mys.state.room.mystery === true && mys.state.room.curses.join() === 'heavy');
const ante = D.rhythmDungeonChooseDoor({ ...at3, floor: 4, doors: [{ kind: 'ante' }], boons: ['heal80', 'life200'], maxLife: 1200, life: 1100 }, 0);
ok('番人の前室: 1階進んで取り替えの画面へ', ante.state.swap === true && ante.state.floor === 5);
const sw = D.rhythmDungeonSwapBoon(ante.state, 'life200');
ok('前室: 手放すと3枚から選び直し・最大ライフ+200 を手放すと上限も戻る', sw.boons.join() === 'heal80' && sw.picksLeft === 1 && sw.maxLife === 1000 && sw.life === 1000 && !sw.swap);
ok('前室: そのままでも進める', D.rhythmDungeonSkipSwap(ante.state).swap === false);

// 呪いの効き方
const st0 = { mirrorChart: false, laneCover: 10, noteSpeed: 6, other: 1 };
const cs = D.rhythmDungeonCurseSettings(st0, ['mirror', 'sudden', 'fast']);
ok('呪いの設定: 左右反転・奥を40%隠す・速さ+3(元の設定は書き換えない)', cs.mirrorChart === true && cs.laneCover === 40 && cs.noteSpeed === 9 && cs.other === 1 && st0.mirrorChart === false);
ok('呪いの設定: ふだんミラーの人は反対になる・速さは12まで', D.rhythmDungeonCurseSettings({ mirrorChart: true, noteSpeed: 11 }, ['mirror', 'fast']).mirrorChart === false && D.rhythmDungeonCurseSettings({ noteSpeed: 11 }, ['fast']).noteSpeed === 12);
ok('呪いが無ければ同じ物を返す', D.rhythmDungeonCurseSettings(st0, []) === st0);
const heavyCfg = D.rhythmDungeonPlayConfig({ ...run, room: { kind: 'curse', curses: ['heavy', 'noheal'] } });
ok('重い一打: 減り ×1.5・回復なしの印を演奏へ', heavyCfg.damageScale === 1.5 && heavyCfg.noHeal === true && heavyCfg.curses.join() === 'heavy,noheal');
ok('回復なし: 演奏の中でライフが増えない(減りはそのまま)', D.rhythmDungeonScaleLife(500, 520, 1, true) === 500 && D.rhythmDungeonScaleLife(500, 450, 1, true) === 450 && D.rhythmDungeonScaleLife(500, 520, 1) === 520);
const bossCfg = D.rhythmDungeonPlayConfig({ ...run, floor: 5, boons: ['bossguard'] });
ok('ボス殺し: ボスの階だけ減りが半分', bossCfg.damageScale === 0.5 && D.rhythmDungeonPlayConfig({ ...run, floor: 4, boons: ['bossguard'] }).damageScale === 1);

// 1曲終えたあと
const cursed = { ...run, floor: 3, cleared: 2, room: { kind: 'curse', curses: ['mirror'] }, boons: ['heal80'] };
const a1 = D.rhythmDungeonAfterFloor(cursed, { score: 1000, maxCombo: 0, cleared: true }, 500, { songId: 's', diffId: 'HARD', level: 9 });
ok('呪い1つ: ビートP ×1.5(40 → 60)・階の記録に呪いを残す・部屋は空になる', a1.reward === 60 && a1.state.floors.slice(-1)[0].curses.join() === 'mirror' && a1.state.room === null);
const a2 = D.rhythmDungeonAfterFloor({ ...cursed, boons: ['cursebreak'] }, { score: 1000, maxCombo: 0, cleared: true }, 500);
ok('呪い返し: 呪いの階の点数 ×1.5・ビートP ×2', a2.state.score === 1500 && a2.reward === 80);
const a3 = D.rhythmDungeonAfterFloor({ ...cursed, room: { kind: 'curse', curses: ['noheal'] } }, { score: 1, cleared: true }, 500);
ok('回復なしの階: 階を越えても回復80 が入らない', a3.state.life === 500);
const a4 = D.rhythmDungeonAfterFloor({ ...run, floor: 2, boons: ['perfect'], life: 300 }, { score: 1, cleared: true, fullCombo: true }, 300);
ok('完璧の加護: FULL COMBO で越えるとライフ満タン', a4.state.life === a4.state.maxLife);
const a5 = D.rhythmDungeonAfterFloor({ ...run, floor: 2, boons: ['perfect'], life: 300 }, { score: 1, cleared: true, fullCombo: false }, 300);
ok('完璧の加護: FULL COMBO でなければそのまま', a5.state.life === 300);
const a6 = D.rhythmDungeonAfterFloor({ ...old, floor: 2 }, { score: 1000, cleared: true }, 500);
ok('今の潜りのごほうび・点数は今と同じ', a6.reward === 40 && a6.state.score === 1000 && !('room' in a6.state));

// 保存の形
const n1 = D.rhythmDungeonNormalizeRun({ ...cursed, day: 'd', doors: [{ kind: 'curse', curses: ['mirror', 'zzz'] }, { kind: 'xx' }, { kind: 'mystery', inner: 'bad' }], note: 5 }, 'd');
ok('保存: 知らない扉・知らない呪いは捨てる・謎の中身が壊れていたら普通', n1.v2 === true && n1.doors.length === 2 && n1.doors[0].curses.join() === 'mirror' && n1.doors[1].inner === 'normal' && !('note' in n1));
ok('保存: 部屋の呪いを持ち越す', n1.room.kind === 'curse' && n1.room.curses.join() === 'mirror');
ok('保存: 今の潜り(v2 なし)は項目を足さない', !('v2' in D.rhythmDungeonNormalizeRun({ ...old, day: 'd' }, 'd')));
ok('保存: 新しい保存キーは足していない(段1は mh_rhythm_dungeon_run_v1 に項目を足すだけ)', !/mh_rhythm_dungeon_(gear|loadout)/.test(src));

// 演奏の口
const play = read('monster-hero/src/parts/30-rhythm-play.jsx');
ok('演奏: 呪いの設定は dungeon.curses があるときだけ上書き', /dungeon&&Array\.isArray\(dungeon\.curses\)&&dungeon\.curses\.length&&typeof rhythmDungeonCurseSettings==='function'\?rhythmDungeonCurseSettings\(settingsIn,dungeon\.curses\):settingsIn/.test(play));
ok('演奏: 回復なしは dungeon のときだけ', /rhythmDungeonScaleLife\(lifeBefore,run\.life,dungeonRef\.current\.damageScale,dungeonRef\.current\.noHeal===true\)/.test(play));

// ===== ミハリの指摘と社長 r1211-002(深さは演奏した階だけ・見る印の回は記録に入れない) =====
ok('公開の前の v2 の潜りには preview の印', run.preview === true);
const er = { ...D.rhythmDungeonNewRun('endless', 0, 'd', true), preview: undefined };
const e1 = D.rhythmDungeonAfterFloor({ ...er, floor: 2 }, { score: 1, cleared: true }, 500);
ok('演奏して越えた階を played に数える', e1.state.played === 1);
const e2 = D.rhythmDungeonChooseDoor({ ...e1.state, floor: 3, picksLeft: 0, doors: [{ kind: 'rest' }] }, 0);
ok('歌わない部屋は played に数えない(地図の階の番号は進む)', e2.state.played === 1 && e2.state.cleared === 3);
const tz = Date.parse('2026-12-15T05:00:00+09:00');
const bp = D.rhythmDungeonMergeBest(null, { ...e2.state, played: 12, cleared: 15, ended: true, preview: false }, tz);
ok('無限回廊の記録の深さは演奏した階だけ(B15 まで潜って 12 階演奏 → 12)', bp.endless.depth === 12 && bp.endless.weekDepth === 12);
ok('称号の印も演奏した階で数える', D.rhythmDungeonNewTitles({}, { ...e2.state, played: 9, cleared: 11, preview: false }).length === 0);
ok('ダンジョン4段の記録は今のまま(地図の階)', D.rhythmDungeonMergeBest(null, { course: 'middle', v2: true, played: 3, cleared: 5, score: 1 }, tz).middle.depth === 5);
ok('見る印の回は記録・称号に入れない', D.rhythmDungeonMergeBest(null, { ...e2.state, played: 12, cleared: 15, preview: true }, tz).endless.runs === 0 && D.rhythmDungeonNewTitles({}, { ...e2.state, played: 30, preview: true }).length === 0);
ok('見る印の回は週間ランキングへ送らない', /patch\.last\.course === 'endless' && !patch\.last\.assisted && !patch\.last\.preview && submitter/.test(screen));
ok('保存: played と preview を持ち越す', D.rhythmDungeonNormalizeRun({ ...e2.state, day: 'd', preview: true }, 'd').played === 1 && D.rhythmDungeonNormalizeRun({ ...e2.state, day: 'd', preview: true }, 'd').preview === true);
console.log(ng ? `NG ${ng} 件` : '全部 OK');
process.exit(ng ? 1 : 0);
