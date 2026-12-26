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
vm.runInContext(`${src}\nthis.D={rhythmDungeonBoonGroups,rhythmDungeonLootFull,rhythmDungeonForgeNextText,RHYTHM_DUNGEON_GEAR_BASES,rhythmDungeonCalmNotes,rhythmDungeonV2Released,RHYTHM_DUNGEON_V2_START_AT,rhythmDungeonCrossedV2Start,rhythmDungeonWeekKey,rhythmDungeonShopCan,rhythmDungeonShopBuy,rhythmDungeonShopLeave,RHYTHM_DUNGEON_SHOP_PRICES,RHYTHM_DUNGEON_SHOP_HEAL,rhythmDungeonBuddyLane,rhythmDungeonBuddyNotes,rhythmDungeonTransformChart,rhythmDungeonNoteSpan,RHYTHM_DUNGEON_QUIET_ROOMS,rhythmDungeonNewTitles,rhythmDungeonPlayGain,rhythmDungeonBossRoom,rhythmDungeonScrollTable,RHYTHM_DUNGEON_BOSS_FX,RHYTHM_DUNGEON_GUARD_HP,rhythmDungeonNormalizeGear,rhythmDungeonNormalizeLoadout,rhythmDungeonCarryIn,rhythmDungeonBringHome,rhythmDungeonSalvage,rhythmDungeonForge,rhythmDungeonForgeCost,rhythmDungeonSetLoadout,rhythmDungeonSeeItem,rhythmDungeonToggleLock,rhythmDungeonMergeBest,rhythmDungeonNormalizeBest,RHYTHM_DUNGEON_BAG_MAX,RHYTHM_DUNGEON_GEAR_BASES,RHYTHM_DUNGEON_RARITIES,rhythmDungeonRollItem,rhythmDungeonFloorDrop,rhythmDungeonAddLoot,rhythmDungeonEquip,rhythmDungeonGearStats,rhythmDungeonItemLines,rhythmDungeonNormalizeItem,RHYTHM_DUNGEON_V2_RELEASE,RHYTHM_DUNGEON_BOONS,RHYTHM_DUNGEON_CURSES,RHYTHM_DUNGEON_ROOMS,rhythmDungeonNewRun,rhythmDungeonBoonChoices,rhythmDungeonNeedsDoors,rhythmDungeonDoorChoices,rhythmDungeonChooseDoor,rhythmDungeonSwapBoon,rhythmDungeonSkipSwap,rhythmDungeonCurseSettings,rhythmDungeonPlayConfig,rhythmDungeonScaleLife,rhythmDungeonAfterFloor,rhythmDungeonFloorScore,rhythmDungeonNormalizeRun,rhythmDungeonTakeBoon,rhythmDungeonActiveCurses,rhythmDungeonGuardHp,rhythmDungeonSapOf,rhythmDungeonMixScroll,rhythmDungeonChartScroll,RHYTHM_DUNGEON_LOOT_RUN_MAX,RHYTHM_DUNGEON_BOONS_AFTER_ONLY};`, ctx);
const D = ctx.D;
let seed = 11; const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// 公開の印と見る印
// 公開(社長 r1211-005): 12/14(月)4:00 日本時間 = 週間ランキングの区切りから時刻で切り替える
const T0 = D.RHYTHM_DUNGEON_V2_START_AT;
ok('公開の始まりは 2026-12-14 04:00 日本時間', D.RHYTHM_DUNGEON_V2_RELEASE === true && T0 === Date.parse('2026-12-14T04:00:00+09:00'));
ok('始まりは週間ランキングの週の頭(前の1ミリ秒は前の週・そこから1週間は同じ週)', D.rhythmDungeonWeekKey(T0 - 1) !== D.rhythmDungeonWeekKey(T0) && D.rhythmDungeonWeekKey(T0) === '2026-12-14' && D.rhythmDungeonWeekKey(T0 + 7 * 864e5 - 1) === '2026-12-14');
ok('始まる前は出さない・始まったら出す(時刻で決める)', !D.rhythmDungeonV2Released(T0 - 1) && D.rhythmDungeonV2Released(T0) && D.rhythmDungeonV2Released(T0 + 864e5));
ok('始まる前に始めた違う遊び(見る印)の潜りは記録に入れない・始まってからの潜りは入れる', D.rhythmDungeonNewRun('endless', T0 - 1, 'd', true).preview === true && !('preview' in D.rhythmDungeonNewRun('endless', T0, 'd', true)));
ok('始まりをまたいだ回は crossed(記録・週間ランキングに入れない)', D.rhythmDungeonCrossedV2Start({ startedAt: T0 - 60000 }, T0 + 60000) && !D.rhythmDungeonCrossedV2Start({ startedAt: T0 + 1 }, T0 + 60000) && !D.rhythmDungeonCrossedV2Start({ startedAt: T0 - 60000 }, T0 - 1) && !D.rhythmDungeonCrossedV2Start({ startedAt: 0 }, T0 + 1)
  && D.rhythmDungeonMergeBest(null, { course: 'endless', cleared: 5, score: 9, crossed: true }, T0 + 1).endless.runs === 0);
const screen = read('monster-hero/src/parts/80-screen-rhythm-dungeon.jsx');
ok('違う遊びは 公開の印 か デバッグの見る印(端末だけ)のときだけ', /const rhythmDungeonV2On = \(\) => rhythmDungeonV2Released\(\) \|\| rhythmDungeonV2PreviewOn\(\);/.test(screen) && screen.includes("'mh_rhythm_dungeon_v2_preview_proto'"));
ok('潜り始めに印を読んで run に入れる(途中で変えない)', /rhythmDungeonNewRun\(course, Date\.now\(\), day, rhythmDungeonV2On\(\)(, rhythmDungeonShortPreviewOn\(\))?\)/.test(screen));

// 印を入れずに始めた潜り(今と同じ)
// 前の形の段の回(12/17 の更新の前に始めて、階の数 total を持たずに保存された回)。この検査は前の形の10階の扉・部屋を確かめる
const oldFormNew = (...a) => { const r = { ...D.rhythmDungeonNewRun(...a) }; delete r.total; return r; };
const old = oldFormNew('middle', 0, 'd');
ok('今の潜りには v2 の項目が無い', !('v2' in old) && !('doors' in old) && !('room' in old));
ok('今の潜りには扉が出ない', !D.rhythmDungeonNeedsDoors({ ...old, floor: 3 }));
let ch = new Set(); for (let i = 0; i < 40; i++) D.rhythmDungeonBoonChoices(old, rand).forEach((b) => ch.add(b));
ok('今の潜りには新しい強化が出ない', [...ch].every((id) => !D.RHYTHM_DUNGEON_BOONS.find((b) => b.id === id).v2), [...ch].join());
const oldCfg = D.rhythmDungeonPlayConfig(old);
ok('今の潜りの演奏の値は今と同じ(呪いの項目なし)', !('curses' in oldCfg) && !('noHeal' in oldCfg) && oldCfg.damageScale === 1);

// 違う遊びの潜り
let run = oldFormNew('middle', 0, 'd', true);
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
ok('予知: 歌う扉の先の曲を先に決める(同じ曲は出さない)', seeing.filter((d) => !['rest', 'ante', 'altar', 'shop', 'helper'].includes(d.kind) && !(d.kind === 'mystery' && d.inner === 'rest')).every((d) => d.pick) && new Set(seeing.filter((d) => d.pick).map((d) => d.pick.owner)).size === seeing.filter((d) => d.pick).length);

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
ok('保存: 新しい保存キーは mh_rhythm_dungeon_gear_v1・mh_rhythm_dungeon_loadout_v1 の2つ(段3)と図鑑 mh_rhythm_dungeon_collection_v1(ハクスラの追加 r1211-012)と、新しい階の数の自己ベスト mh_rhythm_dungeon_best_short_v1・持ち帰りの印 mh_rhythm_dungeon_home_v1(12/17)だけ', /RHYTHM_DUNGEON_GEAR_KEY = 'mh_rhythm_dungeon_gear_v1'/.test(src) && /RHYTHM_DUNGEON_LOADOUT_KEY = 'mh_rhythm_dungeon_loadout_v1'/.test(src) && /RHYTHM_DUNGEON_CODEX_KEY = 'mh_rhythm_dungeon_collection_v1'/.test(src) && /RHYTHM_DUNGEON_BEST_SHORT_KEY = 'mh_rhythm_dungeon_best_short_v1'/.test(src) && /RHYTHM_DUNGEON_HOME_KEY = 'mh_rhythm_dungeon_home_v1'/.test(src) && (src.match(/_KEY = 'mh_/g) || []).length === 9);

// 演奏の口
const play = read('monster-hero/src/parts/30-rhythm-play.jsx');
ok('演奏: 呪いの設定は dungeon.curses があるときだけ上書き', /dungeon&&Array\.isArray\(dungeon\.curses\)&&dungeon\.curses\.length&&typeof rhythmDungeonCurseSettings==='function'\?rhythmDungeonCurseSettings\(settingsIn,dungeon\.curses,dungeon\.coverHalf===true\):settingsIn/.test(play));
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
ok('見る印の回は週間ランキングへ送らない', /patch\.last\.course === 'endless' && !patch\.last\.assisted && !patch\.last\.preview && !patch\.last\.crossed && submitter/.test(screen));
ok('保存: played と preview を持ち越す', D.rhythmDungeonNormalizeRun({ ...e2.state, day: 'd', preview: true }, 'd').played === 1 && D.rhythmDungeonNormalizeRun({ ...e2.state, day: 'd', preview: true }, 'd').preview === true);
// ===== 段2: 落とし物・宝箱・祭壇・盾・不屈 =====
ok('落とし物の元は13種類以上・枠は 腕・胸・お守り', D.RHYTHM_DUNGEON_GEAR_BASES.length >= 13 && D.RHYTHM_DUNGEON_GEAR_BASES.every((b) => ['arm', 'chest', 'charm'].includes(b.slot)));
ok('レア度は4段(ふつう・めずらしい・レア・伝説)', D.RHYTHM_DUNGEON_RARITIES.map((r) => r.name).join() === 'ふつう,めずらしい,レア,伝説');
const v2run = { ...D.rhythmDungeonNewRun('endless', 0, 'd', true), floor: 7 };
let rc = { N: 0, U: 0, R: 0, L: 0 }, affOk = true, laterOut = true, onlyOk = true;
for (let i = 0; i < 2000; i++) {
  const it = D.rhythmDungeonRollItem(v2run, rand);
  rc[it.rarity]++;
  const want = D.RHYTHM_DUNGEON_RARITIES.find((r) => r.id === it.rarity).affixes;
  if (it.affixes.length !== want || new Set(it.affixes.map((a) => a.k)).size !== it.affixes.length) affOk = false;
  const b = D.RHYTHM_DUNGEON_GEAR_BASES.find((x) => x.id === it.base);
  if (b.later) laterOut = false;
  if (b.only) onlyOk = false;
}
ok('レア度の出方: ふつう > めずらしい > レア > 伝説', rc.N > rc.U && rc.U > rc.R && rc.R > rc.L && rc.L > 0, JSON.stringify(rc));
ok('刻印の数: ふつう0・めずらしい1・レア2・伝説2(重ならない)', affOk);
ok('落とせない印(later)の物は落とさない', laterOut);
ok('ボス専用・深い所専用の物は浅い普通の階では落ちない', onlyOk);
const crowns = Array.from({ length: 400 }, () => D.rhythmDungeonRollItem({ ...v2run, floor: 10, course: 'middle' }, rand, { minRarity: 'R', boss: true, legendChance: 0.25 }));
ok('ボスはレア以上・B10 のボスは冠が出ることがある', crowns.every((it) => it.rarity === 'R' || it.rarity === 'L') && crowns.some((it) => it.base === 'guard_crown'));
let drops = 0; for (let i = 0; i < 1000; i++) if (D.rhythmDungeonFloorDrop({ ...v2run, floor: 3 }, rand)) drops++;
ok('普通の階で落とし物が出るのは 15% くらい', drops > 100 && drops < 200, `${drops}/1000`);
ok('宝箱の部屋とボスはかならず落ちる', !!D.rhythmDungeonFloorDrop({ ...v2run, floor: 3, room: { kind: 'treasure', curses: [] } }, rand) && !!D.rhythmDungeonFloorDrop({ ...v2run, floor: 5 }, rand));
ok('今の潜り(v2 なし)では落ちない', D.rhythmDungeonFloorDrop({ ...old, floor: 5 }, rand) === null);
const af = D.rhythmDungeonAfterFloor({ ...v2run, floor: 5, cleared: 4 }, { score: 1, cleared: true }, 800, null, rand);
ok('ボスを越えると拾った物が found と loot に入る', af.state.found && af.state.loot.length === 1 && af.state.loot[0].uid === af.state.found.uid);
// 装備の効き方
const band = { uid: 'aaaa1', base: 'mochi_band', rarity: 'N', affixes: [], plus: 0 };
const plate = { uid: 'aaaa2', base: 'golem_plate', rarity: 'R', affixes: [{ k: 'life', v: 50 }, { k: 'boss', v: 10 }], plus: 0 };
let eq = { ...v2run, loot: [band, plate], gear: {}, life: 900, maxLife: 1000 };
eq = D.rhythmDungeonEquip(eq, 'aaaa1');
ok('付けると最大ライフの差がその場で入る(もち肌 +100)', eq.maxLife === 1100 && eq.life === 1000 && eq.gear.arm === 'aaaa1');
eq = D.rhythmDungeonEquip(eq, 'aaaa2');
const gs = D.rhythmDungeonGearStats(eq);
ok('効果を足し合わせる(ライフ 150・盾1・ボスの減り −10%)', gs.life === 150 && gs.shield === 1 && gs.boss === 10 && eq.maxLife === 1150);
const pc = D.rhythmDungeonPlayConfig({ ...eq, floor: 5, boons: ['shield', 'revive'] });
ok('演奏へ: 盾は強化と装備の合計・不屈・ボスの階の減り', pc.shield === 2 && pc.revive === true && Math.abs(pc.damageScale - (1000 / 1150) * 0.9) < 1e-9);
const mirror = { uid: 'aaaa3', base: 'monol_mirror', rarity: 'L', affixes: [], plus: 0 };
const pc2 = D.rhythmDungeonPlayConfig({ ...v2run, loot: [mirror], gear: { charm: 'aaaa3' }, room: { kind: 'curse', curses: ['mirror', 'heavy'] } });
ok('黒い鏡: 呪いを1つ跳ね返す', pc2.curses.join() === 'heavy');
const leaf = { uid: 'aaaa4', base: 'oboro_leaf', rarity: 'N', affixes: [], plus: 0 };
const pc3 = D.rhythmDungeonPlayConfig({ ...v2run, loot: [leaf], gear: { charm: 'aaaa4' }, room: { kind: 'curse', curses: ['heavy'] } });
ok('霧の葉: 重い一打が効かない', !pc3.curses && pc3.damageScale === 1);
const lens = { uid: 'aaaa5', base: 'suezo_lens', rarity: 'N', affixes: [], plus: 0 };
const pc4 = D.rhythmDungeonPlayConfig({ ...v2run, loot: [lens], gear: { chest: 'aaaa5' }, room: { kind: 'curse', curses: ['sudden'] } });
ok('大目玉のレンズ: 急に現れるの幕が半分', pc4.coverHalf === true && D.rhythmDungeonCurseSettings({ laneCover: 0 }, ['sudden'], true).laneCover === 20);
const claw = { uid: 'aaaa6', base: 'tiger_claw', rarity: 'U', affixes: [{ k: 'score', v: 2 }], plus: 0 };
ok('雷の爪と刻印の点数: 100コンボなら +6% +2%', D.rhythmDungeonFloorScore({ ...v2run, loot: [claw], gear: { arm: 'aaaa6' } }, { score: 1000000, maxCombo: 100 }) === 1080000);
const mia = { uid: 'aaaa7', base: 'mia_score', rarity: 'U', affixes: [{ k: 'heal', v: 20 }], plus: 0 };
const am = D.rhythmDungeonAfterFloor({ ...v2run, floor: 3, loot: [mia], gear: { charm: 'aaaa7' }, life: 500 }, { score: 1, cleared: true, judgments: { MARVELOUS: 45 } }, 500, null, () => 0.99);
ok('ミーアの歌譜: MARVELOUS 20回ごとに +15・刻印の回復 +20', am.state.life === 500 + 30 + 20, `${am.state.life}`);
const zan = { uid: 'aaaa8', base: 'zan_guard', rarity: 'R', affixes: [], plus: 0 };
ok('二刀の鍔: ボスを FULL COMBO で越えると強化 3つ', D.rhythmDungeonAfterFloor({ ...v2run, floor: 5, loot: [zan], gear: { arm: 'aaaa8' } }, { score: 1, cleared: true, fullCombo: true }, 500, null, () => 0.99).state.picksLeft === 3);
ok('不屈: 演奏で使ったら外れる', !D.rhythmDungeonAfterFloor({ ...v2run, floor: 3, boons: ['revive', 'heal80'] }, { score: 1, cleared: true, dungeonRevived: true }, 300, null, () => 0.99).state.boons.includes('revive'));
// 祭壇・宝箱
const alt = D.rhythmDungeonChooseDoor({ ...v2run, floor: 3, cleared: 2, life: 800, doors: [{ kind: 'altar' }, { kind: 'normal' }] }, 0, rand);
ok('祭壇: ライフを 300 払ってレア以上が1つ・1階進む', alt.state.life === 500 && alt.state.floor === 4 && ['R', 'L'].includes(alt.state.found.rarity) && alt.state.loot.length === 1);
const tre = D.rhythmDungeonChooseDoor({ ...v2run, floor: 3, doors: [{ kind: 'treasure' }, { kind: 'normal' }] }, 0);
ok('宝箱の部屋: 歌う部屋・短い曲の印', tre.state.room.kind === 'treasure' && tre.state.room.short === true);
const doorKinds = new Set(); for (let i = 0; i < 300; i++) D.rhythmDungeonDoorChoices({ ...v2run, floor: 3 + (i % 10), life: 900, boons: ['heal80'] }, rand).forEach((d) => doorKinds.add(d.kind));
ok('扉に宝箱と祭壇も出る', doorKinds.has('treasure') && doorKinds.has('altar'));
ok('ライフが少ないときは祭壇を出さない', Array.from({ length: 200 }, () => D.rhythmDungeonDoorChoices({ ...v2run, floor: 3, life: 300 }, rand)).every((ds) => !ds.some((d) => d.kind === 'altar')));
const shard = { uid: 'aaaa9', base: 'green_shard', rarity: 'L', affixes: [], plus: 0 };
ok('緑の影のかけら: 扉が1つ増える', D.rhythmDungeonDoorChoices({ ...v2run, floor: 3, loot: [shard], gear: { charm: 'aaaa9' } }, rand).length === 4);
// 保存の形
const nrun = D.rhythmDungeonNormalizeRun({ ...eq, day: 'd', loot: [band, plate, { uid: 'bad uid', base: 'mochi_band' }, { uid: 'zzzz9', base: 'nope' }], gear: { arm: 'aaaa1', chest: 'nope', charm: 'aaaa1' }, found: { uid: 'aaaa2' } }, 'd');
ok('保存: 壊れた落とし物は捨てる・枠の合わない装備は外す・found は持ち物の中の物だけ', nrun.loot.length === 2 && nrun.gear.arm === 'aaaa1' && !nrun.gear.charm && !nrun.gear.chest && nrun.found.uid === 'aaaa2');
ok('保存: 刻印の数字は決まりの範囲へ', D.rhythmDungeonNormalizeItem({ uid: 'cccc1', base: 'mochi_band', rarity: 'U', affixes: [{ k: 'life', v: 9999 }, { k: 'xx', v: 1 }], plus: 99 }).affixes[0].v === 80 && D.rhythmDungeonNormalizeItem({ uid: 'cccc1', base: 'mochi_band', plus: 99 }).plus === 5);
ok('演奏: 盾は dungeon の shield があるときだけ', /if\(dg&&dg\.shield>0&&judgment==='MISS'&&\(run\.dgShieldUsed\|\|0\)<dg\.shield\)/.test(play));
ok('演奏: 不屈は dungeon の revive があるときだけ・1度だけ', /dungeonRef\.current\.revive===true&&!run\.dgRevived/.test(play));

// ===== 段4: 演奏の中の回復・ボスの仕掛け・消えるノーツ・速さが揺れる =====
const r4 = { ...oldFormNew('middle', 0, 'd', true), floor: 3, boons: ['marvheal', 'drain', 'chainheal'], maxLife: 1250, life: 900 };
const c4 = D.rhythmDungeonPlayConfig(r4);
ok('演奏へ: 癒やし・吸い取り・なぞりと、実際の最大ライフに合わせた倍率', c4.marvHeal === 1 && c4.drain === 1 && c4.chainHeal === 20 && Math.abs(c4.healScale - 0.8) < 1e-9);
const prun = {};
let gsum = 0; for (let i = 0; i < 10; i++) gsum += D.rhythmDungeonPlayGain(c4, prun, 'MARVELOUS');
ok('癒やしの MARVELOUS: 10回で +10(倍率 0.8 → 8)', Math.abs(gsum - 8) < 1e-9);
const prun2 = {}; let g2 = 0; for (let i = 0; i < 49; i++) g2 += D.rhythmDungeonPlayGain({ drain: 1, healScale: 1 }, prun2, 'GREAT'); const g2b = D.rhythmDungeonPlayGain({ drain: 1, healScale: 1 }, prun2, 'GREAT');
ok('吸い取り: 50コンボで +15・BAD で数え直し', g2 === 0 && g2b === 15 && (D.rhythmDungeonPlayGain({ drain: 1 }, prun2, 'BAD'), prun2.dgStreak === 0));
ok('なぞり回復: 帯をなぞり切ったときだけ', D.rhythmDungeonPlayGain({ chainHeal: 20, healScale: 1 }, {}, 'GREAT', true) === 20 && D.rhythmDungeonPlayGain({ chainHeal: 20, healScale: 1 }, {}, 'GREAT', false) === 0);
ok('ボスの吸い取り: 判定ごとに −1.5', D.rhythmDungeonPlayGain({ sap: true }, {}, 'GREAT') === -1.5);
ok('今の潜りには入口の値が入らない', !('marvHeal' in D.rhythmDungeonPlayConfig({ ...old, boons: ['marvheal'] })) && !('fx' in oldCfg) && !('scroll' in oldCfg));
const kinds4 = new Set(); for (let i = 0; i < 100; i++) kinds4.add(D.rhythmDungeonBossRoom({ ...run, floor: 5 }, rand).fx);
ok('ボスの仕掛けは5つ(重い足音・揺らぎ・咆哮・吸い取り・第2形態)', kinds4.size === 5 && D.RHYTHM_DUNGEON_BOSS_FX.length === 5);
ok('ボスの部屋はボスの階で違う遊びの潜りだけ', D.rhythmDungeonBossRoom({ ...run, floor: 4 }, rand) === null && D.rhythmDungeonBossRoom({ ...old, floor: 5 }, rand) === null);
const sec = D.rhythmDungeonPlayConfig({ ...run, floor: 5, room: { kind: 'boss', fx: 'second', curses: ['mirror'] } });
ok('第2形態: 呪いが1つかかる', sec.curses.join() === 'mirror');
ok('咆哮は演奏の上の絵(fx)・揺らぎのテンポは速さの表', D.rhythmDungeonPlayConfig({ ...run, floor: 5, room: { kind: 'boss', fx: 'roar', curses: [] } }).fx.join() === 'roar' && Array.isArray(D.rhythmDungeonPlayConfig({ ...run, floor: 5, room: { kind: 'boss', fx: 'tempo', curses: [] } }).scroll));
ok('消えるノーツ・速さが揺れる(呪い)', D.rhythmDungeonPlayConfig({ ...run, room: { kind: 'curse', curses: ['hidden', 'wobble'] } }).fx.join() === 'hidden' && D.rhythmDungeonScrollTable('wobble').length > 100 && D.rhythmDungeonScrollTable('wobble')[1][1] === 'LERP');
const slay = D.rhythmDungeonAfterFloor({ ...run, floor: 5 }, { score: D.RHYTHM_DUNGEON_GUARD_HP, cleared: true }, 500, null, () => 0.99);
const noSlay = D.rhythmDungeonAfterFloor({ ...run, floor: 5 }, { score: D.RHYTHM_DUNGEON_GUARD_HP - 1, cleared: true }, 500, null, () => 0.99);
ok('番人の体力: 90万点で撃破(ビートP +60・一言)', slay.reward === 160 && noSlay.reward === 100 && /撃破/.test(slay.state.note) && slay.state.slainCount === 1);
ok('背水: ライフ3割未満で越えると点数 +30%', D.rhythmDungeonFloorScore({ ...run, boons: ['backwater'] }, { score: 1000, cleared: true, dungeonEndLife: 250 }) === 1300 && D.rhythmDungeonFloorScore({ ...run, boons: ['backwater'] }, { score: 1000, cleared: true, dungeonEndLife: 400 }) === 1000);
ok('ピクシーの羽飾りも落ちるようになった', Array.from({ length: 3000 }, () => D.rhythmDungeonRollItem(v2run, rand).base).includes('pixie_feather'));
// 重い足音(ボスの仕掛け 'dark'・もとの「暗がり」を 2026-12-17 に作り替え): 色も形も隠さない・流れの速さだけが動く
const stompCfg = D.rhythmDungeonPlayConfig({ ...run, floor: 5, room: { kind: 'boss', fx: 'dark', curses: [] } });
const stomp = stompCfg.scroll || [];
const stompVals = stomp.map((e) => Number(e[e.length - 1]));
ok('重い足音: 名前と説明が新しい物・id は dark のまま(途中セーブを壊さない)', D.RHYTHM_DUNGEON_BOSS_FX.some((x) => x.id === 'dark' && x.name === '重い足音' && !/暗/.test(x.desc)));
ok('重い足音: 演奏の上に何も重ねない(ノーツの色と形を隠さない)', !('fx' in stompCfg) && !/data-rhythm-dungeon-fx="dark"|mhdgDark/.test(read('monster-hero/src/parts/80-screen-rhythm-dungeon.jsx')));
ok('重い足音: 速さの表で流れが動く(遅くなって戻るのを何度もくり返す)', Array.isArray(stompCfg.scroll) && stomp.length > 40 && stompVals.filter((v) => v === 0.5).length > 10 && stompVals.filter((v) => v === 1).length > 10);
ok('重い足音: 流れは止まらない・戻らない(0.5 より遅くしない・1.2 より速くしない)', stompVals.every((v) => Number.isFinite(v) && v >= 0.5 && v <= 1.2) && stomp.every((e, i) => i === 0 || e[0] > stomp[i - 1][0]));
ok('重い足音: 呪い「速さが揺れる」とは重ねない(揺れるほうを使う)', D.rhythmDungeonPlayConfig({ ...run, floor: 5, room: { kind: 'boss', fx: 'dark', curses: ['wobble'] } }).scroll[1][1] === 'LERP' && D.rhythmDungeonPlayConfig({ ...run, floor: 5, room: { kind: 'boss', fx: 'dark', curses: ['wobble'] } }).scroll.length === D.rhythmDungeonScrollTable('wobble').length);
ok('保存: ボスの部屋を持ち越す・知らない仕掛けは捨てる', D.rhythmDungeonNormalizeRun({ ...run, day: 'd', room: { kind: 'boss', fx: 'dark', curses: [] } }, 'd').room.fx === 'dark' && D.rhythmDungeonNormalizeRun({ ...run, day: 'd', room: { kind: 'boss', fx: 'xx' } }, 'd').room === null);
ok('演奏: 速さの表は譜面の表と掛け合わせる・回復の入口・仕掛けの絵は dungeon のときだけ', /rhythmDungeonChartScroll\(rawChart,dungeonScroll,rhythmTravelMsForSpeed\(settings\.noteSpeed\)\)/.test(play) && /dungeonRef\.current&&typeof rhythmDungeonPlayGain==='function'/.test(play) && /dungeon&&\(\(Array\.isArray\(dungeon\.fx\)&&dungeon\.fx\.length>0\)\|\|dungeonBuddyLane!==null\)&&typeof RhythmDungeonPlayFx==='function'/.test(play));

// ===== 段3: 持ち帰り・持ち込み・分解・鍛える・ランキングを分ける =====
const mk = (uid, base, rarity = 'N', extra = {}) => ({ uid, base, rarity, affixes: [], plus: 0, floor: 1, isNew: false, ...extra });
const ng0 = D.rhythmDungeonNormalizeGear({ items: [mk('gggg1', 'mochi_band'), mk('gggg1', 'mochi_band'), { uid: 'x', base: 'mochi_band' }, mk('gggg2', 'nope')], shards: -5 });
ok('持ち物: 重なり・壊れた物は捨てる・かけらは0から', ng0.items.length === 1 && ng0.shards === 0);
ok('持ち物: 保存が無くても既定', D.rhythmDungeonNormalizeGear(null).items.length === 0 && D.rhythmDungeonNormalizeGear('x').shards === 0);
const gearA = { items: [mk('gggg1', 'mochi_band'), mk('gggg2', 'golem_plate', 'R', { affixes: [{ k: 'life', v: 50 }] }), mk('gggg3', 'charm_mua', 'L')], shards: 30 };
ok('付けている物: 枠が合わない・持ち物に無い物は外す', JSON.stringify(D.rhythmDungeonNormalizeLoadout({ arm: 'gggg1', chest: 'gggg1', charm: 'zzzz' }, gearA)) === JSON.stringify({ arm: 'gggg1' }));
const loA = { arm: 'gggg1', chest: 'gggg2', charm: 'gggg3' };
const carry = D.rhythmDungeonCarryIn(D.rhythmDungeonNewRun('endless', 0, 'd', true), gearA, loA);
ok('持ち込み: 付けている3つが潜りに入り、最大ライフが上がる(+100 +50)', carry.loot.length === 3 && carry.gear.charm === 'gggg3' && carry.maxLife === 1150 && carry.life === 1150 && carry.geared === true && carry.carried.length === 3);
const bare = D.rhythmDungeonCarryIn(D.rhythmDungeonNewRun('endless', 0, 'd', true), gearA, loA, true);
ok('素潜り: 何も持ち込まない・geared は偽', bare.loot.length === 0 && bare.maxLife === 1000 && bare.geared === false && bare.bare === true);
ok('今の潜り(v2 なし)には持ち込まない', D.rhythmDungeonCarryIn(D.rhythmDungeonNewRun('endless', 0, 'd'), gearA, loA).loot === undefined);
const found1 = mk('hhhh1', 'tiger_claw', 'U', { affixes: [{ k: 'score', v: 2 }], isNew: true });
const home = D.rhythmDungeonBringHome(gearA, { ...carry, loot: [...carry.loot, found1] });
ok('持ち帰り: 拾った物だけ足す(持ち込んだ物は二重にしない)・NEW の印', home.gear.items.length === 4 && home.brought === 1 && home.gear.items[3].isNew === true);
const full = { items: Array.from({ length: D.RHYTHM_DUNGEON_BAG_MAX }, (_, i) => mk(`ffff${i}x`, 'mochi_band')), shards: 0 };
const over = D.rhythmDungeonBringHome(full, { ...carry, carried: [], loot: [mk('hhhh2', 'golem_plate', 'R'), mk('hhhh3', 'mochi_band', 'N')] });
ok('持ち帰り: 60個を超えた分は音のかけらへ(レア 8・ふつう 2)', over.gear.items.length === 60 && over.overflow === 2 && over.gear.shards === 10);
ok('持ち帰り: 今の潜りでは何もしない', D.rhythmDungeonBringHome(gearA, { ...old, loot: [found1] }).brought === 0);
const sv = D.rhythmDungeonSalvage({ ...gearA, items: [...gearA.items, found1] }, loA, 'hhhh1');
ok('分解: 音のかけらへ(めずらしい 4)', sv.items.length === 3 && sv.shards === 34);
ok('分解: 付けている物・鍵をかけた物は分解しない', D.rhythmDungeonSalvage(gearA, loA, 'gggg1').items.length === 3 && D.rhythmDungeonSalvage(D.rhythmDungeonToggleLock({ ...gearA, items: [...gearA.items, found1] }, 'hhhh1'), loA, 'hhhh1').items.length === 4);
const fg = D.rhythmDungeonForge(gearA, 'gggg1');
ok('鍛える: ふつう +1 はかけら 4・+2 は 8', fg.items[0].plus === 1 && fg.shards === 26 && D.rhythmDungeonForgeCost(fg.items[0]) === 8);
ok('鍛える: かけらが足りなければ何もしない・+5 まで', D.rhythmDungeonForge({ ...gearA, shards: 3 }, 'gggg1').items[0].plus === 0 && D.rhythmDungeonForgeCost(mk('a1aa', 'mochi_band', 'N', { plus: 5 })) === 0);
// 鍛える前の「今 → 次」は、本当に鍛えたあとの計算の値と同じ・変わらない段は「変化なし」・鍛えられない物と +5 は出さない(2026-12-26)
{
  const bad = [];
  for (const b of D.RHYTHM_DUNGEON_GEAR_BASES) for (let plus = 0; plus <= 5; plus += 1) {
    const it = mk('next1', b.id, b.rarity, { plus }); const text = D.rhythmDungeonForgeNextText(it); const cost = D.rhythmDungeonForgeCost(it);
    if (!cost) { if (text) bad.push(`${b.id}+${plus} 鍛えられないのに出た`); continue; }
    const st = (x) => D.rhythmDungeonGearStats({ loot: [x], gear: { [b.slot]: 'next1' } });
    const done = D.rhythmDungeonForge({ items: [it], shards: 999 }, 'next1').items[0]; const k = Object.keys(b.fx)[0]; const now = st(it)[k], next = st(done)[k];
    if (done.plus !== plus + 1 || !new RegExp(`\\+${now}%? → ${next === now ? '変化なし' : `\\+${next}%?`}$`).test(text)) bad.push(`${b.id}+${plus} ${text}(${now}→${next})`);
  }
  ok('鍛える前の「今 → 次」が、鍛えたあとの計算と同じ', bad.length === 0, bad.join(' / '));
}
const plusRun = { ...oldFormNew('middle', 0, 'd', true), loot: [mk('pppp1', 'mochi_band', 'N', { plus: 3 })], gear: { arm: 'pppp1' } };
ok('鍛えた数: 決まった効果の数字が +10%/段(もち肌 +3 → 130)', D.rhythmDungeonGearStats(plusRun).life === 130);
const lo2 = D.rhythmDungeonSetLoadout(gearA, { arm: 'gggg1' }, 'gggg1');
ok('付ける・外す: 付けている物を選ぶと外す・別の物は同じ枠へ', !lo2.arm && D.rhythmDungeonSetLoadout(gearA, {}, 'gggg2').chest === 'gggg2');
ok('見た印: NEW を外す', D.rhythmDungeonSeeItem({ items: [found1], shards: 0 }, 'hhhh1').items[0].isNew === false);
// 記録とランキングを分ける
const t1 = Date.parse('2026-12-15T05:00:00+09:00');
let bb = D.rhythmDungeonMergeBest(null, { course: 'endless', cleared: 9, score: 5, geared: true }, t1);
bb = D.rhythmDungeonMergeBest(bb, { course: 'endless', cleared: 4, score: 5 }, t1);
ok('記録: 装備ありの無限回廊は endlessGear・素潜りは endless(今までの記録)', bb.endlessGear.weekDepth === 9 && bb.endless.weekDepth === 4);
ok('記録: endlessGear が無い保存でも読める・持ち越せる', !('endlessGear' in D.rhythmDungeonNormalizeBest({ endless: { depth: 3 } })) && D.rhythmDungeonNormalizeBest(bb).endlessGear.weekDepth === 9);
ok('記録: ダンジョン4段は装備があっても今の行', D.rhythmDungeonMergeBest(null, { course: 'middle', cleared: 3, score: 1, geared: true }, t1).middle.depth === 3);
const api = read('monster-hero/src/parts/39-rhythm-dungeon-rank-api.jsx');
ok('通信: 装備ありは rhythm_dungeon_weekly_gear(表が無い環境では装備ありだけ止める)', /RHYTHM_DUNGEON_WEEKLY_GEAR_TABLE = 'rhythm_dungeon_weekly_gear'/.test(api) && /_rhythmDungeonWeeklyGearUnavailable = true/.test(api));
const sql = read('docs/sql/rhythm-dungeon/RHYTHM_DUNGEON_WEEKLY_GEAR_APPLY.sql');
const sqlBody = sql.replace(/--[^\n]*/g, '').replace(/on commit drop/gi, '');
ok('SQL: 足すだけ(DROP・DELETE・TRUNCATE なし・既存の表を ALTER しない)', !/\b(drop|delete|truncate)\b/i.test(sqlBody) && !/alter table public\.(?!rhythm_dungeon_weekly_gear\b)/i.test(sqlBody));
ok('SQL: 素潜りの表の件数が変わったら止める・鍵は両方の表で確かめる', /plain_count <> \(select count\(\*\) from public\.rhythm_dungeon_weekly\)/.test(sql) && /from public\.rhythm_dungeon_weekly where breeder_id = p_id and key_hash <> md5\(p_key\)/.test(sql));
ok('SQL: key_hash は読ませない・表へ直接書かせない', /grant select \(breeder_id, week, user_name, icon, profile_frame, depth, score, updated_at\) on public\.rhythm_dungeon_weekly_gear/.test(sql) && /revoke all on public\.rhythm_dungeon_weekly_gear from anon, authenticated/.test(sql) && !/grant (insert|update|delete)/i.test(sql));
const app = read('monster-hero/src/parts/60-app.jsx');
ok('本体: 装備ありの回は endlessGear を装備ありの表へ送る', /const geared = !!\(st && st\.last && st\.last\.geared\);/.test(app) && /score: row\.weekScore, geared \}\)/.test(app));

// ===== 段5: ビートPの店・助手が一緒に叩く・助手の部屋・レーン入れ替え・片手だけ =====
{
  const r5 = oldFormNew('middle', 0, 'd', true);
  let shopSeen = false, shopAt2 = false, helperSeen = false, shopAfterDone = false, quietOnly = false;
  for (let i = 0; i < 400; i++) {
    const f = 2 + (i % 12);
    const ds = D.rhythmDungeonDoorChoices({ ...r5, floor: f, shopDone: i % 3 === 0 }, rand);
    if (ds.some((d) => d.kind === 'shop')) { shopSeen = true; if (f < 3) shopAt2 = true; if (i % 3 === 0) shopAfterDone = true; }
    if (ds.some((d) => d.kind === 'helper')) helperSeen = true;
    if (ds.some((d) => d.kind === 'shop') && ds.some((d) => d.kind === 'helper')) quietOnly = true;
  }
  ok('段5 扉: 店(B3 から・1回の潜りで1回)と助手の部屋が出る・店と助手の部屋は並べない', shopSeen && helperSeen && !shopAt2 && !shopAfterDone && !quietOnly);
  ok('段5 扉: 次の階に助手が付いていたら助手の部屋は出さない', Array.from({ length: 200 }, (_, i) => D.rhythmDungeonDoorChoices({ ...r5, floor: 3 + (i % 5), buddyNext: true }, rand)).every((ds) => !ds.some((d) => d.kind === 'helper')));
  // 店に入る
  const atShop = { ...r5, floor: 4, life: 500, doors: [{ kind: 'shop' }, { kind: 'normal' }] };
  const inShop = D.rhythmDungeonChooseDoor(atShop, 0, rand).state;
  ok('段5 店: 歌わない部屋(1階進む・played は増えない)・品物は強化3枚と めずらしい以上の落とし物', inShop.floor === 5 && inShop.played === 0 && inShop.shopDone === true && inShop.shop.offer.length === 3 && ['U', 'R', 'L'].includes(inShop.shop.item.rarity) && inShop.floors[inShop.floors.length - 1].room === 'shop');
  ok('段5 店: 店の中は扉を出さない', !D.rhythmDungeonNeedsDoors({ ...inShop, floor: 6 }) && D.rhythmDungeonNeedsDoors({ ...D.rhythmDungeonShopLeave(inShop), floor: 6 }));
  ok('段5 店: 値段は1か所(回復・強化・落とし物)', D.RHYTHM_DUNGEON_SHOP_PRICES.heal > 0 && D.RHYTHM_DUNGEON_SHOP_PRICES.boon > 0 && D.RHYTHM_DUNGEON_SHOP_PRICES.item > 0);
  const h = D.rhythmDungeonShopBuy(inShop, 'heal');
  ok('段5 店: 回復 +300・2回目は買えない', h.life === 800 && !D.rhythmDungeonShopCan(h, 'heal') && D.rhythmDungeonShopBuy(h, 'heal') === h);
  ok('段5 店: ライフが満タンなら回復は買えない', !D.rhythmDungeonShopCan({ ...inShop, life: inShop.maxLife }, 'heal'));
  const bid = inShop.shop.offer[0];
  const bb5 = D.rhythmDungeonShopBuy(h, 'boon', bid);
  ok('段5 店: 強化は3枚のうち1つだけ・並んでいない強化は買えない', bb5.boons.includes(bid) && !D.rhythmDungeonShopCan(bb5, 'boon', inShop.shop.offer[1]) && !D.rhythmDungeonShopCan(h, 'boon', 'nope'));
  const it5 = D.rhythmDungeonShopBuy(bb5, 'item');
  ok('段5 店: 落とし物は持ち物へ入り、拾った画面を出す', it5.loot.length === 1 && it5.found && it5.found.uid === inShop.shop.item.uid && !D.rhythmDungeonShopCan(it5, 'item'));
  const sv5 = D.rhythmDungeonNormalizeRun(JSON.parse(JSON.stringify({ ...it5, day: 'd' })), 'd');
  ok('段5 保存: 店の中・買った物・店に入った印を持ち越す', sv5.shop && sv5.shop.bought.length === 3 && sv5.shop.offer.length === 3 && sv5.shop.item && sv5.shopDone === true);
  ok('段5 保存: 壊れた店の中は捨てる・印の無い保存は今と同じ', D.rhythmDungeonNormalizeRun({ ...it5, day: 'd', shop: { offer: ['x'], item: { uid: '!' }, bought: ['zz'] } }, 'd').shop.offer.length === 0 && !('shop' in D.rhythmDungeonNormalizeRun({ ...r5, day: 'd' }, 'd')) && !('buddyNext' in D.rhythmDungeonNormalizeRun({ ...r5, day: 'd' }, 'd')));
  ok('段5 保存: 扉が4つ(緑の影のかけら)でも読み直して4つ', D.rhythmDungeonNormalizeRun({ ...r5, day: 'd', doors: [{ kind: 'normal' }, { kind: 'rest' }, { kind: 'shop' }, { kind: 'helper' }] }, 'd').doors.length === 4);
  // 助手の部屋と「助手と一緒に」
  const hp = D.rhythmDungeonChooseDoor({ ...r5, floor: 3, doors: [{ kind: 'helper' }] }, 0, rand).state;
  ok('段5 助手の部屋: 次の階だけ助手が付く(歌わない部屋)', hp.buddyNext === true && hp.floor === 4 && D.rhythmDungeonBuddyLane(hp) !== null && Number.isInteger(D.rhythmDungeonPlayConfig(hp).buddyLane));
  const af = D.rhythmDungeonAfterFloor({ ...hp, next: { songId: 's' } }, { score: 1000, cleared: true }, 800, null, () => 0.99).state;
  ok('段5 助手の部屋: 演奏した階を越えたら外れる', !af.buddyNext && D.rhythmDungeonBuddyLane(af) === null);
  ok('段5 強化「助手と一緒に」は違う遊びの潜りでだけ・ずっと付く', D.RHYTHM_DUNGEON_BOONS.find((b) => b.id === 'buddy').v2 === true && D.rhythmDungeonBuddyLane({ ...r5, boons: ['buddy'] }) !== null && D.rhythmDungeonBuddyLane({ ...old, boons: ['buddy'] }) === null);
  ok('段5 今の潜りの演奏の値は今と同じ(助手なし)', !('buddyLane' in D.rhythmDungeonPlayConfig(old)) && !('buddyLane' in D.rhythmDungeonPlayConfig(r5)));
  const bn = D.rhythmDungeonBuddyNotes([
    { type: 'TAP', timeMs: 1, lane: 2, subLane: 4, subLaneWidth: 2 }, { type: 'TAP', timeMs: 2, lane: 2, subLane: 5, subLaneWidth: 2 },
    { type: 'HOLD', timeMs: 3, endTimeMs: 9, lane: 2, subLane: 4, subLaneWidth: 2 }, { type: 'HOLD', timeMs: 3, endTimeMs: 9, lane: 2, subLane: 4, subLaneWidth: 2, holdPoints: [] },
    { type: 'SLIDE', timeMs: 4, lane: 2, endLane: 2, slidePoints: [] }, { type: 'TAP', timeMs: 5, lane: 2, subLane: 4, subLaneWidth: 2, skyHeight: 0.5 }, { type: 'FLICK', timeMs: 6, lane: 3, subLane: 6, subLaneWidth: 2 },
    { type: 'TAP', timeMs: 7, lane: 2, subLane: 3, subLaneWidth: 3 }, { type: 'TAP', timeMs: 8, lane: 2, subLane: 4, subLaneWidth: 3 }, { type: 'TAP', timeMs: 9, lane: 1, subLane: 1, subLaneWidth: 4 }], 2);
  ok('段5 助手が叩くノーツ: 真ん中がそのレーンにある地上のタップ・フリック・ホールド(はみ出すノーツも叩く)', bn.length === 4 && bn.every((n) => !n.holdPoints && !(n.skyHeight > 0)) && bn.filter((n) => n.subLaneWidth === 3).length === 2);
  // 細いレーンの譜面でも、どのノーツもちょうど1本のレーンに入る(12/14 助手が何も叩かず MISS になった)
  const sweep = []; for (let sub = 0; sub < 12; sub++) for (let w = 1; w <= 4 && sub + w <= 12; w++) sweep.push({ type: 'TAP', timeMs: sub * 10 + w, subLane: sub, subLaneWidth: w });
  const owners = sweep.map((n) => [0, 1, 2, 3, 4, 5].filter((ln) => D.rhythmDungeonBuddyNotes([n], ln).length === 1).length);
  ok('段5 助手が叩くノーツ: 幅1〜4のどのノーツもちょうど1本のレーンが受け持つ', owners.every((k) => k === 1), owners.join(''));
  ok('段5 点数: 助手が叩いた割合の半分だけ下がる', D.rhythmDungeonFloorScore(r5, { score: 1000, dungeonBuddyShare: 0.2 }) === 900 && D.rhythmDungeonFloorScore(r5, { score: 1000 }) === 1000);
  // 譜面の作り変え
  const ch5 = { totalNotes: 5, notes: [
    { type: 'TAP', timeMs: 100, lane: 0, subLane: 0, subLaneWidth: 2 },
    { type: 'TAP', timeMs: 100, lane: 5, subLane: 10, subLaneWidth: 2 },
    { type: 'FLICK', timeMs: 300, lane: 4, subLane: 8, subLaneWidth: 2, flickDir: 'left' },
    { type: 'TAP', timeMs: 500, lane: 2, subLane: 5, subLaneWidth: 2 },
    { type: 'SLIDE', timeMs: 700, endTimeMs: 900, lane: 3, endLane: 4, subLaneWidth: 2, slidePoints: [{ timeMs: 700, lane: 3 }, { timeMs: 900, lane: 4 }] },
  ] };
  const before = JSON.stringify(ch5);
  const sw = D.rhythmDungeonTransformChart(ch5, ['swap']);
  ok('段5 レーン入れ替え: 左右の半分が入れ替わる・真ん中をまたぐ物はそのまま・数は同じ', sw.notes[0].lane === 3 && sw.notes[0].subLane === 6 && sw.notes[1].lane === 2 && sw.notes[1].subLane === 4 && sw.notes[3].subLane === 5 && sw.notes[4].lane === 0 && sw.notes[4].slidePoints[1].lane === 1 && sw.totalNotes === 5);
  const oh = D.rhythmDungeonTransformChart(ch5, ['onehand']);
  const span = (n) => D.rhythmDungeonNoteSpan(n);
  ok('段5 片手だけ: ぜんぶ左の3レーンに入る・重なる分は消える・totalNotes を合わせる', oh.notes.every((n) => span(n)[1] <= 3 + 1e-6 && span(n)[0] >= -1e-6) && oh.notes.length === 4 && oh.totalNotes === oh.notes.length);
  ok('段5 片手だけ: 右から折り返したフリックは向きも反対', oh.notes.some((n) => n.type === 'FLICK' && n.flickDir === 'right' && n.lane === 1));
  ok('段5 譜面: 元の譜面は書き換えない・呪いが無ければ同じ物', JSON.stringify(ch5) === before && D.rhythmDungeonTransformChart(ch5, ['mirror']) === ch5);
  ok('段5 地図: 歌わない部屋の名前を出す(祭壇・店・助手の部屋も)', ['rest', 'ante', 'altar', 'shop', 'helper'].every((k) => D.RHYTHM_DUNGEON_QUIET_ROOMS.includes(k)) && /RHYTHM_DUNGEON_QUIET_ROOMS\.includes\(r\.room\)/.test(screen));
  ok('段5 画面: 店はビートPを払ってから潜りを保存・保存できなければ戻す', /rhythmEventPointsQueue = pay\.catch/.test(screen) && /await addRhythmEventPoints\(price\)/.test(screen) && /data-rhythm-dungeon="shop"/.test(screen));
  ok('段5 演奏: 作り変えはダンジョンの呪いのときだけ・助手の手は決めたレーンのノーツだけ', /if\(!dungeonChartCurses\|\|typeof rhythmDungeonTransformChart!=='function'\)return base;/.test(play) && /rhythmPreviewHandsStart\(playAreaRef\.current,\{notes:dungeonBuddyNotes\}\)/.test(play) && /dungeonBuddyShare:dungeonBuddyShareRef\.current/.test(play));
}
ok('保存: 扉が4つ(緑の影のかけら)でも読み直して4つ(ミハリの指摘)', D.rhythmDungeonNormalizeRun({ ...oldFormNew('middle', 0, 'd', true), day: 'd', doors: [{ kind: 'normal' }, { kind: 'rest' }, { kind: 'curse', curses: ['mirror'] }, { kind: 'treasure' }] }, 'd').doors.length === 4);
ok('演奏: ライフの数字と減った量は整数で出す(ダンジョンの倍率で端数が出るため・中の値は変えない)', /const life=useRhythmHudPick\(hud,h=>Math\.ceil\(Number\(h\.life\)\|\|0\)\)/.test(play) && /rhythmSetText\(lifeDamage,String\(Math\.min\(-1,Math\.round\(lifeDelta\)\)\)\)/.test(play));
ok('店の値段は社長の「高め」(100/150/250・r1211-006)', D.RHYTHM_DUNGEON_SHOP_PRICES.heal === 100 && D.RHYTHM_DUNGEON_SHOP_PRICES.boon === 150 && D.RHYTHM_DUNGEON_SHOP_PRICES.item === 250);
ok('始まりをまたいだ回は送らない・結果に理由を出す', /!patch\.last\.crossed && submitter/.test(screen) && /last\.crossed \? '週の区切り/.test(screen));
// 保存の順番待ち: 1回の例外で以後の書き込みが全部止まらない(12/14 B5 突破後の強化を選ぶ画面で止まった)
{ const store = screen.slice(screen.indexOf('const RHYTHM_DUNGEON_STORE = (() => {'), screen.indexOf('const useRhythmDungeonStore'));
  ok('保存の順番待ち: 失敗しても次が進む(chain を失敗のまま残さない)・失敗は記録へ', store.length > 0 && !/chain = chain\.then/.test(store) && /chain = p\.catch\(/.test(store) && /CRASH_WATCH\.fault\(/.test(store)
    && (store.match(/enqueue\('(load|update|buy)'/g) || []).length === 3); }
// ===== 2026-12-22 総点検 74・83・84・85・86・89番 =====
{ // 74: 速さの表のある曲でも仕掛けが働く。本物の譜面と本物の速さの式(rhythm-mode.js)で、掛け合わせた表の速さ=2つの速さの積になることを見る
  const mode = { console, Math, Date, Number, JSON, Object, Array, Set, Map, String, setTimeout, clearTimeout, performance: { now: () => 0 } }; mode.window = mode; mode.globalThis = mode; vm.createContext(mode);
  vm.runInContext(`${read('monster-hero/data/rhythm-mode.js')}\nthis.R={build:rhythmScrollBuild,at:rhythmScrollSegAt,early:rhythmScrollEarlyTouches,songs:RHYTHM_SONGS,S:[['SHERIRUTH',SHERIRUTH_SCROLL_CHANGES,null],['GRIEVOUS_LADY',GRIEVOUS_LADY_SCROLL_CHANGES,GRIEVOUS_LADY_SCROLL_GROUPS]]};`, mode);
  ctx.rhythmScrollBuild = mode.R.build; const R = mode.R, travel = 900;
  const speed = (table, t) => { const p = R.build(table, travel).points; if (!p || t < p[0].t) return 1; let i = 0; while (i + 1 < p.length && p[i + 1].t <= t) i++; const q = p[i + 1]; return q && p[i].m1 !== p[i].m ? p[i].m + (p[i].m1 - p[i].m) * (t - p[i].t) / (q.t - p[i].t) : p[i].m; };
  let worst = 0, seen = 0, changed = 0, bad = 0;
  for (const [, main, groups] of R.S) for (const kind of ['wobble', 'tempo', 'stomp']) {
    const d = D.rhythmDungeonScrollTable(kind), out = D.rhythmDungeonChartScroll({ scrollChanges: main, scrollGroups: groups }, d, travel);
    for (const [base, mixed] of [[main, out.changes], ...Object.keys(groups || {}).map((k) => [groups[k], out.groups[k]])]) {
      const pts = R.build(mixed, travel).points; if (!pts.every((p) => Number.isFinite(p.s) && Number.isFinite(p.m) && Number.isFinite(p.m1)) || pts.some((p, i) => i && p.t <= pts[i - 1].t)) bad += 1;
      const near = [...R.build(base, travel).points, ...R.build(d, travel).points].map((p) => p.t);
      for (let t = 137; t < 120000; t += 773) { if (near.some((x) => t > x - 3 && t < x)) continue; const want = speed(base, t) * speed(d, t); worst = Math.max(worst, Math.abs(speed(mixed, t) - want) / Math.max(1, Math.abs(want))); seen += 1; if (Math.abs(want - speed(base, t)) > 0.02) changed += 1; }
    }
  }
  ok('74番 速さの表のある曲でも、仕掛けの速さが掛かる(差は3%まで・壊れた区切りは無し)', worst < 0.03 && bad === 0 && changed > 100, `いちばん大きい差 ${(worst * 100).toFixed(2)}%・見た ${seen}・変わった ${changed}・壊れ ${bad}`);
  ok('74番 仕掛けが無いときは譜面の表のまま・譜面に表が無いときは仕掛けの表のまま', D.rhythmDungeonChartScroll({ scrollChanges: R.S[0][1] }, null, travel).changes === R.S[0][1] && D.rhythmDungeonChartScroll({}, D.rhythmDungeonScrollTable('tempo'), travel).changes.length === D.rhythmDungeonScrollTable('tempo').length);
  // 速さの表のある曲を全部: 仕掛けを掛けても、時刻より先に判定線へ触れて見えるノーツを出さない(2026-12-22。12曲中3曲で1〜2個が道の1割ほど行き過ぎていた)
  ctx.rhythmScrollEarlyTouches = R.early; let tables = 0, before = 0, after = 0, moved = 0, kept = true; const names = new Set();
  for (const song of R.songs) for (const [df, ch] of Object.entries(song.difficulties || {})) {
    if (!ch || !Array.isArray(ch.scrollChanges) || !ch.scrollChanges.length || !ch.notes || !ch.notes.length) continue; tables += 1; names.add(song.songId);
    for (const tr of [500, 900, 2150, 7000]) { const base = new Set(R.early(ch.scrollChanges, ch.notes, tr, ch.scrollGroups || null)); for (const kind of ['wobble', 'tempo', 'stomp']) {
      const d = D.rhythmDungeonScrollTable(kind), mix = D.rhythmDungeonChartScroll(ch, d, tr), calm = D.rhythmDungeonCalmNotes(ch, d, tr), fresh = (list) => R.early(mix.changes, list, tr, mix.groups).filter((n) => !base.has(n)).length;
      before += fresh(ch.notes); after += fresh(calm.notes); const m = calm.notes.filter((n, k) => n !== ch.notes[k]); moved = Math.max(moved, m.length);
      kept = kept && calm.notes.length === ch.notes.length && calm.notes.every((n, k) => { const o = ch.notes[k]; return n === o || (n.timeMs === o.timeMs && n.lane === o.lane && n.type === o.type && n.endTimeMs === o.endTimeMs); });
    } }
  }
  ok('74番 どの曲・仕掛け・ノーツの速さでも、早く判定線に触れて見えるノーツを出さない(時刻・レーン・種類は同じ)', names.size >= 12 && before > 0 && after === 0 && moved <= 4 && kept, `${names.size}曲 ${tables}譜面・直す前 ${before}件 → ${after}件・1譜面で移すのは最大 ${moved}個`);
  ok('74番 仕掛けの無い演奏・速さの表の無い曲では、譜面をそのまま使う', (() => { const x = R.songs.find((q) => q.songId === 'evans').difficulties.MASTER, plain = R.songs.map((q) => q.difficulties && q.difficulties.HARD).find((q) => q && !q.scrollChanges); return D.rhythmDungeonCalmNotes(x, null, 900) === x && D.rhythmDungeonCalmNotes(plain, D.rhythmDungeonScrollTable('wobble'), 900) === plain; })());
  ok('74番 演奏は、移したあとの譜面で遊ぶ', /const chart=calmChart\|\|transformedChart\|\|rawChart/.test(play));
}
{ // 83: 最後の階の前に、働かない強化を出さない
  const last = { ...D.rhythmDungeonNewRun('middle', T0 + 1, 'd', true), floor: 3 }, mid = { ...last, floor: 2 }; const seenL = new Set(), seenM = new Set(); let three = true;
  for (let i = 0; i < 400; i++) { const a = D.rhythmDungeonBoonChoices(last, rand); three = three && a.length === 3; a.forEach((x) => seenL.add(x)); D.rhythmDungeonBoonChoices(mid, rand).forEach((x) => seenM.add(x)); }
  ok('83番 最後の階の前には 階ごとに回復・予知・完璧の加護 を出さない(途中の階では出る)', three && D.RHYTHM_DUNGEON_BOONS_AFTER_ONLY.every((x) => !seenL.has(x) && seenM.has(x)));
  const inf = { ...D.rhythmDungeonNewRun('endless', T0 + 1, 'd', true), floor: 30 }; const seenI = new Set(); for (let i = 0; i < 400; i++) D.rhythmDungeonBoonChoices(inf, rand).forEach((x) => seenI.add(x)); ok('83番 無限回廊では今までどおり出る', D.RHYTHM_DUNGEON_BOONS_AFTER_ONLY.every((x) => seenI.has(x)));
}
{ // 84: 番人の体力は難易度の満点の9割まで(MASTER・HELL・分からないときは90万のまま)
  ctx.RHYTHM_DIFFICULTIES = [['HARD', 900000], ['EXPERT', 950000], ['MASTER', 1000000], ['HELL', 1050000]].map(([id, maxScore]) => ({ id, maxScore }));
  ok('84番 番人の体力 HARD 81万・EXPERT 85.5万・MASTER と HELL 90万', ['HARD', 'EXPERT', 'MASTER', 'HELL', ''].map((x) => D.rhythmDungeonGuardHp(x)).join() === '810000,855000,900000,900000,900000');
  const h = (score) => D.rhythmDungeonAfterFloor({ ...run, floor: 5 }, { score, cleared: true }, 500, { songId: 's', diffId: 'HARD' }, () => 0.99); ok('84番 HARD のボスは81万点で撃破', h(810000).state.slainCount === 1 && !h(809999).state.slainCount);
}
{ // 85: 吸い取りだけでは力尽きない
  const total = (n) => { const r = { notes: Array(n) }; let life = 1000; for (let i = 0; i < n; i++) life += D.rhythmDungeonPlayGain({ sap: true }, r, 'GREAT'); return Math.round(life); };
  ok('85番 吸い取りで減るのは1曲500まで・333個までの曲は今までと同じ', total(100) === 850 && total(300) === 550 && [334, 667, 1500, 3000].every((n) => total(n) >= 499), [100, 300, 667, 3000].map((n) => `${n}個→${total(n)}`).join(' '));
}
{ // 86: 拾った物がいっぱいなら祭壇を出さない
  const has = (n) => { const st = { ...run, floor: 3, life: 1000, loot: Array.from({ length: n }, (_, i) => ({ uid: `u${i}` })) }; for (let i = 0; i < 400; i++) if (D.rhythmDungeonDoorChoices(st, rand).some((x) => x.kind === 'altar')) return true; return false; };
  ok('86番 拾った物が30個のときは祭壇を出さない(29個なら出る)', !has(D.RHYTHM_DUNGEON_LOOT_RUN_MAX) && has(D.RHYTHM_DUNGEON_LOOT_RUN_MAX - 1));
}
{ // 89: 黒い鏡で跳ね返した「回復なし」は、階を越えた回復にも効かない
  const st = (gear) => ({ ...run, floor: 2, maxLife: 1000, boons: ['heal80'], room: { kind: 'curse', curses: ['noheal'] }, loot: [{ uid: 'mm', base: 'monol_mirror', rarity: 'L', affixes: [], plus: 0 }], gear });
  const life = (gear, fc) => D.rhythmDungeonAfterFloor({ ...st(gear), ...(fc ? { boons: ['heal80', 'perfect'] } : {}) }, { score: 1, cleared: true, fullCombo: !!fc }, 500, null, () => 0.99).state.life;
  ok('89番 黒い鏡で跳ね返すと、越えた回復と完璧の加護が働く(付けていなければ戻らない)', life({ charm: 'mm' }) === 580 && life({ charm: 'mm' }, true) === 1000 && life({}) === 500 && life({}, true) === 500, `${life({ charm: 'mm' })}/${life({ charm: 'mm' }, true)}/${life({})}`);
}
{ // 画面に出す強化のまとめ・満杯の宝箱・休憩所で戻った分(2026-12-26)
  const boons = ['life200', 'heal80', 'life200', 'combo', 'nazo', 'life200'], before = boons.join();
  const groups = D.rhythmDungeonBoonGroups(boons);
  ok('強化のまとめ: 同じ種類は1つにして数を付ける・取った順・知らない強化は出さない・元の並びは変えない', groups.map((g) => `${g.id}${g.n}`).join() === 'life2003,heal801,combo1' && boons.join() === before, groups.map((g) => `${g.id}×${g.n}`).join());
  ok('強化のまとめ: 無い・壊れた値でも空', [null, undefined, 'x', []].every((v) => D.rhythmDungeonBoonGroups(v).length === 0));
  ok('地図の強化は、まとめた札で出す', /rhythmDungeonBoonGroups\(run\.boons\)\.map\(\(g\) => <RhythmDungeonBoonChip key=\{g\.id\} id=\{g\.id\} n=\{g\.n\} \/>\)/.test(screen));
  const lootOf = (n) => ({ loot: Array.from({ length: n }, (_, i) => ({ uid: `u${i}` })) }), max = D.RHYTHM_DUNGEON_LOOT_RUN_MAX;
  ok('満杯の宝箱: 知らせが出るのは、本当に拾えないときだけ', [0, 1, max - 1, max, max + 1].every((n) => D.rhythmDungeonLootFull(lootOf(n)) === (D.rhythmDungeonAddLoot(lootOf(n), { uid: 'new' }).found === null)) && !D.rhythmDungeonLootFull(null));
  ok('満杯の宝箱: 扉の札と助手のひとことの両方で知らせる', screen.includes("shown === 'treasure' && rhythmDungeonLootFull(run) ? '満杯で拾えない' : room.gain") && /rhythmDungeonLootFull\(run\) \? '拾った物がいっぱい/.test(screen));
  const restAt = (life) => D.rhythmDungeonChooseDoor({ ...run, floor: 3, cleared: 2, life, maxLife: 1000, picksLeft: 0, doors: [{ kind: 'rest' }] }, 0);
  const rows = [[500, 800, '休憩所でライフ +300'], [700, 1000, '休憩所でライフ +300(満タン)'], [880, 1000, '休憩所でライフ +120(満タン)'], [1000, 1000, '休憩所。ライフは満タンのまま']];
  ok('休憩所: 知らせの数は、実際に戻った分', rows.every(([life, to, note]) => { const r = restAt(life); return r.state.life === to && r.note === note; }), rows.map(([life]) => restAt(life).note).join(' / '));
}
console.log(ng ? `NG ${ng} 件` : '全部 OK');
process.exit(ng ? 1 : 0);
