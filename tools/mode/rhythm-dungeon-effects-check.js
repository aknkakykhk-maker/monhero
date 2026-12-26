#!/usr/bin/env node
// ビートダンジョン・無限回廊の効き目の総点検(2026-12-17 社長「コンボ数でライフ回復とか能力の効果出てない」「ダンジョンでもう一度って必要なくない？」
//   「長い曲来るとやだから(原曲は)省く」)。調べた表: docs/progress/rhythm-dungeon-effects-2026-12-17/README.md
//   node tools/mode/rhythm-dungeon-effects-check.js
// 見ること:
//   ・効き目ごとに、演奏の中・階の点数の数字が本当に変わる(コンボで回復・点の倍率・呪い・装備)
//   ・結果の画面に出す点数の内わけを掛け合わせると、本当の階の点数(rhythmDungeonFloorScore)と同じになる(数字を変えていない)
//   ・ダンジョン・無限回廊の結果に「もう1度プレイ」が出ない(ビートクエストとふつうの曲は今のまま)
//   ・ショートがある曲は、ダンジョンの候補に原曲が出ない(リミックスなどの別の版は残す)
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let ng = 0;
const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note ? ` (${note})` : ''}`); };

// 同じ曲の版の表(data/rhythm-mode.js)だけを切り出す。ファイル全体は大きいので読み込まない
const modeSrc = read('monster-hero/data/rhythm-mode.js');
const gStart = modeSrc.indexOf('const RHYTHM_SONG_VERSION_GROUPS=Object.freeze([');
const gEnd = modeSrc.indexOf('\n]);', gStart);
ok('版の表(RHYTHM_SONG_VERSION_GROUPS)が見つかる', gStart >= 0 && gEnd > gStart);
const groupsSrc = modeSrc.slice(gStart, gEnd + 4);

const P = 'monster-hero/src/parts/';
const dungeonSrc = read(P + '39-rhythm-dungeon.jsx');
const effectsSrc = read(P + '39-rhythm-dungeon-effects.jsx');
const playSrc = read(P + '30-rhythm-play.jsx');
const screenSrc = read(P + '80-screen-rhythm-dungeon.jsx');
const uiSrc = read(P + '39-rhythm-dungeon-effects-ui.jsx');

const load = (withEffects) => {
  const ctx = { Math, Date, Number, JSON, Object, Array, Set, Map, String, RegExp };
  vm.createContext(ctx);
  vm.runInContext(`${groupsSrc}\n${dungeonSrc}\n${withEffects ? effectsSrc : ''}\nthis.D={RHYTHM_SONG_VERSION_GROUPS,rhythmDungeonPool,rhythmDungeonPickSong,rhythmDungeonPlayGain,rhythmDungeonPlayConfig,rhythmDungeonScaleLife,rhythmDungeonFloorScore,rhythmDungeonAfterFloor,rhythmDungeonNewRun,rhythmDungeonCurseSettings,rhythmDungeonTransformChart,rhythmDungeonLiftJudgment,RHYTHM_DUNGEON_SAP,RHYTHM_DUNGEON_CURSE_HEAVY,RHYTHM_DUNGEON_LIFE${withEffects ? ',rhythmDungeonDropLongOriginals,rhythmDungeonShortOfHead,rhythmDungeonFloorScoreParts,rhythmDungeonResultInfo,rhythmDungeonGainReasons,rhythmDungeonRateText' : ''}};`, ctx);
  return ctx.D;
};
const D = load(true);
const LIFE = D.RHYTHM_DUNGEON_LIFE;

// ── 演奏の中のライフ(コンボで回復ほか) ──────────────────
{
  const dg = { marvHeal: 1, healScale: 1 };
  const run = {};
  const gains = [];
  for (let i = 0; i < 20; i++) gains.push(D.rhythmDungeonPlayGain(dg, run, 'MARVELOUS'));
  ok('癒やしの MARVELOUS: 10回ごとにライフ +10(演奏の中の数字が変わる)', gains[9] === 10 && gains[19] === 10 && gains.filter((g) => g > 0).length === 2, gains.join());
  const run2 = { dgMarv: 9 };
  D.rhythmDungeonPlayGain(dg, run2, 'MARVELOUS');
  ok('癒やしの MARVELOUS が働いた理由を見分けられる(札に名前が出る)', D.rhythmDungeonGainReasons(dg, run2, 'MARVELOUS').map((w) => w.id).join() === 'marvheal');
}
{
  const dg = { drain: 1, healScale: 1 };
  const run = {};
  let total = 0, at = -1;
  for (let i = 1; i <= 60; i++) { const g = D.rhythmDungeonPlayGain(dg, run, 'GREAT'); total += g; if (g > 0 && at < 0) at = i; }
  ok('吸い取り: 50コンボでライフ +15', at === 50 && total === 15, `at ${at} total ${total}`);
  D.rhythmDungeonPlayGain(dg, run, 'MISS');
  ok('吸い取り: MISS で数え直し', run.dgStreak === 0);
  const r2 = { dgStreak: 49 }; D.rhythmDungeonPlayGain(dg, r2, 'GOOD');
  ok('吸い取りが働いた理由を見分けられる', D.rhythmDungeonGainReasons(dg, r2, 'GOOD').map((w) => w.id).join() === 'drain');
}
{
  const dg = { chainHeal: 20, healScale: 1 };
  ok('なぞり回復: なぞりを最後まで取るとライフ +20・ふつうのノーツでは戻らない', D.rhythmDungeonPlayGain(dg, {}, 'GREAT', true) === 20 && D.rhythmDungeonPlayGain(dg, {}, 'GREAT', false) === 0);
  ok('なぞり回復が働いた理由を見分けられる', D.rhythmDungeonGainReasons(dg, {}, 'GREAT', true).map((w) => w.id).join() === 'chainheal');
}
{
  // 最大ライフが増えると、演奏の中(0〜1000)では回復が小さく見える。healScale で実際のライフの +10 に合わせる
  const st = { ...D.rhythmDungeonNewRun('middle', 0, 'd', true), boons: ['marvheal', 'life200'], maxLife: 1200, life: 1200 };
  const cfg = D.rhythmDungeonPlayConfig(st);
  const run = { dgMarv: 9 };
  const g = D.rhythmDungeonPlayGain(cfg, run, 'MARVELOUS');
  ok('最大ライフ 1200 でも、癒やしは実際のライフで +10(演奏の中では 1000/1200 倍)', cfg.marvHeal === 1 && Math.abs(g / cfg.healScale - 10) < 1e-9, `${g}`);
}
{
  ok('ボスの吸い取り: ノーツごとにライフが減る', D.rhythmDungeonPlayGain({ sap: true }, {}, 'GREAT') === -D.RHYTHM_DUNGEON_SAP);
  ok('呪い「回復なし」: 増えるときはライフが変わらない', D.rhythmDungeonScaleLife(500, 520, 1, true) === 500 && D.rhythmDungeonScaleLife(500, 450, 1, true) === 450);
  ok('判定の幅 ＋: BAD が GOOD に・2つで GOOD が GREAT に・MISS は上げない', D.rhythmDungeonLiftJudgment('BAD', 1) === 'GOOD' && D.rhythmDungeonLiftJudgment('GOOD', 2) === 'GREAT' && D.rhythmDungeonLiftJudgment('MISS', 2) === 'MISS');
}
// 演奏の画面が、その数字をライフに足している・札を出している(書き換えの見張り)
ok('演奏の画面: 回復をライフに足す(回復なしの階は足さない)', /if\(g>0&&dg\.noHeal!==true\)run\.life=Math\.min\(RHYTHM_LIFE_MAX,run\.life\+g\);else if\(g<0\)run\.life=Math\.max\(0,run\.life\+g\);/.test(playSrc));
ok('演奏の画面: 回復が働いたら札を出し、戻ったぶんを数える', /rhythmDungeonGainReasons\(dg,run,judgment,chainDone\)/.test(playSrc) && /run\.dgHealed=\(run\.dgHealed\|\|0\)\+real/.test(playSrc) && /rhythmDungeonShowPop\(dungeonPopRef\.current,/.test(playSrc));
ok('演奏の画面: 盾・不屈が働いたら札を出す', /judgment='GOOD';if\(typeof rhythmDungeonShowPop==='function'\)rhythmDungeonShowPop\(dungeonPopRef\.current,'盾/.test(playSrc) && /revived=true;if\(typeof rhythmDungeonShowPop==='function'\)rhythmDungeonShowPop\(dungeonPopRef\.current,'不屈/.test(playSrc));
ok('演奏の画面: 札の箱を置く(ビートクエストには置かない)', /dungeon&&!dungeon\.quest&&!tutorial&&!calibrating&&typeof RhythmDungeonLifePop==='function'&&<RhythmDungeonLifePop popRef=\{dungeonPopRef\}\/>/.test(playSrc) && /function RhythmDungeonLifePop/.test(uiSrc));

// ── 呪い(演奏に渡す値が変わる) ───────────────────────
{
  const base = { ...D.rhythmDungeonNewRun('middle', 0, 'd', true), floor: 2 };
  const plain = D.rhythmDungeonPlayConfig(base);
  const heavy = D.rhythmDungeonPlayConfig({ ...base, room: { kind: 'curse', curses: ['heavy'] } });
  ok('呪い「重い一打」: ライフの減りが 1.5 倍', Math.abs(heavy.damageScale / plain.damageScale - D.RHYTHM_DUNGEON_CURSE_HEAVY) < 1e-9);
  const noheal = D.rhythmDungeonPlayConfig({ ...base, room: { kind: 'curse', curses: ['noheal'] } });
  ok('呪い「回復なし」: 演奏に noHeal が渡る', noheal.noHeal === true);
  const s = D.rhythmDungeonCurseSettings({ mirrorChart: false, laneCover: 0, noteSpeed: 6 }, ['mirror', 'sudden', 'fast']);
  ok('呪い「左右反転・急に現れる・速いノーツ」: 演奏の設定が変わる', s.mirrorChart === true && s.laneCover > 0 && s.noteSpeed === 9);
  const hid = D.rhythmDungeonPlayConfig({ ...base, room: { kind: 'curse', curses: ['hidden', 'wobble'] } });
  ok('呪い「消えるノーツ・速さが揺れる」: 演奏の仕掛けが渡る', Array.isArray(hid.fx) && hid.fx.includes('hidden') && Array.isArray(hid.scroll) && hid.scroll.length > 0);
  const chart = { notes: [{ lane: 0, timeMs: 0 }, { lane: 5, timeMs: 10 }] };
  const sw = D.rhythmDungeonTransformChart(chart, ['swap']);
  ok('呪い「レーン入れ替え」: 譜面が作り変わる(元の譜面は変えない)', sw !== chart && JSON.stringify(sw.notes) !== JSON.stringify(chart.notes) && chart.notes[0].lane === 0);
}

// ── 階の点数の倍率 ─────────────────────────────
{
  const res = { score: 800000, maxCombo: 250, cleared: true, dungeonEndLife: 600, judgments: { MARVELOUS: 0 } };
  const st = { ...D.rhythmDungeonNewRun('middle', 0, 'd', true), floor: 2 };
  const plain = D.rhythmDungeonFloorScore(st, res);
  ok('倍率なしの階の点数は演奏の点のまま', plain === 800000);
  ok('点数 ×2: 階の点数が2倍', D.rhythmDungeonFloorScore({ ...st, boons: ['x2'] }, res) === 1600000);
  ok('コンボ倍率: 250コンボで ×1.10', D.rhythmDungeonFloorScore({ ...st, boons: ['combo'] }, res) === 880000);
  ok('呪い返し: 呪いの階で ×1.5', D.rhythmDungeonFloorScore({ ...st, boons: ['cursebreak'], room: { kind: 'curse', curses: ['heavy'] } }, res) === 1200000);
  ok('背水: ライフ3割未満で越えたら ×1.3', D.rhythmDungeonFloorScore({ ...st, boons: ['backwater'] }, { ...res, dungeonEndLife: 200 }) === 1040000);
  const gearSt = { ...st, loot: [{ uid: 'a', base: 'tiger_claw', affixes: [{ k: 'score', v: 3 }], plus: 0 }], gear: { arm: 'a' } };
  ok('装備: 雷の爪(50コンボごと +3%)と刻印の点数 +3% が効く', D.rhythmDungeonFloorScore(gearSt, res) === Math.floor(800000 * (1 + 0.03 + 0.03 * 5) + 1e-9));
  // 結果の画面に出す内わけを掛け合わせると、本当の階の点数と同じ(数字を変えていない)
  const cases = [
    st, { ...st, boons: ['x2', 'combo', 'combo'] }, { ...st, boons: ['cursebreak', 'backwater'], room: { kind: 'curse', curses: ['fast'] } },
    gearSt, { ...gearSt, floor: 5, loot: [...gearSt.loot, { uid: 'b', base: 'guard_crown', affixes: [], plus: 1 }], gear: { arm: 'a', chest: 'b' }, boons: ['x2'] },
  ];
  const r2 = [res, { ...res, dungeonEndLife: 120, dungeonBuddyShare: 0.2, maxCombo: 431 }];
  let same = true; const bad = [];
  for (const c of cases) for (const r of r2) {
    const parts = D.rhythmDungeonFloorScoreParts(c, r);
    const prod = Math.floor(r.score * parts.reduce((m, p) => m * p.rate, 1) + 1e-9);
    const real = D.rhythmDungeonFloorScore(c, r);
    if (prod !== real) { same = false; bad.push(`${prod}≠${real}`); }
  }
  ok('結果の内わけを掛けると本当の階の点数と同じ', same, bad.join(' '));
  const info = D.rhythmDungeonResultInfo({ ...st, boons: ['x2'] }, res);
  ok('結果の札: この階の点数と内わけ(点数 ×2)を出す', info && info.total === 1600000 && info.raw === 800000 && info.parts.some((p) => p.id === 'x2' && p.rate === 2));
  ok('倍率の書き方: ×2・×1.1・×1.05', D.rhythmDungeonRateText(2) === '×2' && D.rhythmDungeonRateText(1.1) === '×1.1' && D.rhythmDungeonRateText(1.05) === '×1.05');
}
// ── 階を越えたときのライフの戻り ────────────────────
{
  const st = { ...D.rhythmDungeonNewRun('middle', 0, 'd', true), floor: 2, life: 500, boons: ['heal80'] };
  const res = { score: 500000, maxCombo: 100, cleared: true, dungeonEndLife: 500, judgments: { MARVELOUS: 0 } };
  const info = D.rhythmDungeonResultInfo(st, res);
  const after = D.rhythmDungeonAfterFloor(st, res, 500, null, () => 0.999).state;
  ok('階ごとに回復 80: 結果の札に +80・本当に越えたあとも +80', info.heal === 80 && after.life === 580, `${info.heal} ${after.life}`);
  const cursed = D.rhythmDungeonResultInfo({ ...st, room: { kind: 'curse', curses: ['noheal'] } }, res);
  ok('呪い「回復なし」の階は戻らない(札もそう書く)', cursed.heal === 0 && cursed.noHeal === true);
  const full = D.rhythmDungeonResultInfo({ ...st, boons: ['perfect'] }, { ...res, fullCombo: true });
  ok('完璧の加護: フルコンボで満タン', full.full === true && full.lifeNext === st.maxLife);
  const down = D.rhythmDungeonResultInfo(st, { ...res, cleared: false, dungeonEndLife: 0 });
  ok('力尽きた階は戻りを出さない', down.cleared === false && down.heal === 0);
  // 番人の体力を削り切る点でも、力尽きた階では「番人を撃破！」を出さない
  const bossSt = { ...st, floor: 10, total: 10 };
  const bossRes = { ...res, score: 1000000 };
  const won = D.rhythmDungeonResultInfo(bossSt, bossRes);
  const lost = D.rhythmDungeonResultInfo(bossSt, { ...bossRes, cleared: false, dungeonEndLife: 0 });
  ok('番人を撃破: クリアした階だけに出す', won.boss && won.slain === true && lost.boss && lost.slain === false, `${!!won.boss} ${won.slain} ${lost.slain}`);
  ok('結果の札を出しても潜りは変わらない(読むだけ)', st.life === 500 && st.floor === 2 && st.boons.length === 1);
}

// ── 結果の画面の「もう1度プレイ」 ───────────────────
ok('ダンジョン・無限回廊の結果には「もう1度プレイ」を出さない(ビートクエストは今のまま)', /\{!multi&&!raidPlay&&!\(dungeon&&!dungeon\.quest\)&&<button data-rhythm-result-retry /.test(playSrc) && (playSrc.match(/data-rhythm-result-retry/g) || []).length === 1);
ok('ダンジョン・無限回廊の結果のボタンは「ダンジョンへ戻る」「無限回廊へ戻る」', /dungeon&&!dungeon\.quest\?\(dungeon\.endless\?'無限回廊へ戻る':'ダンジョンへ戻る'\)/.test(playSrc));
ok('ダンジョンの結果は BEST SCORE の代わりに階の点数の札', /<RhythmDungeonResultScore info=/.test(playSrc) && /!tutorialProp&&!\(dungeon&&!dungeon\.quest\)&&!\(result\.isNewRecord/.test(playSrc));
ok('ダンジョンの画面: 結果の札の材料(resultInfo)と無限回廊の印を演奏へ渡す', /resultInfo: \(res\) => rhythmDungeonResultInfo\(run, res, endless\)/.test(screenSrc) && /const endless = rhythmDungeonIsEndless\(run\.course\);/.test(screenSrc));

// ── 原曲とショート ─────────────────────────────
{
  const map = D.rhythmDungeonShortOfHead();
  ok('ショートの版がある組を全部拾う(short ver. の組の数と同じ)', map.size === D.RHYTHM_SONG_VERSION_GROUPS.filter((g) => g.slice(1).some((r) => /short/i.test(r[1]))).length && map.size >= 20, `${map.size}`);
  ok('id が _short で終わらないショート(crazy_party_night)も拾う', map.get('crazy_party_night_full') === 'crazy_party_night');
  ok('束ねの表に無いショート(stay_with_me_short など)も拾う', map.get('stay_with_me') === 'stay_with_me_short' && map.get('monster') === 'monster_short' && map.get('rose') === 'rose_short');
  ok('ショートの無い組(メガロバニアのスマブラ版など)は外さない', !map.has('megalovania_sans') && !map.has('gourmet_race_64'));

  const mk = (songId, ms, diffs = ['HARD', 'HELL']) => ({ songId, difficulties: Object.fromEntries(diffs.map((d, i) => [d, { level: 10 + i * 20 + (ms % 7), durationMs: ms, notes: [{}] }])) });
  const songs = [
    mk('stay_with_me', 240000), mk('pandora_boss_remix', 230000), mk('stay_with_me_short', 90000),
    mk('rose', 250000), mk('rose_short', 95000, ['HARD']),
    mk('megalovania_sans', 200000), mk('megalovania_smash', 210000),
  ];
  for (let i = 0; i < 12; i++) songs.push(mk(`other_${i}`, 100000 + i * 1000));
  const ids = songs.map((s) => s.songId);
  const pool = D.rhythmDungeonPool(songs, ids, ['HARD', 'HELL']);
  const has = (id, d) => pool.some((p) => p.songId === id && p.diffId === d);
  ok('ショートがある曲の原曲はダンジョンの候補に出ない', !has('stay_with_me', 'HARD') && !has('stay_with_me', 'HELL') && has('stay_with_me_short', 'HELL'));
  ok('リミックスなど、ショートでない別の版は残す', has('pandora_boss_remix', 'HELL') && has('megalovania_sans', 'HELL') && has('megalovania_smash', 'HELL'));
  ok('ショートにその難易度が無いときは原曲を残す(曲が消えない)', !has('rose', 'HARD') && has('rose', 'HELL'));
  const pool2 = D.rhythmDungeonPool(songs, ids.filter((id) => id !== 'stay_with_me_short'), ['HARD']);
  ok('ショートを持っていない・開いていないときは原曲を残す', pool2.some((p) => p.songId === 'stay_with_me'));
  const lockShortHell = D.rhythmDungeonPool(songs, ids, ['HELL'], (id, d) => !(id === 'stay_with_me_short' && d === 'HELL'));
  ok('ショートの難易度が開いていないときは原曲を残す', lockShortHell.some((p) => p.songId === 'stay_with_me'));
  // ボスの階(長い曲を優先)でも原曲は来ない
  let seed = 7; const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const picked = new Set();
  for (let i = 0; i < 300; i++) { const p = D.rhythmDungeonPickSong({ songs, pickableIds: ids, courseId: 'middle', floor: 5, usedOwners: [], rand }); if (p) picked.add(p.songId); }
  ok('ボスの階でも、ショートがある曲の原曲は選ばれない', !picked.has('stay_with_me') && picked.size > 0, [...picked].join());
  // 効き目の部品を読まないとき(検査が 39-rhythm-dungeon.jsx だけを読む場合)は今までどおり
  const D0 = load(false);
  ok('部品を読まないときは今までどおり原曲も入る(ほかの検査を変えない)', D0.rhythmDungeonPool(songs, ids, ['HARD']).some((p) => p.songId === 'stay_with_me'));
}
ok('候補の札を作るところで原曲を外す(1行だけ)', /if \(typeof rhythmDungeonDropLongOriginals === 'function'\) rhythmDungeonDropLongOriginals\(out\);\s*\/\/[^\n]*\n\s*return out\.sort\(/.test(dungeonSrc));

console.log(ng ? `\nNG ${ng}` : '\nすべて OK');
process.exit(ng ? 1 : 0);
