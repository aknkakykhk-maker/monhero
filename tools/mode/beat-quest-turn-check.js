#!/usr/bin/env node
// ビートクエストのターン制(monster-hero/src/parts/39-beat-quest-turn.jsx・T1・r1211-026)を確かめる。
//   node tools/mode/beat-quest-turn-check.js
// 見ること: 技の短い譜面の作り手が、全527技 × 段1〜5 × ボスの曲3つで決まりを守る(同時は2つまで・同時は左右に分ける・
//   同じ側の押し始めは 90ms 以上・長押しの間はその側に置かない・区間の中に収まる・同じ技はいつも同じ譜面)/
//   素早さ順(敵も含む)/ 成績 → ダメージ・防ぐ / 全体の技と1体の技 / 勝ち負け / 演奏画面と本体の口 / 保存しない
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let ng = 0;
const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note ? ` (${note})` : ''}`); };

const questContext = require('./lib/beat-quest-context');
const ctx = questContext({ Math, Object, Array, JSON, String, Number, Set, RHYTHM_LANE_COUNT: 6,
  ALL_PLAYER_MONSTERS: { Mocchi: { baseGuts: 140 }, Tiger: { baseGuts: 110 }, Pixie: { baseGuts: 170 }, Kyubi: { baseGuts: 150 } },
  beatQuestMemberStats: (m) => ({ sp: m.sp, lv: 1, atk: 14, hp: 100 }) });
const src = ['song-beats', 'song-chart', 'turn', 'song-pick', 'foe-set'].map((x) => read(`monster-hero/src/parts/39-beat-quest-${x}.jsx`)).join('\n');
const expBase = read('monster-hero/src/parts/39-beat-quest.jsx').match(/^const beatQuestAdventureBaseExp = [^\n]+;/m);
if (!expBase) throw new Error('敵Lvの経験値の式が見つからない');
vm.runInContext(`${read('monster-hero/data/assistant-masmon-techs.js')}\n${expBase[0]}\n${src}\nthis.T=ASSISTANT_MASMON_TECHS;this.Q={beatQuestDanShift,beatQuestDanCap,BEAT_QUEST_DAN_CAP,BEAT_QUEST_RANK_DAN,BEAT_QUEST_TECH_COST,beatQuestTechEffects,beatQuestSupportApply,beatQuestSupportOf,beatQuestGuardActs,beatQuestChartKindOf,BEAT_QUEST_IDLE,BEAT_QUEST_SUPPORT,beatQuestSaeOf,BEAT_QUEST_FORMULA,beatQuestAtkValue,beatQuestDefFrac,beatQuestKindOf,beatQuestGuardMul,beatQuestStatsAt,beatQuestStatsWithFx,beatQuestBaseStats,beatQuestFoeStats,beatQuestFoeAim,beatQuestAimWeights,beatQuestHateGain,beatQuestHateFlames,beatQuestHateLevel,beatQuestPickTechFor,beatQuestTechMul,beatQuestGuardEff,BEAT_QUEST_TECH_CURVE,BEAT_QUEST_SAE,beatQuestInscSlots,BEAT_QUEST_GEAR_CAP,beatQuestGearAtkMul,beatQuestGearDmgCap,beatQuestGuardDiv,BEAT_QUEST_EXP,beatQuestFightExp,BEAT_QUEST_SONG_GRID,BEAT_QUEST_TURN_BOSSES,beatQuestTechChart,beatQuestAutoTechs,beatQuestTurnStart,beatQuestTurnOrder,beatQuestTurnApply,beatQuestTurnNow,beatQuestRateOf,beatQuestTechTarget,beatQuestFoeTechNow,beatQuestTechStars,beatQuestTechDan,beatQuestFoeLen,beatQuestSongSecs,BEAT_QUEST_MUSIC_TECHS,beatQuestTechsOf,beatQuestMonOf,BEAT_QUEST_RUN_KINDS,beatQuestRunPlan,beatQuestRunStart,beatQuestRunSettle,beatQuestRunNext,beatQuestRunSecondKind,BEAT_QUEST_MINION_SONGS,beatQuestPerfOf,beatQuestTechCost,BEAT_QUEST_REST_ID,beatQuestLoadout,BEAT_QUEST_GUTS_MAX,beatQuestTechById,BEAT_QUEST_GEAR_BASES,BEAT_QUEST_GEAR_BY_ID,BEAT_QUEST_GEAR_SLOTS,BEAT_QUEST_RARITIES,BEAT_QUEST_UI_KEY,beatQuestNormalizeUi,BEAT_QUEST_CODEX_KEY,beatQuestNormalizeCodex,beatQuestCodexGot,BEAT_QUEST_FORGE,BEAT_QUEST_MATS_KEY,beatQuestNormalizeMats,beatQuestItemFx,beatQuestItemScore,beatQuestCanEnhance,beatQuestEnhance,beatQuestSalvage,BEAT_QUEST_INSCS,BEAT_QUEST_INSC_RULE,BEAT_QUEST_INSC_SLOTS,beatQuestNormalizeInsc,beatQuestRollInsc,beatQuestInherit,beatQuestInheritDonors,beatQuestReroll,beatQuestRerollCost,beatQuestEvolve,beatQuestEvolveCost,beatQuestLimitBreak,beatQuestLimitFodder,beatQuestFuse,beatQuestFuseSlots,beatQuestItemName,beatQuestAutoEquip,beatQuestGearScore,BEAT_QUEST_GEAR_KEY,BEAT_QUEST_LOADOUT_KEY,beatQuestNormalizeGear,beatQuestNormalizeLoadout,beatQuestGearFx,beatQuestGearPerf,beatQuestDropChoices,beatQuestRng,BEAT_QUEST_MINION_SONG_BY_SP,beatQuestEffOf,BEAT_QUEST_BOSS_ROUNDS,BEAT_QUEST_SETS,beatQuestSetsOn,BEAT_QUEST_SET_CHAIN,BEAT_QUEST_AWAKE_WEEKLY,BEAT_QUEST_WEEKLY_KEY,beatQuestNormalizeWeekly,beatQuestAwakeGrant,beatQuestEndlessKeeperOk,beatQuestAwakeMatsOn};`, ctx);
const Q = ctx.Q;
const all = [...Object.values(ctx.T.species).flat(), ...Object.values(Q.BEAT_QUEST_MUSIC_TECHS).flat()];
// 支援・回復のわざ(武器の形のわざ・社長 12/14)の譜面も同じ手の決まりで見る: 今の技の一部に役目を付けた見本
const ROLES = ['heal', 'cheer', 'drain', 'guard', 'guts'];
const supAll = ROLES.flatMap((role, k) => all.slice(k * 7, k * 7 + 7).map((t) => ({ ...t, id: `${t.id}-${role}`, role })));
ok('技表の技は500本を超える(31種・2026-12-19 フロリエルを足した)+音楽の技', all.length >= 500 && Object.keys(ctx.T.species).length === 31, `${all.length}本`);
ok('音楽の技(ジャック・パンドラ)は技表と id がかぶらない', Object.values(Q.BEAT_QUEST_MUSIC_TECHS).flat().every((t) => /^bq-/.test(t.id)) && new Set(all.map((t) => t.id)).size === new Set(all.map((t) => t.id)).size);
ok('ジャックは音楽の技だけで4つ以上の技を覚えられる・パンドラは技表の技に音楽の技が足される', Q.beatQuestTechsOf('Jack').length >= 4 && Q.beatQuestTechsOf('Pandora').length === ctx.T.species.Pandora.length + Q.BEAT_QUEST_MUSIC_TECHS.Pandora.length);
ok('音楽の技の名前は札に1行で入る9字まで', Object.values(Q.BEAT_QUEST_MUSIC_TECHS).flat().every((t) => [...t.name].length <= 9));
ok('ジャックの名前と絵がある(味方モンスターの表にいない子)', !!(Q.beatQuestMonOf('Jack') && Q.beatQuestMonOf('Jack').imgUrl && fs.existsSync(path.join(root, 'monster-hero', Q.beatQuestMonOf('Jack').faceIconUrl))));

// 作り手の決まり
let bad = { few: 0, three: 0, sameSide: 0, near: 0, hold: 0, out: 0 }; let total = 0;
// 全部の技 × 段1〜5 × 攻守を、曲と流れる所を順に回しながら(曲 × 所 × 型 × 段の総当たりは beat-quest-song-chart-check.js)
const SONGS = Object.keys(Q.BEAT_QUEST_SONG_GRID); let turn = 0;
for (const t of [...all, ...supAll]) for (const tier of [1, 2, 3, 4, 5]) for (const foe of [false, true]) {
  const song = SONGS[turn++ % SONGS.length], ch = Q.beatQuestTechChart(t, song, tier, foe, false, { k: turn, seed: turn * 31 }); const n = ch.notes; total++;
  if (n.length < 4) bad.few++;
  for (let i = 0; i < n.length; i++) {
    const a = n[i];
    if (a.timeMs < ch.section.startMs || (a.endTimeMs || a.timeMs) > ch.section.endMs) bad.out++;
    const same = n.filter((b) => Math.abs(b.timeMs - a.timeMs) < 30);
    if (same.length > 2) bad.three++;
    if (same.length === 2 && (same[0].lane < 3) === (same[1].lane < 3)) bad.sameSide++;
    for (let j = i + 1; j < n.length && n[j].timeMs - a.timeMs < 90; j++) if (n[j].timeMs - a.timeMs >= 30 && (a.lane < 3) === (n[j].lane < 3)) bad.near++;
    if (a.type === 'HOLD' || a.type === 'SLIDE') for (const b of n) if (b !== a && (b.lane < 3) === (a.lane < 3) && b.timeMs > a.timeMs - 30 && b.timeMs < a.endTimeMs + 40) bad.hold++;
    if (a.type === 'SLIDE' && !a.slidePoints.every((p) => (p.lane < 3) === (a.lane < 3))) bad.hold++; // なぞる手は片側の中だけ
    // 同じ側で地上⇔空中は 150ms 以上(手の決まり)
    for (let j = i + 1; j < n.length && n[j].timeMs - a.timeMs < 150; j++) if ((a.lane < 3) === (n[j].lane < 3) && !!a.skyHeight !== !!n[j].skyHeight && n[j].timeMs - (a.endTimeMs || a.timeMs) < 150) bad.sky = (bad.sky || 0) + 1;
  }
}
ok('どの技の譜面もノーツが4つ以上', bad.few === 0, `${total}本中 ${bad.few}`);
ok('同じ時刻のノーツは2つまで', bad.three === 0, String(bad.three));
ok('同じ時刻の2つは左右の手に分ける', bad.sameSide === 0, String(bad.sameSide));
ok('同じ側の押し始めは 90ms 以上あける(手の決まり)', bad.near === 0, String(bad.near));
ok('長押し・スライドの間は、その側にノーツを置かない(なぞるのは片側の中)', bad.hold === 0, String(bad.hold));
ok('同じ側で地上⇔空中の持ち替えは 150ms 以上(手の決まり)', !bad.sky, String(bad.sky || 0));
ok('ノーツは技の区間(曲の決まった区間)の中', bad.out === 0, String(bad.out));
const t0 = all[0];
ok('くじが無い時(検査・撮る道具)は、同じ技・同じ段・同じ曲ならいつも同じ譜面', JSON.stringify(Q.beatQuestTechChart(t0, 'sheriruth', 2, false).notes) === JSON.stringify(Q.beatQuestTechChart(t0, 'sheriruth', 2, false).notes));
ok('技ごとに譜面が違う', JSON.stringify(Q.beatQuestTechChart(all[0], 'sheriruth', 2, false).notes) !== JSON.stringify(Q.beatQuestTechChart(all[5], 'sheriruth', 2, false).notes));
const secMs = SONGS.map((s) => { const x = Q.beatQuestTechChart(t0, s, 2, false).section; return x.endMs - x.startMs; });
ok('区間は約6秒・どの曲でも同じ長さ(r1223-853)', secMs.every((x) => x >= 5000 && x <= 8000 && Math.abs(x - secMs[0]) < 2), `${Math.round(secMs[0])}ms`);
const dens = (tier) => all.reduce((s, t) => s + Q.beatQuestTechChart(t, 'sheriruth', tier, false).notes.length, 0);
ok('段が上がるとノーツが増える(難しさは段で上げる・5段)', dens(1) < dens(2) && dens(2) < dens(3) && dens(3) < dens(4) && dens(4) < dens(5), [1, 2, 3, 4, 5].map(dens).join('→'));

// 技の選び方
ok('1体に付ける技は4つまで(Lv.1 でも初めから覚えている技がある)', Q.beatQuestAutoTechs('Mocchi', 1).length >= 1 && Q.beatQuestAutoTechs('Mocchi', 50).length === 4);

// ターン
const party = { members: [{ sp: 'Mocchi', exp: 0 }, { sp: 'Tiger', exp: 0 }, { sp: 'Pixie', exp: 0 }] };
const boss = Q.BEAT_QUEST_TURN_BOSSES[0];
let st = Q.beatQuestTurnStart({ party, boss, tier: 2 });
const order = st.queue.map((q) => (q.who === 'foe' ? 'foe' : st.members[q.i].sp));
ok('番の順は素早さ順で、敵も入る', order.length === 4 && order.includes('foe') && st.queue.every((q, k) => k === 0 || (q.who === 'foe' ? st.foe.speed : st.members[q.i].speed) <= (st.queue[k - 1].who === 'foe' ? st.foe.speed : st.members[st.queue[k - 1].i].speed)), order.join('→'));
ok('成績は判定の重みの平均', Math.abs(Q.beatQuestRateOf({ judgments: { MARVELOUS: 2, GREAT: 1, MISS: 1 } }) - (2 + 0.7) / 4) < 1e-9 && Q.beatQuestRateOf({}) === 0);
const hp0 = st.foe.hp;
let guard = 0;
while (Q.beatQuestTurnNow(st).who !== 'ally' && guard++ < 5) st = Q.beatQuestTurnApply(st, 1, null);
const m0 = Q.beatQuestTurnNow(st); const mem = st.members[m0.i];
const a1 = Q.beatQuestTurnApply(st, 1, mem.techs[0]), a0 = Q.beatQuestTurnApply(st, 0, mem.techs[0]);
ok('味方の番: 成績が高いほどダメージが大きい(0% でも少しは当たる)', hp0 - a1.foe.hp > hp0 - a0.foe.hp && hp0 - a0.foe.hp > 0);
let sf = Q.beatQuestTurnStart({ party, boss, tier: 2 }); guard = 0;
while (Q.beatQuestTurnNow(sf).who !== 'foe' && guard++ < 5) sf = Q.beatQuestTurnApply(sf, 1, sf.members[Q.beatQuestTurnNow(sf).i].techs[0]);
const f1 = Q.beatQuestTurnApply(sf, 1, null), f0 = Q.beatQuestTurnApply(sf, 0, null);
const sumHp = (x) => x.members.reduce((s, m) => s + m.hp, 0);
ok('敵の番: 叩くほど受けるダメージが減る(12/14 案A の割合の式なので 100% でも 0 にはならず、0% の半分より小さい)', sumHp(f0) < sumHp(f1) && sumHp(f1) < sumHp(sf) && sumHp(sf) - sumHp(f1) < (sumHp(sf) - sumHp(f0)) / 2);
const ft = Q.beatQuestFoeTechNow(sf); const hurtN = sf.members.filter((m, i) => f0.members[i].hp < m.hp).length;
ok('敵の技は全体(全員に少しずつ)か1体(1体に大きく)', (Q.beatQuestTechTarget(ft) === 'all' && hurtN === 3) || (Q.beatQuestTechTarget(ft) === 'one' && hurtN === 1), `${ft && ft.name} ${Q.beatQuestTechTarget(ft)}`);
let sw = Q.beatQuestTurnStart({ party, boss, tier: 1 }); guard = 0;
while (!sw.over && guard++ < 200) { const n = Q.beatQuestTurnNow(sw); sw = Q.beatQuestTurnApply(sw, 1, n.who === 'ally' ? sw.members[n.i].techs[0] : null); }
ok('全部上手に叩けば勝つ', sw.over === 'win', `${guard}番`);
ok('ボスは数ラウンドで倒せる(長すぎない)', sw.round <= 8, `ラウンド ${sw.round}`);
let sl = Q.beatQuestTurnStart({ party, boss, tier: 3 }); guard = 0;
while (!sl.over && guard++ < 300) { const n = Q.beatQuestTurnNow(sl); sl = Q.beatQuestTurnApply(sl, 0, n.who === 'ally' ? sl.members[n.i].techs[0] : null); }
ok('全部落とせば負ける', sl.over === 'lose');

// 口
const play = read('monster-hero/src/parts/30-rhythm-play.jsx');
ok('演奏画面: ターン制のときだけ、ボスの曲の区間から鳴らす', play.includes("const questAtMs=dungeon&&dungeon.quest&&dungeon.quest.turn&&Number(dungeon.quest.atMs)>0?Number(dungeon.quest.atMs):0;") && play.includes("...(questAtMs>0?{atMs:questAtMs}:{})") && !/quest\.turn&&Number\(dungeonRef\.current\.quest\.atMs\)>0&&typeof audio\.seek/.test(play));
// 区間は用意のときに広げ、start() でそこから鳴らす(頭から鳴らして seek すると曲が飛んで聞こえた・2026-12-13)
ok('音: autoStart:false でも atMs の位置を先に広げ、start() でそこから鳴らす', read('monster-hero/src/parts/14-audio.jsx').includes("start:()=>{if(playing||stopped||naturallyEnded)return playing;return startSource(startAt);}"));
ok('演奏画面: 預かっていた曲は短く消してから止める', play.includes("beatQuestCarryFade(BEAT_QUEST_CARRY_FADE_MS)"));
ok('演奏画面: ターン制のときだけ、曲名の幕を出さない', play.includes("const introMs=tutorial||calibrating||(dungeon&&dungeon.quest&&dungeon.quest.turn)?0:"));
ok('演奏画面: ターン制のときだけ、終えたらすぐ戻る', play.includes("useEffect(()=>{if(!(dungeon&&dungeon.quest&&dungeon.quest.turn))return;"));
const app = read('monster-hero/src/parts/60-app.jsx');
ok('本体: ターン制の番は、ビートランク・ミッション・記録に入れずに戦いを進めるだけ', /if\(rhythmPlay\.dungeon&&rhythmPlay\.dungeon\.quest&&rhythmPlay\.dungeon\.quest\.turn\)\{if\(typeof beatQuestTurnDone==='function'\)await beatQuestTurnDone\(result,rhythmPlay\.dungeon\.quest\);return;\}/.test(app));
ok('計算の部品は保存に触れない', !/storeSet|storeGet|localStorage/.test(src));

// 遠征(3戦・r1211-022 Q4)
{
  const party = { members: [{ sp: 'Mocchi', exp: 0 }, { sp: 'Tiger', exp: 0 }, { sp: 'Pixie', exp: 0 }] };
  const boss = Q.BEAT_QUEST_TURN_BOSSES[0];
  // 技の強さで成功率の差(社長 12/13・案B): ★1 は今のまま・満点はどの★も ×1.5・強い技ほど成績が低いと落ちる。防ぐ番は少しだけ
  {
    const M = Q.beatQuestTechMul, G = Q.beatQuestGuardEff, near2 = (a, b) => Math.abs(a - b) < 0.006;
    // ランク1〜5(社長 12/14 案R1): ランク1 は前の ★1 のまま・満点はどのランクも ×1.5・ランクが上がるほど成績70%の倍率が下がる・ランク5 は成績50%で ×0.1 未満・壊れたランクは1
    ok('技の曲線: ランク1 は今と同じ(0.5 + 効き目)・満点はどのランクも ×1.5・上のランクほど成績70%で下がる・ランク5 は成績50%で ×0.1 未満・壊れたランクは1',
      [0, 0.3, 0.5, 0.7, 0.85, 0.9, 1].every((r) => near2(M(r, 1), 0.5 + Q.beatQuestEffOf(r))) && [1, 2, 3, 4, 5].every((k) => near2(M(1, k), 1.5)) && M(0.5, 5) < 0.1 && [2, 3, 4, 5].every((k) => M(0.7, k) < M(0.7, k - 1)) && near2(M(0.7, 9), M(0.7, 1)),
      `70%: ${[1, 2, 3, 4, 5].map((k) => M(0.7, k).toFixed(2)).join('/')}`);
    ok('防ぐ番: ランク1 は今のまま・上のランクほど受ける・満点はどのランクも受けない・成績80%で ★3 を受ける割合は 35% 以下(急に跳ねない)・90%で ★3 は 20% 以下・満点はどの★も受けない',
      [0.5, 0.8, 0.9].every((r) => near2(G(r, 1), Q.beatQuestEffOf(r))) && 1 - G(0.8, 3) <= 0.35 && 1 - G(0.9, 3) <= 0.2 && 1 - G(0.8, 2) < 1 - G(0.8, 3) && 1 - G(0.8, 3) > 1 - G(0.8, 1) && [1, 2, 3, 4, 5].every((k) => G(1, k) === 1) && [2, 3, 4, 5].every((k) => G(0.8, k) < G(0.8, k - 1)),
      `80%で受ける: ${[1, 2, 3, 4, 5].map((k) => Math.round((1 - G(0.8, k)) * 100)).join('/')}%`);
  }
  // 冴え(社長 12/13「マーベラスほど強くなるように」): JUST MARVELOUS > MARVELOUS > EXCELLENT の順に最後まで伸びる。上限 ×1.9
  {
    const sae = (j) => Q.beatQuestSaeOf(Q.beatQuestPerfOf(j, null));
    const jj = sae({ judgments: { MARVELOUS: 10 }, precise: 10 }), jm = sae({ judgments: { MARVELOUS: 10 }, precise: 0 }), je = sae({ judgments: { EXCELLENT: 10 }, precise: 0 });
    const bad = sae({ judgments: { MARVELOUS: 2, EXCELLENT: 8 }, precise: 99 }); // precise は MARVELOUS の数まで
    ok('冴え: オール JUST MARVELOUS +0.4(×1.9)> オール MARVELOUS +0.25(×1.75)> オール EXCELLENT 0(×1.5 のまま)・JUST は MARVELOUS の数まで・壊れた結果は 0',
      Math.abs(jj - 0.4) < 1e-9 && Math.abs(jm - 0.25) < 1e-9 && je === 0 && Math.abs(bad - (0.25 * 0.2 + 0.15 * 0.2)) < 1e-9 && Q.beatQuestSaeOf(null) === 0 && Q.beatQuestSaeOf({ marv: NaN, just: 5 }) === 0, `${jj}/${jm}/${je}/${bad}`);
  }
  const plan = Q.beatQuestRunPlan({ party, boss, seed: 7 });
  ok('遠征は3戦: 手下 → 手下かエリートかミミック → 今週のボス', plan.length === 3 && plan[0].kind === 'minion' && ['minion', 'elite', 'mimic'].includes(plan[1].kind) && plan[2].kind === 'boss' && plan[2].id === boss.id, plan.map((f) => f.kind).join('→'));
  ok('手下はボスともパーティの子とも違う種族で、1戦目と2戦目もかぶらない', plan[0].sp !== boss.sp && plan[1].sp !== boss.sp && plan[0].sp !== plan[1].sp && !party.members.some((m) => m.sp === plan[0].sp || m.sp === plan[1].sp));
  ok('曲: 手下にも種族の曲・ボスにはボスの曲が付く(流れるのは毎回くじ・ボス戦の最初だけボスの曲・r1223-853)', plan.slice(0, 2).every((f) => Q.BEAT_QUEST_MINION_SONGS.includes(f.songId)) && plan[2].songId === boss.songId);
  ok('種族の曲は拍が分かる', Q.BEAT_QUEST_MINION_SONGS.length >= 20 && Q.BEAT_QUEST_MINION_SONGS.every((id) => { const g = Q.BEAT_QUEST_SONG_GRID[id]; return g && g.bpm >= 138 && g.bpm <= 200 && g.zeroMs >= 0 && g.endMs > 40000; }), `${Q.BEAT_QUEST_MINION_SONGS.length}曲`);
  const bgmSrc = read('monster-hero/src/parts/13-bgm-and-rhythm-settings.jsx'), modeSrc = read('monster-hero/data/rhythm-mode.js');
  ok('手下戦の曲は、ゲームにある曲(配信中のモンヒロビートの曲か、BGM)。新しく作らない', Q.BEAT_QUEST_MINION_SONGS.every((id) => { const g = Q.BEAT_QUEST_SONG_GRID[id]; return g.bgm ? bgmSrc.includes(`id:'${g.bgm}'`) : modeSrc.includes(`songId:'${id}'`) || modeSrc.includes(`songId: '${id}'`) || modeSrc.includes(`"songId":"${id}"`); }));
  ok('敵の種族ごとに曲が決まる(技表の31種すべて・同じ敵はいつも同じ曲)', Object.keys(ctx.T.species).every((sp) => Q.BEAT_QUEST_MINION_SONG_BY_SP[sp] && Q.BEAT_QUEST_SONG_GRID[Q.BEAT_QUEST_MINION_SONG_BY_SP[sp]]) && plan.slice(0, 2).every((f) => f.songId === Q.BEAT_QUEST_MINION_SONG_BY_SP[f.sp]));
  ok('ボスの曲は手下戦に使わない', !['sheriruth', 'humanoid', 'evans'].some((x) => Q.BEAT_QUEST_MINION_SONGS.includes(x)));
  const kinds = new Set(); for (let i = 0; i < 100; i++) kinds.add(Q.beatQuestRunSecondKind(i / 100));
  ok('2戦目はエリートやミミックになることがある', kinds.has('elite') && kinds.has('mimic') && kinds.has('minion'));
  ok('同じ seed なら同じ顔ぶれ', JSON.stringify(Q.beatQuestRunPlan({ party, boss, seed: 7 })) === JSON.stringify(plan));
  ok('手下はボスより体力が少ない', plan[0].hp < boss.hp && Q.BEAT_QUEST_RUN_KINDS.minion.hp < Q.BEAT_QUEST_RUN_KINDS.elite.hp);
  const play = (rate, tier = 2) => {
    let b = Q.beatQuestRunStart({ party, boss, tier, seed: 7 }); let n = 0; const hpAt = [];
    for (let g = 0; g < 500; g++) {
      if (b.over) { b = Q.beatQuestRunSettle(b); if (b.run.ended) break; hpAt.push(b.members.map((m) => m.hp)); b = Q.beatQuestRunNext(b, party); hpAt.push(b.members.map((m) => m.hp)); continue; }
      const now = Q.beatQuestTurnNow(b); b = Q.beatQuestTurnApply(b, rate, now.who === 'ally' ? b.members[now.i].techs[0] : null); n++;
    }
    return { b, n, hpAt };
  };
  const good = play(0.85);
  ok('上手なら3戦を勝ち抜いてボスを倒す', good.b.over === 'win' && good.b.run.step === 2 && good.b.run.ended, `譜面 ${good.n}本`);
  ok('遠征は譜面 20〜40本(約5〜6分)', good.n >= 20 && good.n <= 40, `${good.n}本`);
  ok('体力は次の戦いへ持ち越し、合間に少し戻る(最大を超えない)', good.hpAt.length >= 4 && good.hpAt[1].every((h, i) => h >= good.hpAt[0][i]) && good.hpAt[1].some((h, i) => h > good.hpAt[0][i] || h === good.b.members[i].hpMax));
  ok('ボスへのダメージはボス戦の分だけ数える', good.b.run.bossDealt === good.b.dealt && good.b.run.bossDealt > 0);
  ok('経験値は3戦の合計', good.b.run.exp > good.b.run.gained);
  const bad = play(0);
  ok('全部落とせば途中で倒れて遠征は終わる', bad.b.over === 'lose' && bad.b.run.ended);
  const once = Q.beatQuestRunSettle(Q.beatQuestRunSettle(good.b));
  ok('同じ戦いの勘定は2回足さない', once.run.exp === good.b.run.exp);
}

// ② 技の付け替え・型の効き方・ガッツ
{
  const party = { members: [{ sp: 'Mocchi', exp: 0 }, { sp: 'Tiger', exp: 0 }, { sp: 'Pixie', exp: 0 }] };
  const boss = Q.BEAT_QUEST_TURN_BOSSES[0];
  const learned1 = Q.beatQuestAutoTechs('Mocchi', 1);
  const pickOne = [learned1[learned1.length - 1].id];
  ok('付けた技: 保存した技のうち覚えている物だけを使う', JSON.stringify(Q.beatQuestLoadout('Mocchi', 1, pickOne).map((t) => t.id)) === JSON.stringify(pickOne));
  ok('付けた技: まだ覚えていない技・知らない id は外し、何も残らなければ自動', JSON.stringify(Q.beatQuestLoadout('Mocchi', 1, ['nope'])) === JSON.stringify(Q.beatQuestAutoTechs('Mocchi', 1)));
  const st = Q.beatQuestTurnStart({ party: { ...party, techs: { Mocchi: pickOne } }, boss, tier: 2 });
  ok('戦いの始めはガッツ満タン・付けた技で戦う', st.members.every((m) => m.guts === Q.BEAT_QUEST_GUTS_MAX) && JSON.stringify(st.members[0].techs) === JSON.stringify(pickOne));
  const eco = all.find((t) => t.habit === 'eco'), heavy = all.find((t) => t.habit === 'heavy' && t.guts >= 30);
  { // 使うガッツは 威力の分 + 効果の分(r1214-048 その4・追記45〜48)。省エネはその全部を半分
    const C = Q.BEAT_QUEST_TECH_COST, whole = Math.min(C.cap, Math.round(Math.max(C.min, Math.round(eco.guts * C.mul)) + Q.beatQuestTechEffects(eco).reduce((n, e) => n + e.w * (1 + C.mastery * e.mastery) * e.mul, 0)));
    ok('省エネはガッツが半分で済む(威力の分と効果の分を合わせた全部を半分)', Q.beatQuestTechCost(eco) === Math.round(whole / 2), `${Q.beatQuestTechCost(eco)} / ${whole}`); }
  const j = { MARVELOUS: 6, GREAT: 4 };
  ok('精密は GREAT を高く数える', Q.beatQuestPerfOf({ judgments: j }, 'sure').rate > Q.beatQuestPerfOf({ judgments: j }, 'eco').rate);
  ok('会心は MARVELOUS が55%以上のときだけ(r1211-037 で7割から下げた)', Q.beatQuestPerfOf({ judgments: { MARVELOUS: 11, GREAT: 9 } }, 'crit').crit && !Q.beatQuestPerfOf({ judgments: { MARVELOUS: 5, GREAT: 5 } }, 'crit').crit && !Q.beatQuestPerfOf({ judgments: { MARVELOUS: 10 } }, 'sure').crit);
  // 味方の番まで進める
  let b = Q.beatQuestTurnStart({ party, boss, tier: 2 });
  while (Q.beatQuestTurnNow(b).who !== 'ally') b = Q.beatQuestTurnApply(b, 1, null);
  const now = Q.beatQuestTurnNow(b), m = b.members[now.i], t = Q.beatQuestTechById(m.sp, m.techs[0]);
  // クリティカル(r1218-002・12/18): 1.3 倍(クリティカルの型の技は 1.4 倍)・スーパーは 1.8 倍。前の会心(×1.5)は 12/18 にやめた
  const hit = Q.beatQuestTurnApply(b, { rate: 1, critForce: 0 }, t.id), crit = Q.beatQuestTurnApply(b, { rate: 1, critForce: 1 }, t.id), sup = Q.beatQuestTurnApply(b, { rate: 1, critForce: 2 }, t.id);
  const cm = t.habit === 'crit' ? 1.4 : 1.3;
  ok(`クリティカルはダメージ${cm}倍・スーパーは1.8倍`, Math.abs(crit.dealt - b.dealt - Math.round((hit.dealt - b.dealt) * cm)) <= 1 && Math.abs(sup.dealt - b.dealt - Math.round((hit.dealt - b.dealt) * 1.8)) <= 1, `${hit.dealt - b.dealt}→${crit.dealt - b.dealt}・${sup.dealt - b.dealt}`);
  ok('技を使うとガッツが減る', hit.members[now.i].guts === Q.BEAT_QUEST_GUTS_MAX - Q.beatQuestTechCost(t));
  const low = JSON.parse(JSON.stringify(b)); low.members[now.i].guts = 10;
  const rest = Q.beatQuestTurnApply(low, 0, Q.BEAT_QUEST_REST_ID);
  ok('ためる: ダメージなしでガッツが戻り、番が進む', rest.dealt === b.dealt && rest.members[now.i].guts > 10 && rest.log[rest.log.length - 1].k === 'rest' && rest.queue.length !== low.queue.length);
  const drainT = all.find((x) => x.habit === 'drain');
  const bd = JSON.parse(JSON.stringify(b)); bd.members[now.i].techs = [drainT.id]; bd.members[now.i].sp = Object.keys(ctx.T.species).find((sp) => ctx.T.species[sp].some((x) => x.id === drainT.id));
  const dr = Q.beatQuestTurnApply(bd, 0.9, drainT.id);
  ok('弱体の型(攻撃ダウンの付くわざ): 当てると敵が弱る(次の敵の技は短く・弱い)', dr.foe.drained === true);
  const strongF0 = { ...drainT, rank: 5 }, ch = Q.beatQuestTechChart(strongF0, 'sheriruth', 2, true), sh = Q.beatQuestTechChart(strongF0, 'sheriruth', 2, true, false, { k: 0, seed: 1, len: 0.6 });
  ok('削られた敵の技の譜面は短い(6割の長さ)', sh.notes.length < ch.notes.length && sh.notes.length > 0 && sh.notes.every((n) => (n.endTimeMs || n.timeMs) <= sh.section.endMs));
  let f = dr; let g = 0; while (Q.beatQuestTurnNow(f) && Q.beatQuestTurnNow(f).who !== 'foe' && g++ < 10) f = Q.beatQuestTurnApply(f, 1, f.members[Q.beatQuestTurnNow(f).i].techs[0]);
  const fNot = JSON.parse(JSON.stringify(f)); fNot.foe.drained = false; fNot.foe.buffs = []; // 弱りは追加の効果「攻撃ダウン」(st.foe.buffs)に移した(r1214-048)
  const hurtD = Q.beatQuestTurnApply(f, 0, null).log.slice(-1)[0], hurtN = Q.beatQuestTurnApply(fNot, 0, null).log.slice(-1)[0];
  { const after = Q.beatQuestTurnApply(f, 0, null), ad = (after.foe.buffs || []).find((x) => x.id === 'atkDown');
    ok('弱った敵の技はダメージが小さく、攻撃ダウンは敵の番ごとに1つ減る', hurtD.v < hurtN.v && hurtD.drained && (!ad || ad.turns < (f.foe.buffs || []).find((x) => x.id === 'atkDown').turns)); }
  const r1 = Q.beatQuestTurnStart({ party, boss, tier: 2 }); const spent = JSON.parse(JSON.stringify(r1)); spent.members.forEach((x) => { x.guts = 0; });
  let rr = spent; const round0 = rr.round; while (rr.round === round0 && !rr.over) { const n = Q.beatQuestTurnNow(rr); rr = Q.beatQuestTurnApply(rr, 1, n.who === 'ally' ? Q.BEAT_QUEST_REST_ID : null); }
  ok('ラウンドが回るとガッツが戻る', rr.members.every((x) => x.guts > 0));
  ok('重撃は威力が1.2倍', (() => { const bb = JSON.parse(JSON.stringify(b)); const sp = Object.keys(ctx.T.species).find((k) => ctx.T.species[k].some((x) => x.id === heavy.id)); bb.members[now.i].sp = sp; const a = Q.beatQuestTurnApply(bb, 1, heavy.id); const mm = bb.members[now.i], k = Q.beatQuestKindOf(heavy); return a.dealt - b.dealt === Math.round(Q.beatQuestAtkValue(mm[k]) * Q.beatQuestDefFrac(bb.foe, k) * (heavy.power / 20) * Q.BEAT_QUEST_FORMULA.allyK * 1.5 * 1.2); })());
}

// r1211-037 技の譜面を大きく難しく・変な動き・成績の効き目
{
  const L = require('./rhythm-chart-level.js');
  const DIFF = { 1: 'NORMAL', 2: 'HARD', 3: 'EXPERT', 4: 'MASTER', 5: 'HELL' };
  const med = (a) => { const z = [...a].sort((x, y) => x - y); return z[z.length >> 1]; };
  // むずかしさの基準(社長 r1223-874): ランク3の攻撃の技が、NORMAL=モンヒロビートの EXPERT 並み / HARD=MASTER 並み / EXPERT=HELL 並み / MASTER=HELL 並み+止まる等 / HELL=さらに上。
  //   目安は、配信中の譜面の「いちばん忙しい4.9秒」を同じ式で測った真ん中の値(2026-12-26・tools/mode/beat-quest-dan-compare.js): NORMAL 11・HARD 17・EXPERT 26・MASTER 35・HELL 44
  const rank3 = all.filter((t) => Number(t.rank) === 3 && !t.role);
  const lvOf = (tier, foe) => med(rank3.flatMap((t) => [0, 3, 6].map((k) => L.chartLevel({ notes: Q.beatQuestTechChart(t, 'sheriruth', tier, foe, false, { k, seed: 7 + k }).notes.map((n) => ({ ...n })), durationMs: 5000, laneCount: 6 }, { formula: 'v3', difficulty: 'MASTER', ticks: [] }).level)));
  const lv = [1, 2, 3, 4, 5].map((t) => lvOf(t, false)), lvF = [1, 2, 3, 4, 5].map((t) => lvOf(t, true));
  const near = (v, want) => Math.abs(v - want) <= 5;
  ok('ランク3の技は NORMAL=EXPERT 並み(26)・HARD=MASTER 並み(35)・EXPERT=HELL 並み(44)。どれも ±5 の中(味方も敵も)', rank3.length >= 10 && [lv, lvF].every((v) => near(v[0], 26) && near(v[1], 35) && near(v[2], 44)), `味方 ${lv.join('→')} / 敵 ${lvF.join('→')}・${rank3.length}技`);
  ok('難易度が上がるほど難しい・MASTER は HELL 並みから離れすぎない(44〜54)・HELL はさらに上', [lv, lvF].every((v) => v.every((x, i) => !i || x > v[i - 1]) && v[3] >= 44 && v[3] <= 54 && v[4] >= v[3] + 4));
  const kinds = (tier) => { const k = new Set(); for (let i = 0; i < all.length; i += 3) for (const n of Q.beatQuestTechChart(all[i], 'sheriruth', tier, true).notes) k.add(n.type + (n.skyHeight ? '空' : '') + (n.flickDir ? '向き' : '')); return k; };
  const k1 = kinds(1), k3 = kinds(3);
  ok('長押し・スライド・向きのあるフリックが出る', ['HOLD', 'SLIDE', 'FLICK向き'].every((x) => k1.has(x)), [...k1].join(','));
  // 敵の技は段 D(技の強さ)で濃さが決まる(r1213-001・社長「防御時は敵の攻撃の強さによって譜面むずくなる」)。段1でも強い技は空中が出る。D が1の技には出ない
  const k1w = new Set(); for (let i = 0; i < all.length; i += 3) if (Q.beatQuestTechDan(all[i], 1, true) < 1.5) for (const n of Q.beatQuestTechChart(all[i], 'sheriruth', 1, true).notes) k1w.add(n.type + (n.skyHeight ? '空' : ''));
  ok('空中は HELL 並みの段の手前(D2 をこえた所)から・D1 の技には出ない', ![...k1w].some((x) => x.includes('空')) && k3.has('TAP空'), [...k3].join(','));
  const lenOf = (t) => Q.beatQuestTechChart(t, 'sheriruth', 2, true).notes.length;
  const byRank = [1, 2, 3, 4, 5].map((r) => all.filter((t) => (Number(t.rank) || 1) === r));
  const avg = (xs) => (xs.length ? xs.reduce((n, t) => n + lenOf(t), 0) / xs.length : 0);
  { const n = byRank.map(avg); ok('防ぐ譜面は、技のランク1〜5で1つずつ長く濃くなる(r1223-857)', byRank.every((x) => x.length) && n.every((v, i) => !i || v > n[i - 1]), n.map((v) => v.toFixed(1)).join('→')); }
  ok('今週のボスなどの段 D は「選んだ難易度 + 技のランク」だけで決まる(味方も敵も同じ・前のまま・r1223-857・894)', [1, 2, 3, 4, 5].every((tier) => [1, 2, 3, 4, 5].every((rank) => Q.beatQuestTechDan({ power: 60, rank }, tier) === tier + (rank - 3) * 0.5 && Q.beatQuestTechDan({ power: 5, rank, dan: rank, from: 'weapon' }, tier) === tier + (rank - 3) * 0.5)));
  // 物語・修行(社長 r1223-894・895・898・901・907): 技のランク1つで1段。難易度は見ない。総合力 ÷ 推奨で −1〜+0.5段。第1章は味方 D3・敵 D2(決め技は第7話から D3)で頭打ち
  const danAt = (rank, ratio, ch, foe = false, no = 0, best = false, tier = 2) => Q.beatQuestTechDan({ rank, best }, tier, { ratio, ch, no }, foe), R5 = [1, 2, 3, 4, 5];
  ok('物語・修行の段は、技のランク1〜5で1段ずつ。難易度を変えても動かない', R5.every((r) => R5.every((tier) => danAt(r, 1, 99, false, 0, false, tier) === r)));
  ok('表より大きいランク(6・99)や壊れたランクが来ても、いちばん上・いちばん下の段になる', danAt(6, 1, 99) === 5 && danAt(99, 1, 99) === 5 && danAt(0, 1, 99) === 1 && danAt('x', 1, 99) === 1);
  ok('総合力の差: 上なら最大1段やさしく・下なら最大半段むずかしく・0.5段きざみ・差が大きいほど同じ向き・読めない数は0', (() => { const v = Array.from({ length: 300 }, (_, i) => Q.beatQuestDanShift((i + 1) / 100)); return v[0] === 0.5 && v[299] === -1 && v[99] === 0 && v.every((x, i) => Number.isInteger(x * 2) && (!i || x <= v[i - 1])) && [NaN, undefined, 0, -1].every((x) => Q.beatQuestDanShift(x) === 0); })());
  ok('第1章の頭打ち: 味方は HELL 並みまで・敵は MASTER 並みまで・ボスの決め技だけ第7話から HELL 並み。強さの差でも越えない', R5.every((r) => [0.3, 1, 3].every((q) => danAt(r, q, 1) <= 3 && danAt(r, q, 1, true, 10) <= 2 && danAt(r, q, 1, true, 6, true) <= 2 && danAt(r, q, 1, true, 7, true) <= 3)) && danAt(3, 1, 1, true, 7, true) === 3 && danAt(3, 1, 1) === 3);
  { const src = read('monster-hero/src/parts/39-beat-quest-battle.jsx'); ok('戦いの画面が、段の決め手(章と Lv の差)を譜面へ渡している', /beatQuestTechSong\(tech, boss, b\.tier, foe, diffId, [^\n]*beatQuestDanStory\(b, BEAT_QUEST_STORE\.get\(\)\.arms\), beatQuestSongTake\(b\)\)/.test(src)); }
  // 変な動き(止まる・速さが変わる・戻る): 物語と修行は、段 D が4以上だけ = HELL 並みより1つ上から(社長 r1223-879・894)。第1章は頭打ちが D3 なので、どの技にも出ない
  //   今週のボスは前のまま全部の技に付く(社長 12/19)
  const rankOf = (t) => Math.max(1, Math.min(5, Math.round(Number(t && t.rank)) || 1));
  ok('第1章の物語・修行の譜面には、どのランクの技にも速さの演出が無い(味方・敵・推奨よりずっと弱くても)', all.every((t) => [false, true].every((foe) => Q.beatQuestTechChart(t, 'sheriruth', 2, foe, { ratio: 0.3, ch: 1, no: 10 }).fx.length === 0)));
  ok('今週のボス(plain でない)の技には、ランク1から今までどおり演出がある(12/19・r1223-879 でも変えない)', all.every((t) => Q.beatQuestTechChart(t, 'sheriruth', 1, false).fx.length > 0));
  { const bad = []; for (const t of all) for (const ratio of [0.5, 1, 1.4]) for (const foe of [false, true]) { const st = { ratio, ch: 2 }, n = Q.beatQuestTechChart(t, 'sheriruth', 2, foe, st).fx.length, D = Q.beatQuestTechDan(t, 2, st, foe); if (D < 4 ? n > 0 : !n && !foe) bad.push(`${t.id} 割合${ratio}${foe ? '敵' : ''} ${n}`); }
    ok('物語・修行: 止まる等の演出は、段 D が4以上の技だけに、必ず付く', !bad.length, bad.slice(0, 4).join(' / ')); }
  const strong = all.filter((t) => t.rank >= 4);
  ok('強い技の締めは「逆へ戻って止まり、奥から一気に来る」: 今週のボスは段3のランク4から・物語と修行は D5.5 から(味方も敵も)', strong.every((t) => [false, true].every((foe) => Q.beatQuestTechChart(t, 'sheriruth', 3, foe, false).fx.some((f) => f.kind === 'rush') && (rankOf(t) < 5 || Q.beatQuestTechChart(t, 'sheriruth', 2, foe, { ratio: 0.3, ch: 99 }).fx.some((f) => f.kind === 'rush')))));
  const cnt = (tier, foe, plain) => all.reduce((s, t) => s + Q.beatQuestTechChart(t, 'sheriruth', tier, foe, plain).fx.length, 0), five = (foe, plain) => [1, 2, 3, 4, 5].map((t) => cnt(t, foe, plain)), wk = [five(false, false), five(true, false)];
  ok('段が上がるほど演出が多い・防ぐ譜面は短いぶん、味方の技より多くはならない(今週のボス)', wk.every((v) => v[0] < v[2]) && wk[1][2] <= wk[0][2], `味方 ${wk[0].join('→')} / 敵 ${wk[1].join('→')}`);
  { const byRankFx = (foe) => R5.map((r) => { const a = all.filter((t) => rankOf(t) === r); return a.reduce((n, t) => n + Q.beatQuestTechChart(t, 'sheriruth', 2, foe, { ratio: 1, ch: 99 }).fx.length, 0) / a.length; }), v = [byRankFx(false), byRankFx(true)];
    ok('物語・修行(頭打ちなし): 演出はランク4から', v.every((x) => x[0] === 0 && x[1] === 0 && x[2] === 0 && x[3] > 0 && x[4] > 0), v.map((x) => x.map((n) => n.toFixed(1)).join('→')).join(' / ')); }
  ok('型ごとに演出が違う(精密=だんだん速く・省エネ=速さが揺れる・削り=行って戻る・重撃=遅く/止まる・会心=止まって一気に来る)', (() => {
    const want = { sure: 'ease', eco: 'speed', drain: 'back', heavy: 'ease', crit: 'rush' };
    // その型でいちばん低いランク(2から)の技で見る
    return Object.entries(want).every(([h, kind]) => { const t = all.filter((x) => x.habit === h && rankOf(x) >= 2).sort((a, z) => rankOf(a) - rankOf(z))[0]; return t && Q.beatQuestTechChart(t, 'sheriruth', 1, false).fx.some((f) => f.kind === kind) && Q.beatQuestTechChart({ ...t, rank: 4 }, 'sheriruth', 2, false, { ratio: 1, ch: 99 }).fx.some((f) => f.kind === kind); });
  })());
  // 公開中のボス曲と同じ物差し(rhythm-scroll-fx-check.js ⑧): 一気に来るのは止まり始めから2.5拍以上・山15倍まで・叩く直前0.3秒は15倍まで・続ける速さ0.5〜1.6倍・判定より前に判定線へ触れない
  const rctx = questContext({ Math, Object, Array, JSON, String, Number, Set, Date, console, RHYTHM_LANE_COUNT: 6, ALL_PLAYER_MONSTERS: {} });
  vm.runInContext(`${read('monster-hero/data/rhythm-mode.js')}\n${read('monster-hero/data/assistant-masmon-techs.js')}\n${src}\nthis.X={C:beatQuestTechChart,W:beatQuestWithFx,S:beatQuestTechSong,rhythmScrollSet,rhythmScrollPos,rhythmScrollEarlyTouches,PROBE:RHYTHM_SCROLL_FX_PROBE_TRAVEL};`, rctx);
  const X = rctx.X;
  const RULE = { travel: 2150, slow: 0.5, fast: 1.8, rushMinBeats: 2.5, rushMaxPeak: 15, hitLookMs: 300, holdMin: 0.5, holdMax: 1.6 };
  const judge = (c, beat, a0, a1) => {
    const DT = 1000 / 120, vs = [], errs = [];
    X.rhythmScrollSet(c.scrollChanges, RULE.travel, c.scrollGroups);
    for (let t = a0; t < a1; t += DT) vs.push((X.rhythmScrollPos(t + DT / 2) - X.rhythmScrollPos(t - DT / 2)) / DT);
    const evs = []; let e = null;
    for (let i = 0; i < vs.length; i++) { const v = vs[i]; if (v < RULE.slow || v > RULE.fast) { if (!e || (i - e.b) * DT > 150) { e = { a: i, b: i, peak: v }; evs.push(e); } e.b = i; e.peak = Math.max(e.peak, v); } }
    for (const x of evs) if (x.peak > RULE.fast) { const beats = ((x.b + 1 - x.a) * DT) / beat; if (beats < RULE.rushMinBeats) errs.push(`来るまでが短い ${beats.toFixed(1)}拍`); if (x.peak > RULE.rushMaxPeak) errs.push(`山 ${x.peak.toFixed(1)}倍`); }
    for (const n of c.notes) { let mx = 0; for (let t = n.timeMs - RULE.hitLookMs; t <= n.timeMs; t += DT) mx = Math.max(mx, (X.rhythmScrollPos(t + DT / 2, n.scrollGroup) - X.rhythmScrollPos(t - DT / 2, n.scrollGroup)) / DT); if (mx > RULE.rushMaxPeak) errs.push(`叩く直前 ${mx.toFixed(0)}倍`); }
    const k = Math.round(beat / DT);
    for (let i = 0; i + k < vs.length;) { let j = i; while (j + 1 < vs.length && Math.abs(vs[j + 1] - vs[i]) < 0.002) j++; if (j - i >= k && vs[i] > 0.05 && (vs[i] < RULE.holdMin - 1e-6 || vs[i] > RULE.holdMax + 1e-6)) errs.push(`${vs[i].toFixed(2)}倍を続ける`); i = j + 1; }
    let early = 0; for (const tr of X.PROBE) early += X.rhythmScrollEarlyTouches(c.scrollChanges, c.notes, tr, c.scrollGroups).length; if (early) errs.push(`判定より前に触れる ${early}`);
    X.rhythmScrollSet(null);
    return errs;
  };
  let judged = 0; const fxBad = [];
  for (let i = 0; i < all.length; i++) for (const song of i % 3 === 0 ? ['sheriruth', 'thunderbolt', 'midnight_studio'] : ['sheriruth', 'thunderbolt']) for (const [tier, plain] of [[1, false], [2, false], [3, false], [4, true], [5, true]]) for (const foe of [false, true]) { // 今週のボスの段1〜3と、物語・修行の段4・5
    const c0 = X.C(all[i], song, tier, foe, plain), c = X.W(c0); if (!c0.fx.length) continue; judged++;
    const errs = judge(c, c0.section.beatMs, c0.section.startMs - 2500, c0.section.endMs);
    if (errs.length) fxBad.push(`${all[i].id} ${song} 段${tier}${foe ? '敵' : ''}: ${errs.slice(0, 2).join(' ')}`);
  }
  ok('技の演出はボス曲と同じ物差しの中(理不尽でない・目で追える)', !fxBad.length && judged > 3000, fxBad.length ? fxBad.slice(0, 3).join(' / ') : `${judged}譜面`);
  const ts = X.S(all.find((t) => rankOf(t) >= 2), { songId: 'sheriruth' }, 3, true, 'EXPERT'); // 今週のボスの技(ランク2から上)で見る
  ok('演奏画面へ渡す譜面に速さの表が付く(変動の口を通る)', !!ts && (Array.isArray(ts.chart.scrollChanges) && ts.chart.scrollChanges.length > 0 && ts.chart.section && ts.chart.notes.length > 0));
  const drainT = all.find((x) => x.habit === 'crit' && x.rank >= 4), sh = Q.beatQuestTechChart(drainT, 'sheriruth', 3, true, false, { k: 0, seed: 1, len: 0.6 });
  ok('削られた短い譜面には、切れ目より後の演出を残さない', sh.fx.every((f) => f.at < sh.section.endMs));
  // 成績の効き目(満点でなくても戦える)
  ok('効き目: 成績 90% 以上は満点と同じ・50% で約半分・15% 以下は 0・上がるほど大きい', Q.beatQuestEffOf(0.9) === 1 && Q.beatQuestEffOf(1) === 1 && Q.beatQuestEffOf(0.15) === 0 && Math.abs(Q.beatQuestEffOf(0.5) - 0.54) < 0.02 && [0.2, 0.4, 0.6, 0.8].every((r) => Q.beatQuestEffOf(r) < Q.beatQuestEffOf(r + 0.05)));
  const party = { members: [{ sp: 'Mocchi', exp: 0 }, { sp: 'Tiger', exp: 0 }, { sp: 'Pixie', exp: 0 }] };
  const boss = Q.BEAT_QUEST_TURN_BOSSES[0];
  const run = (rate) => { let b = Q.beatQuestRunStart({ party, boss, tier: 2, seed: 7 }); for (let g = 0; g < 500; g++) { if (b.over) { b = Q.beatQuestRunSettle(b); if (b.run.ended) break; b = Q.beatQuestRunNext(b, party); continue; } const now = Q.beatQuestTurnNow(b); b = Q.beatQuestTurnApply(b, rate, now.who === 'ally' ? Q.beatQuestPickTechFor(b.members[now.i], rate) : null); } return b; }; // 成績に合わせて技を選ぶ(強い技ほど成績が要る・r1213-001)
  ok('成績 75% でも3戦を勝ち抜ける(満点でなくても戦える)', run(0.75).over === 'win' && run(0.75).run.step === 2);
  ok('成績 30% では勝ち抜けない', run(0.3).over === 'lose');
}

// ③ 装備と落とし物
{
  ok('装備の保存は新しいキー2つだけ', Q.BEAT_QUEST_GEAR_KEY === 'mh_beat_quest_gear_v1' && Q.BEAT_QUEST_LOADOUT_KEY === 'mh_beat_quest_loadout_v1');
  // 12/17 ききのリボン4品(r1217-008・社長の選択 案b「割合と固定」)を足した。引き換えの無い攻めの品として、ききのリボンだけを名指しで外す
  { const KIKI = ['kiki_ribbon_n', 'kiki_ribbon_u', 'kiki_ribbon_r', 'kiki_ribbon_l'];
    ok('装備は18品(11品 + 打楽器の組3品 + ききのリボン4品)・どれも得が書いてあり、引き換えの無い物は「ふつう」かセットの物・ききのリボン・癒しの花(攻撃もできる形に変えた)だけ', Q.BEAT_QUEST_GEAR_BASES.length === 18 && Q.BEAT_QUEST_GEAR_BASES.every((b) => b.gain && (b.cost || b.rarity === 'N' || b.set || KIKI.includes(b.id) || b.id === 'heal_flower'))); }
  {
    // セット(設計書 §A-5 打楽器の組・r1211-038 追記13)
    const S = Q.BEAT_QUEST_SETS, perc = S.find((x) => x.id === 'perc');
    ok('セット: 打楽器の組は違う枠のレア3品・攻撃 +3%', !!perc && perc.bases.length === 3 && new Set(perc.bases.map((id) => Q.BEAT_QUEST_GEAR_BY_ID[id].slot)).size === 3 && perc.bases.every((id) => { const b = Q.BEAT_QUEST_GEAR_BY_ID[id]; return b.rarity === 'U' && b.set === 'perc' && b.fx.atk === 0.03; }));
    const gear = { items: [{ uid: 's1', base: 'drum_stick' }, { uid: 's2', base: 'stone_pendant' }, { uid: 's3', base: 'metronome' }, { uid: 's4', base: 'plain_sword' }] };
    const lo = (slots) => ({ k: slots });
    ok('セット: 1つでは効かない・2つでタップの成績 +5%・3つで連続の印も', !Q.beatQuestGearFx(lo({ weapon: 's1' }), gear, 'k').tapUp && Q.beatQuestGearFx(lo({ weapon: 's1', charm: 's2' }), gear, 'k').tapUp === 0.05 && !Q.beatQuestGearFx(lo({ weapon: 's1', charm: 's2' }), gear, 'k').chain && Q.beatQuestGearFx(lo({ weapon: 's1', charm: 's2', inst: 's3' }), gear, 'k').chain === 1 && Q.beatQuestGearFx(lo({ weapon: 's1', charm: 's2', inst: 's3' }), gear, 'k').tapUp === 0.05);
    ok('セット: 付けている組と数を返す(違う土台だけ数える)', JSON.stringify(Q.beatQuestSetsOn(lo({ weapon: 's1', inst: 's3' }), gear, 'k')) === JSON.stringify([{ id: 'perc', name: '打楽器の組', n: 2, max: 3 }]) && Q.beatQuestSetsOn(lo({ weapon: 's4' }), gear, 'k').length === 0);
    const tn = [{ lane: 1, type: 'TAP', j: 'EXCELLENT' }, { lane: 2, type: 'HOLD', j: 'EXCELLENT' }];
    ok('セット: タップの成績 +5%(長押しは変えない)', Math.abs(Q.beatQuestGearPerf({ rate: 0.95, crit: false }, { tapUp: 0.05 }, tn).rate - (0.95 * 1.05 + 0.95) / 2) < 1e-9);
  }
  const gear = Q.beatQuestNormalizeGear({ items: [{ uid: 'a1', base: 'twin_bell' }, { uid: 'a1', base: 'plain_sword' }, { uid: 'bad uid', base: 'plain_sword' }, { uid: 'a2', base: 'nope' }, { uid: 'a3', base: 'heavy_shield', rarity: 'L' }, 5] });
  ok('持ち物: かぶりと壊れた値と知らない元は落とし、レア度は元から決める', JSON.stringify(gear.items) === JSON.stringify([{ uid: 'a1', base: 'twin_bell', rarity: 'U' }, { uid: 'a3', base: 'heavy_shield', rarity: 'R' }]));
  ok('持ち物: 古い値が無くても空で読める', JSON.stringify(Q.beatQuestNormalizeGear(null)) === '{"items":[]}' && JSON.stringify(Q.beatQuestNormalizeLoadout(null, gear)) === '{}');
  const lo = Q.beatQuestNormalizeLoadout({ Mocchi: { weapon: 'a1', charm: 'a1', deco: 'zz' }, Tiger: { weapon: 'a1', charm: 'a3' } }, gear);
  ok('付け方: 持っていない物は外し、同じ物を2体に付けない。枠の違う物はその物の枠へ寄せる(楽器の枠を足す前の値)', JSON.stringify(lo) === JSON.stringify({ Mocchi: { inst: 'a1' }, Tiger: { charm: 'a3' } }));
  // 装備の形(r1211-038): 4枠・レア度4段階・鍵・おすすめ・画面の覚え
  ok('枠は4つ(武器・お守り・飾り・楽器)。どの装備も4つのどれかの枠', Q.BEAT_QUEST_GEAR_SLOTS.map((x) => x.id).join() === 'weapon,charm,deco,inst' && Q.BEAT_QUEST_GEAR_BASES.every((b) => Q.BEAT_QUEST_GEAR_SLOTS.some((x) => x.id === b.slot)));
  ok('レア度は id をそのままに、名前が ふつう/レア/エピック/伝説', Q.BEAT_QUEST_RARITIES.map((r) => `${r.id}${r.name}`).join() === 'Nふつう,Uレア,Rエピック,L伝説');
  const gl = Q.beatQuestNormalizeGear({ items: [{ uid: 'k1', base: 'mu_horn', lock: true }, { uid: 'k2', base: 'plain_sword', lock: 'yes' }, { uid: 'k3', base: 'plain_sword' }] });
  ok('鍵: true のときだけ持つ(無い物・壊れた値は鍵なし)', gl.items[0].lock === true && !('lock' in gl.items[1]) && !('lock' in gl.items[2]));
  const ga = Q.beatQuestNormalizeGear({ items: [{ uid: 'w1', base: 'plain_sword' }, { uid: 'w2', base: 'combo_gauntlet' }, { uid: 'c1', base: 'plain_charm' }, { uid: 'c2', base: 'heavy_shield' }, { uid: 'i1', base: 'twin_bell' }] });
  const au = Q.beatQuestAutoEquip({ Tiger: { weapon: 'w2' }, Mocchi: { charm: 'c1' } }, ga, 'Mocchi');
  ok('おすすめで付ける: ほかの子の物は取らず、空きと弱い枠にいちばん強い物を入れる', JSON.stringify(au) === JSON.stringify({ Tiger: { weapon: 'w2' }, Mocchi: { charm: 'c2', weapon: 'w1', inst: 'i1' } }) || JSON.stringify(au.Mocchi) === JSON.stringify({ weapon: 'w1', charm: 'c2', inst: 'i1' }) && au.Tiger.weapon === 'w2');
  ok('画面の覚え: 新しいキー・壊れた値は既定値', Q.BEAT_QUEST_UI_KEY === 'mh_beat_quest_open_ui_v2' && JSON.stringify(Q.beatQuestNormalizeUi({ sort: 'x', seen: ['a', 5, 'bad uid', 'a'] })) === '{"sort":"new","seen":["a"]}' && JSON.stringify(Q.beatQuestNormalizeUi(null)) === '{"sort":"new","seen":[]}');
  ok('図鑑: 新しいキー・壊れた値は落とし、知らない id は残す(後の章の土台を消さない)', Q.BEAT_QUEST_CODEX_KEY === 'mh_beat_quest_gear_book_v1' && JSON.stringify(Q.beatQuestNormalizeCodex({ got: { plain_sword: 2.9, later_base: 1, 'bad id': 3, mu_horn: 'x', heal_flower: 0 } })) === '{"got":{"plain_sword":2,"later_base":1}}' && JSON.stringify(Q.beatQuestNormalizeCodex(null)) === '{"got":{}}' && JSON.stringify(Q.beatQuestNormalizeCodex({ got: [1] })) === '{"got":{}}');
  ok('図鑑: いま持っている物も載る(図鑑のキーを足す前に拾った物)', [...Q.beatQuestCodexGot({ got: { plain_sword: 1 } }, { items: [{ uid: 'a', base: 'mu_horn' }] })].sort().join() === 'mu_horn,plain_sword');
  // 強化と分解(r1211-038・数字は BEAT_QUEST_FORGE の表だけ)
  const F = Q.BEAT_QUEST_FORGE;
  ok('鍛冶場の表: +10 まで・費用と成功率が10段ぶん・+5 までは必ず成功・+6 からは下がっていく', F.plusMax === 10 && F.cost.length === 10 && F.rate.length === 10 && F.rate.slice(0, 5).every((x) => x === 1) && F.rate.slice(5).every((x, i, a) => x < 1 && x > 0 && (i === 0 || x < a[i - 1])) && F.cost.every((x, i, a) => x > 0 && (i === 0 || x > a[i - 1])));
  ok('素材: 新しいキー・壊れた値は 0', Q.BEAT_QUEST_MATS_KEY === 'mh_beat_quest_mats_v1' && Q.beatQuestNormalizeMats(null).shard === 0 && Q.beatQuestNormalizeMats({ shard: -3 }).shard === 0 && Q.beatQuestNormalizeMats({ shard: '9' }).shard === 0 && Q.beatQuestNormalizeMats({ shard: 12.7 }).shard === 12);
  const gp = Q.beatQuestNormalizeGear({ items: [{ uid: 'p1', base: 'plain_sword', plus: 3 }, { uid: 'p2', base: 'plain_sword', plus: 99 }, { uid: 'p3', base: 'plain_sword', plus: 'x' }, { uid: 'p4', base: 'heavy_shield', plus: 10 }, { uid: 'p5', base: 'mu_horn', lock: true }] });
  ok('強化の段: 0〜10 に整え、無い物・壊れた値は +0(項目を持たない)', gp.items[0].plus === 3 && gp.items[1].plus === 10 && !('plus' in gp.items[2]));
  ok('強化で伸びるのは得の数字だけ(引き換えの数字は伸びない)', Math.abs(Q.beatQuestItemFx(gp.items[0]).atk - 0.035) < 1e-3 && Q.beatQuestItemFx(gp.items[3]).atk === -0.04 && Math.abs(Q.beatQuestItemFx(gp.items[3]).guardUp - 0.128) < 1e-9);
  ok('装備の効き目は強化こみで足す', Math.abs(Q.beatQuestGearFx({ Mocchi: { weapon: 'p1' } }, gp, 'Mocchi').atk - 0.035) < 1e-9);
  const e1 = Q.beatQuestEnhance(gp, { shard: 100 }, 'p1', () => 0.99);
  ok('鍛える: +5 までは必ず成功し、かけらを払う', e1 && e1.result === 'ok' && e1.gear.items[0].plus === 4 && e1.mats.shard === 100 - F.cost[3]);
  const g6 = Q.beatQuestNormalizeGear({ items: [{ uid: 'q1', base: 'plain_sword', plus: 5 }] });
  const e2 = Q.beatQuestEnhance(g6, { shard: 100 }, 'q1', () => 0.95), e3 = Q.beatQuestEnhance(g6, { shard: 100 }, 'q1', () => 0.1);
  ok('鍛える: +6 からは賭け。失敗はかけらだけ失う(段は下がらない・装備は消えない)', e2.result === 'fail' && e2.gear.items[0].plus === 5 && e2.gear.items.length === 1 && e2.mats.shard === 100 - F.cost[5] && e3.result === 'ok' && e3.gear.items[0].plus === 6);
  ok('鍛える: 上限・かけら不足・伸びる数字の無い物はできない', Q.beatQuestEnhance(gp, { shard: 999 }, 'p2', () => 0) === null && Q.beatQuestEnhance(gp, { shard: 1 }, 'p1', () => 0) === null && Q.beatQuestEnhance(gp, { shard: 999 }, 'p5', () => 0) === null && !Q.beatQuestCanEnhance(gp.items[4]));
  const sv = Q.beatQuestSalvage(gp, { Mocchi: { weapon: 'p1' } }, { shard: 5 }, ['p1', 'p2', 'p4', 'p5', 'zz']);
  ok('分解: 付けている物・鍵のある物は残り、レア度ぶんのかけらが入る', sv && sv.count === 2 && sv.gained === F.salvage.N + F.salvage.R && sv.mats.shard === 5 + sv.gained && sv.gear.items.map((x) => x.uid).join() === 'p1,p3,p5' && Q.beatQuestSalvage(gp, {}, { shard: 0 }, ['p5']) === null);
  // 進化・限界突破・合成
  {
    // 覚醒の素材の受け取り(2026-12-12 社長の選択: 魂 週3・石 週1・石は無限回廊)
    const W = Q.BEAT_QUEST_AWAKE_WEEKLY, wk = '2026-12-14', m0 = { shard: 5, stone: 1, soul: 0, keeper: 0 };
    ok('覚醒の素材: 新しいキー・週3と週1・石は演奏した階20', Q.BEAT_QUEST_WEEKLY_KEY === 'mh_beat_quest_open_weekly_v2' && W.soul === 3 && W.keeper === 1 && W.keeperDepth === 20);
    ok('覚醒の素材: 印が切れている間(体験版・公開前)は渡さない', Q.beatQuestAwakeMatsOn() === false);
    let mats = m0, weekly = null, got = 0;
    for (let i = 0; i < 5; i += 1) { const g = Q.beatQuestAwakeGrant(mats, weekly, wk, 'soul'); if (g && g.got) { mats = g.mats; weekly = g.weekly; got += 1; } }
    ok('覚醒の魂: 週3つまで(4回目からは何も変えない)', got === 3 && mats.soul === 3 && mats.shard === 5 && weekly.soul === 3 && weekly.keeper === 0);
    const k1 = Q.beatQuestAwakeGrant(mats, weekly, wk, 'keeper'), k2 = k1 && Q.beatQuestAwakeGrant(k1.mats, k1.weekly, wk, 'keeper');
    ok('番人の石: 週1つまで', !!k1 && k1.got && k1.mats.keeper === 1 && k1.mats.soul === 3 && k2 === null);
    const next = Q.beatQuestAwakeGrant(k1.mats, k1.weekly, '2026-12-21', 'soul');
    ok('覚醒の素材: 週が替わったら 0 から(持ち物はそのまま)', !!next && next.got && next.weekly.soul === 1 && next.weekly.keeper === 0 && next.mats.keeper === 1 && next.mats.soul === 4);
    const bad = [{ week: 3, soul: 0, keeper: 0 }, 'x', [1], { week: wk, soul: 'a', keeper: 0 }, { week: wk, soul: -1, keeper: 0 }, { unreadable: true }];
    ok('覚醒の素材: 壊れた・読めない値は受け取り済み側(渡さず、今週を受け取り済みで書き直す)', bad.every((b) => { const g = Q.beatQuestAwakeGrant(m0, b, wk, 'soul'); return g && g.got === false && !g.mats && g.weekly.week === wk && g.weekly.soul === W.soul && g.weekly.keeper === W.keeper; }));
    const fixed = Q.beatQuestAwakeGrant(m0, { v: 1, week: wk, soul: 3, keeper: 1 }, '2026-12-21', 'keeper');
    ok('覚醒の素材: 書き直した値は次の週に 0 から', !!fixed && fixed.got && fixed.weekly.keeper === 1 && fixed.weekly.soul === 0);
    ok('覚醒の素材: 値が無い時は今週 0', JSON.stringify(Q.beatQuestNormalizeWeekly(null, wk)) === JSON.stringify({ v: 1, week: wk, soul: 0, keeper: 0 }) && Q.beatQuestNormalizeWeekly({ week: wk, soul: 9, keeper: 9 }, wk).soul === 3);
    const L = (o) => ({ course: 'endless', v2: true, played: 20, cleared: 22, ...o });
    ok('番人の石: 無限回廊で演奏した階20から・アシスト/見る印/週またぎ/ダンジョンは数えない', Q.beatQuestEndlessKeeperOk(L({})) && !Q.beatQuestEndlessKeeperOk(L({ played: 19 })) && !Q.beatQuestEndlessKeeperOk(L({ assisted: true })) && !Q.beatQuestEndlessKeeperOk(L({ preview: true })) && !Q.beatQuestEndlessKeeperOk(L({ crossed: true })) && !Q.beatQuestEndlessKeeperOk(L({ course: 'middle' })) && Q.beatQuestEndlessKeeperOk({ course: 'endless', cleared: 20 }) && !Q.beatQuestEndlessKeeperOk(null));
  }
  ok('素材: 進化の石は足した項目(古い値に無ければ 0・かけらはそのまま)', JSON.stringify(Q.beatQuestNormalizeMats({ shard: 7 })) === '{"shard":7,"stone":0,"soul":0,"keeper":0}' && JSON.stringify(Q.beatQuestNormalizeMats({ shard: 7, stone: 2, soul: 'x', keeper: 4.8 })) === '{"shard":7,"stone":2,"soul":0,"keeper":4}' && Q.beatQuestNormalizeMats({ shard: 1, stone: 3.9 }).stone === 3);
  const gv = Q.beatQuestNormalizeGear({ items: [{ uid: 'v1', base: 'plain_sword', plus: 10 }, { uid: 'v2', base: 'plain_sword', plus: 9 }, { uid: 'v3', base: 'plain_sword', star: 3, plus: 10 }, { uid: 'v4', base: 'plain_sword', star: 9, lb: 'x' }, { uid: 'v5', base: 'mu_horn', lock: true }, { uid: 'v6', base: 'plain_sword', lb: true }] });
  ok('★と限界突破: ★は 1〜3 に整え ★1 は項目を持たない。限界突破は true のときだけ持つ', !('star' in gv.items[0]) && gv.items[2].star === 3 && gv.items[3].star === 3 && !('lb' in gv.items[3]) && gv.items[5].lb === true);
  const ev = Q.beatQuestEvolve(gv, { shard: 100, stone: 5 }, 'v1');
  ok('進化: +10 の物だけ。★が上がり、強化は +0 に戻り、石とかけらを払う', ev && ev.gear.items[0].star === 2 && !('plus' in ev.gear.items[0]) && ev.mats.stone === 5 - F.evolve[0].stone && ev.mats.shard === 100 - F.evolve[0].shard && ev.gear.items.length === gv.items.length);
  ok('進化: +10 でない・★が上限・素材が足りない時はできない', Q.beatQuestEvolve(gv, { shard: 999, stone: 99 }, 'v2') === null && Q.beatQuestEvolve(gv, { shard: 999, stone: 99 }, 'v3') === null && Q.beatQuestEvolve(gv, { shard: 999, stone: 1 }, 'v1') === null && Q.beatQuestEvolve(gv, { shard: 1, stone: 99 }, 'v1') === null);
  ok('進化で数字の力が伸びる(★2 の +0 は ★1 の +0 より強い)・名前に 真/極 が付く', Q.beatQuestItemFx({ base: 'plain_sword', star: 2 }).atk > Q.beatQuestItemFx({ base: 'plain_sword' }).atk && Q.beatQuestItemName({ base: 'plain_sword', star: 2 }) === '真・見習い兵の腕章' && Q.beatQuestItemName({ base: 'plain_sword', star: 3 }) === '極・見習い兵の腕章' && Q.beatQuestItemName({ base: 'plain_sword' }) === '見習い兵の腕章');
  const lbk = Q.beatQuestLimitBreak(gv, { Mocchi: { weapon: 'v2' } }, 'v1');
  ok('限界突破: 同じ土台を1つ重ねる。付けている物・鍵のある物・育てた物は後回しで、いちばん育てていない物が消える', lbk && lbk.used === 'v4' && lbk.gear.items.find((x) => x.uid === 'v1').lb === true && lbk.gear.items.length === gv.items.length - 1);
  ok('限界突破: 1回まで・同じ土台がもう無い時はできない', Q.beatQuestLimitBreak(gv, {}, 'v6') === null && Q.beatQuestLimitBreak(gv, {}, 'v5') === null);
  const gf = Q.beatQuestNormalizeGear({ items: [{ uid: 'f1', base: 'plain_sword' }, { uid: 'f2', base: 'plain_charm' }, { uid: 'f3', base: 'plain_sword' }, { uid: 'f4', base: 'twin_bell' }, { uid: 'f5', base: 'plain_sword', lock: true }, { uid: 'f6', base: 'mu_horn' }, { uid: 'f7', base: 'cursed_mask' }, { uid: 'f8', base: 'mu_horn' }] });
  const fu = Q.beatQuestFuse(gf, {}, ['f1', 'f2', 'f3'], 'weapon', 'new1', () => 0);
  ok('合成: 同じレア度3つ → 1つ上のレア度・選んだ部位の物が1つ(3つは消える)', fu && fu.gear.items.length === gf.items.length - 2 && Q.BEAT_QUEST_GEAR_BY_ID[fu.base].rarity === 'U' && Q.BEAT_QUEST_GEAR_BY_ID[fu.base].slot === 'weapon' && fu.gear.items.some((x) => x.uid === 'new1'));
  ok('合成: レア度が混ざる・鍵のある物・付けている物・数が違う・同じ物を2回・伝説どうしはできない', Q.beatQuestFuse(gf, {}, ['f1', 'f2', 'f4'], 'weapon', 'n2') === null && Q.beatQuestFuse(gf, {}, ['f1', 'f2', 'f5'], 'weapon', 'n2') === null && Q.beatQuestFuse(gf, { Mocchi: { weapon: 'f1' } }, ['f1', 'f2', 'f3'], 'weapon', 'n2') === null && Q.beatQuestFuse(gf, {}, ['f1', 'f2'], 'weapon', 'n2') === null && Q.beatQuestFuse(gf, {}, ['f1', 'f1', 'f2'], 'weapon', 'n2') === null && Q.beatQuestFuse(gf, {}, ['f6', 'f7', 'f8'], 'deco', 'n2') === null);
  ok('合成: 1つ上の土台が無い部位は選べない(伝説は合成で出ない)', Q.beatQuestFuseSlots('N').length > 0 && Q.beatQuestFuseSlots('N').every((sl) => Q.BEAT_QUEST_GEAR_BASES.some((b) => b.rarity === 'U' && b.slot === sl)) && Q.beatQuestFuseSlots('R').length === 0 && Q.beatQuestFuseSlots('L').length === 0 && Q.beatQuestFuse(gf, {}, ['f1', 'f2', 'f3'], 'deco', 'n2') === null);
  // 刻印(形と効き目。種類と数字は BEAT_QUEST_INSCS の表だけ)
  const gi = Q.beatQuestNormalizeGear({ items: [{ uid: 'i1', base: 'plain_sword' }, { uid: 'i2', base: 'plain_sword', insc: [{ id: 'atk', v: 12.9 }, { id: 'atk', v: 5 }, { id: 'nope', v: 9 }, { id: 'hp', v: 999 }, { id: 'hold', v: 'x' }, { id: 'flick', v: 20 }, { id: 'outer', v: 10 }] }, { uid: 'i3', base: 'plain_sword', lb: true, insc: [{ id: 'atk', v: 5 }, { id: 'hp', v: 5 }, { id: 'guard', v: 5 }, { id: 'hold', v: 5 }, { id: 'flick', v: 5 }] }, { uid: 'i4', base: 'plain_sword', insc: 'bad' }] });
  ok('刻印: 古い装備(項目なし)・壊れた値は刻印なしで読む', !('insc' in gi.items[0]) && !('insc' in gi.items[3]));
  ok('刻印: 知らない種類・同じ種類の2つ目・壊れた数字は落とし、数字は上限まで・枠は3つ(限界突破で4つ)', JSON.stringify(gi.items[1].insc) === '[{"id":"atk","v":12},{"id":"hp","v":30},{"id":"flick","v":20}]' && gi.items[2].insc.length === 4);
  ok('刻印の表: 種類がかぶらない・上限は 1 以上・落とし物に付くのは式のある物だけ', new Set(Q.BEAT_QUEST_INSCS.map((x) => x.id)).size === Q.BEAT_QUEST_INSCS.length && Q.BEAT_QUEST_INSCS.every((x) => x.max >= 1 && x.name && (!x.live || x.fx)) && Q.BEAT_QUEST_INSCS.filter((x) => x.live).length >= Q.BEAT_QUEST_INSC_SLOTS);
  { const rr = Q.beatQuestRng(5); let okAll = true; const cnt = { N: [9, 0], U: [9, 0], R: [9, 0], L: [9, 0] };
    for (let k = 0; k < 400; k++) for (const r of ['N', 'U', 'R', 'L']) { const x = Q.beatQuestRollInsc(r, rr), rule = Q.BEAT_QUEST_INSC_RULE[r]; cnt[r][0] = Math.min(cnt[r][0], x.length); cnt[r][1] = Math.max(cnt[r][1], x.length);
      if (new Set(x.map((y) => y.id)).size !== x.length || JSON.stringify(Q.beatQuestNormalizeInsc(x)) !== JSON.stringify(x) || !x.every((y) => { const d = Q.BEAT_QUEST_INSCS.find((z) => z.id === y.id); return d.live && y.v >= Math.floor(d.max * rule.lo) && y.v <= Math.ceil(d.max * rule.hi); })) okAll = false; }
    ok('刻印の付き方: レア度で数(ふつう 0〜1・レア 1〜2・エピック 2〜3・伝説 3)と強さの幅が決まり、種類はかぶらない', okAll && JSON.stringify(cnt) === '{"N":[0,1],"U":[1,2],"R":[2,3],"L":[3,3]}'); }
  ok('刻印は土台の数字に足し、強化で伸びる', Math.abs(Q.beatQuestItemFx({ base: 'plain_sword', insc: [{ id: 'atk', v: 10 }, { id: 'hold', v: 20 }] }).atk - 0.047) < 1e-9 && Math.abs(Q.beatQuestItemFx({ base: 'plain_sword', plus: 5, insc: [{ id: 'atk', v: 10 }] }).atk - 0.062) < 1e-9 && Q.beatQuestItemFx({ base: 'plain_sword', insc: [{ id: 'hold', v: 20 }] }).holdUp === 0.033);
  ok('刻印のある物は、数字の力の無い土台でも鍛えられる', Q.beatQuestCanEnhance({ base: 'mu_horn', insc: [{ id: 'atk', v: 5 }] }) && !Q.beatQuestCanEnhance({ base: 'mu_horn' }));
  { const one = (t, lane) => [{ lane, type: t, j: 'EXCELLENT' }], p0 = { rate: 1, crit: false }, r = (fx, t, lane) => Q.beatQuestGearPerf(p0, fx, one(t, lane)).rate, flat = (t, lane) => r({ holdUp: 1e-9 }, t, lane);
    ok('刻印(長押し・フリック・外側レーン)は、その種類のノーツの成績にだけ足す', Math.abs(r({ holdUp: 0.2 }, 'HOLD', 2) / flat('HOLD', 2) - 1.2) < 1e-6 && Math.abs(r({ holdUp: 0.2 }, 'TAP', 2) - flat('TAP', 2)) < 1e-6 && Math.abs(r({ flickUp: 0.3 }, 'FLICK', 2) / flat('FLICK', 2) - 1.3) < 1e-6 && Math.abs(r({ outerUp: 0.25 }, 'TAP', 0) / flat('TAP', 0) - 1.25) < 1e-6 && Math.abs(r({ outerUp: 0.25 }, 'TAP', 3) - flat('TAP', 3)) < 1e-6); }
  // 継承・作り直し
  const gh = Q.beatQuestNormalizeGear({ items: [{ uid: 'h1', base: 'heavy_shield', insc: [{ id: 'atk', v: 10 }] }, { uid: 'h2', base: 'plain_sword', insc: [{ id: 'hp', v: 15 }, { id: 'atk', v: 7 }] }, { uid: 'h3', base: 'mu_horn', lock: true, insc: [{ id: 'hold', v: 30 }] }, { uid: 'h4', base: 'plain_charm', insc: [{ id: 'flick', v: 9 }] }, { uid: 'h5', base: 'plain_sword', insc: [{ id: 'atk', v: 5 }, { id: 'hp', v: 5 }, { id: 'guard', v: 5 }] }, { uid: 'h6', base: 'plain_sword' }] });
  ok('継承・作り直しのかけらは、分解のかけらの3倍(ふつう 6・レア 12・エピック 24・伝説 45)', ['N', 'U', 'R', 'L'].map((r) => Q.beatQuestRerollCost({ rarity: r })).join() === '6,12,24,45');
  ok('継承で渡せるのは、刻印を持つ・付けていない・鍵なしの物(受ける装備は除く)', Q.beatQuestInheritDonors(gh, { Mocchi: { charm: 'h4' } }, 'h1').map((x) => x.uid).join() === 'h2,h5');
  const ih = Q.beatQuestInherit(gh, {}, { shard: 50, stone: 0 }, 'h2', 'hp', 'h1');
  ok('継承: 刻印1つが強さそのままで移り、渡す装備は消え、渡す装備のレア度ぶんのかけらを払う', ih && JSON.stringify(ih.gear.items.find((x) => x.uid === 'h1').insc) === '[{"id":"atk","v":10},{"id":"hp","v":15}]' && !ih.gear.items.some((x) => x.uid === 'h2') && ih.gear.items.length === gh.items.length - 1 && ih.mats.shard === 50 - 6);
  ok('継承: 同じ種類をもう持っている・空き枠が無い・鍵のある物から・かけら不足はできない(何も消えない)', Q.beatQuestInherit(gh, {}, { shard: 50 }, 'h2', 'atk', 'h1') === null && Q.beatQuestInherit(gh, {}, { shard: 50 }, 'h4', 'flick', 'h5') === null && Q.beatQuestInherit(gh, {}, { shard: 99 }, 'h3', 'hold', 'h1') === null && Q.beatQuestInherit(gh, {}, { shard: 5 }, 'h2', 'hp', 'h1') === null && Q.beatQuestInherit(gh, {}, { shard: 50 }, 'h1', 'atk', 'h1') === null);
  { // 限界突破で増えた4つ目の枠は、継承で埋められる(落とし物の刻印は3つまで・アストラの数字の点検「限界突破で刻印が増えない」への答え)
    const three = [{ id: 'atk', v: 5 }, { id: 'hp', v: 5 }, { id: 'guard', v: 5 }];
    const gl = Q.beatQuestNormalizeGear({ items: [{ uid: 'l1', base: 'plain_sword', lb: true, insc: three }, { uid: 'l2', base: 'plain_charm', insc: [{ id: 'hold', v: 9 }] }, { uid: 'l3', base: 'plain_sword', insc: three }] });
    const to4 = Q.beatQuestInherit(gl, {}, { shard: 50 }, 'l2', 'hold', 'l1');
    ok('限界突破: 増えた4つ目の枠は継承で埋まる(突破していない物は3つまで)', Q.beatQuestInscSlots(gl.items[0]) === 4 && to4 && to4.gear.items.find((x) => x.uid === 'l1').insc.length === 4 && Q.beatQuestInherit(gl, {}, { shard: 50 }, 'l2', 'hold', 'l3') === null && Q.beatQuestItemFx(to4.gear.items.find((x) => x.uid === 'l1')).holdUp === 0.015);
  }
  const rl = Q.beatQuestReroll(gh, { shard: 50, stone: 0 }, 'h2', 'hp', () => 0.5);
  ok('作り直し: 選んだ刻印だけが、持っていない種類へ替わる(ほかは残る・数は変わらない・装備は消えない)', rl && rl.gear.items.length === gh.items.length && rl.gear.items.find((x) => x.uid === 'h2').insc.length === 2 && rl.gear.items.find((x) => x.uid === 'h2').insc[1].id === 'atk' && !['hp', 'atk'].includes(rl.made.id) && rl.gear.items.find((x) => x.uid === 'h2').insc[0].id === rl.made.id && rl.mats.shard === 44 && JSON.stringify(Q.beatQuestNormalizeInsc([rl.made])) === JSON.stringify([rl.made]));
  ok('作り直し: 刻印の無い物・持っていない刻印・かけら不足はできない', Q.beatQuestReroll(gh, { shard: 99 }, 'h6', 'atk') === null && Q.beatQuestReroll(gh, { shard: 99 }, 'h2', 'hold') === null && Q.beatQuestReroll(gh, { shard: 1 }, 'h2', 'hp') === null);
  {
    const dg = read('monster-hero/src/parts/80-screen-rhythm-dungeon.jsx'), qs = read('monster-hero/src/parts/80-screen-rhythm-quest.jsx');
    const fn = qs.slice(qs.indexOf('const beatQuestEndlessKeeper = '), qs.indexOf('const BeatQuestKeeperNote'));
    ok('番人の石: 無限回廊からは印が切れている間は何も読まず何も書かない(最初の行で返す)', /^const beatQuestEndlessKeeper = \(last\) => \{\n  if \(!beatQuestAwakeMatsOn\(\) \|\| !beatQuestEndlessKeeperOk\(last\)\) return Promise\.resolve\(false\);/.test(fn) && dg.includes("typeof beatQuestEndlessKeeper === 'function') void beatQuestEndlessKeeper(patch.last)") && /beatQuestAwakeMatsOn\(\) \? <BeatQuestKeeperNote last=\{last\} \/> : null/.test(dg));
    const gu = read('monster-hero/src/parts/39-beat-quest-gear-ui.jsx');
    ok('覚醒の画面: 素材の札に今週あと何個(週の数の正規化を通す)・石の出どころは無限回廊', /beatQuestNormalizeWeekly\(st\.weekly, beatQuestWeekKey\(\)\)/.test(gu) && gu.includes('data-beat-quest-awake-week={k}') && gu.includes("'soul', 'ボス')") && gu.includes("'keeper', '回廊')") && !gu.includes('石は深層の番人'));
    ok('覚醒の素材: 保存の確定の一覧に週の数のキーが入っている', /weekly: BEAT_QUEST_WEEKLY_KEY[,}]/.test(qs) && /beatQuestAwakeGrant\(s\.mats, s\.weekly, cond\.week, 'soul'\)/.test(qs) && /won && beatQuestAwakeMatsOn\(\)/.test(qs));
  }
  const looks = read('monster-hero/src/parts/39-beat-quest-gear-ui.jsx');
  const lookIds = [...(looks.match(/BEAT_QUEST_GEAR_LOOKS = Object\.freeze\(\{([\s\S]*?)\n\}\);/) || ['', ''])[1].matchAll(/(\w+): \['(\w+)', '(\w+)', '(\w+)'\]/g)];
  const forms = new Set([...looks.matchAll(/^  (\w+): \{ (?:rot: 1, )?s: \[/gm)].map((x) => x[1])), mats = new Set([...(looks.match(/BQG_MATS = Object\.freeze\(\{([\s\S]*?)\n\}\);/) || ['', ''])[1].matchAll(/(\w+): \{ a:/g)].map((x) => x[1]));
  ok('装備の絵: どの装備にも見た目(形・素材・差し色)が決めてあり、形と素材は表にある', Q.BEAT_QUEST_GEAR_BASES.every((b) => lookIds.some((x) => x[1] === b.id)) && lookIds.length >= 40 && lookIds.every((x) => forms.has(x[2]) && mats.has(x[3])));
  ok('装備の絵: 見た目がかぶらない(形・素材・差し色の組が全部違う)', new Set(lookIds.map((x) => x.slice(2).join())).size === lookIds.length);
  const party = { members: [{ sp: 'Mocchi', exp: 0 }, { sp: 'Tiger', exp: 0 }, { sp: 'Pixie', exp: 0 }] };
  const boss = Q.BEAT_QUEST_TURN_BOSSES[0];
  const g2 = Q.beatQuestNormalizeGear({ items: [{ uid: 's1', base: 'plain_sword' }, { uid: 'c1', base: 'plain_charm' }] });
  const st = Q.beatQuestTurnStart({ party, boss, tier: 2, equip: { gear: g2, loadout: { Mocchi: { weapon: 's1', charm: 'c1' } } } });
  const st0 = Q.beatQuestTurnStart({ party, boss, tier: 2 });
  ok('装備の攻撃・体力は戦いの始めに足す(装備の無い子は変わらない)', st.members[0].atk > st0.members[0].atk && st.members[0].hpMax > st0.members[0].hpMax && st.members[1].atk === st0.members[1].atk);
  const notes = [{ lane: 0, type: 'TAP', j: 'MARVELOUS' }, { lane: 2, type: 'TAP', j: 'MARVELOUS' }, { lane: 5, type: 'HOLD', j: 'MARVELOUS' }, { lane: 3, type: 'FLICK', j: 'MISS' }];
  const base = { rate: 0.75, crit: false };
  ok('二刀の鈴: 外側 +15%・中央 −15%', Math.abs(Q.beatQuestGearPerf(base, { outer: 1 }, notes).rate - (1.15 + 0.85 + 1.15) / 4) < 1e-9);
  ok('長押しの杖: 長押し +16%・タップ −8%', Math.abs(Q.beatQuestGearPerf(base, { hold: 1 }, notes).rate - (0.92 + 0.92 + 1.16) / 4) < 1e-9 && Math.abs(Q.beatQuestGearPerf(base, { hold: 1 }, [notes[2]]).rate - 1.16) < 1e-9 && Math.abs(Q.beatQuestGearPerf(base, { hold: 1 }, [notes[0]]).rate - 0.92) < 1e-9);
  ok('装備の無い子・結果にノーツが無いときは成績を変えない', Q.beatQuestGearPerf(base, {}, notes) === base && Q.beatQuestGearPerf(base, { outer: 1 }, null) === base);
  let b = Q.beatQuestTurnStart({ party, boss, tier: 2 });
  while (Q.beatQuestTurnNow(b).who !== 'ally') b = Q.beatQuestTurnApply(b, 1, null);
  const i = Q.beatQuestTurnNow(b).i;
  // 装備の数字だけを見るため、追加の効果がこの1回のダメージを変えないわざ(攻撃ダウン・麻痺・鈍足)を使う(r1214-048 その3 で連撃・防御無視などが足し算に入った)
  const tid = (Q.beatQuestTechsOf(b.members[i].sp).find((t) => !Q.beatQuestSupportOf(t) && Q.beatQuestTechEffects(t, { sp: b.members[i].sp }).every((e) => ['atkDown', 'para', 'slow'].includes(e.id))) || {}).id || b.members[i].techs[0];
  b.members[i].techs = [tid, ...b.members[i].techs.filter((x) => x !== tid)];
  const withFx = (fx) => { const x = JSON.parse(JSON.stringify(b)); x.members[i].fx = fx; return x; };
  const d0 = Q.beatQuestTurnApply(b, 1, tid).dealt - b.dealt;
  ok('賭けの指輪: 95%以上で +15%・未満は−12%', Q.beatQuestTurnApply(withFx({ gamble: 1 }), 1, tid).dealt - b.dealt === Math.round(d0 * 1.15) || Math.abs(Q.beatQuestTurnApply(withFx({ gamble: 1 }), 1, tid).dealt - b.dealt - d0 * 1.15) <= 1);
  {
    // 刻印 GREAT 救い(greatUp)と、賭けの指輪は装備で数え直す前の素の成績で見る(2026-12-13・設計書どおりの案)
    const gn = [{ lane: 1, type: 'TAP', j: 'GREAT' }, { lane: 2, type: 'TAP', j: 'EXCELLENT' }], gp = { rate: (0.7 + 0.95) / 2, crit: false };
    const g30 = Q.beatQuestGearPerf(gp, { greatUp: 0.3 }, gn);
    ok('GREAT 救い: GREAT の重みを EXCELLENT へ p だけ寄せる(0.7 + 0.3×0.25)', Math.abs(g30.rate - (0.7 + 0.3 * 0.25 + 0.95) / 2) < 1e-9 && g30.base === gp.rate);
    ok('GREAT 救い: 精密の型は GREAT 0.85 から寄せる・p は 1 まで', Math.abs(Q.beatQuestGearPerf(gp, { greatUp: 0.3 }, gn, 'sure').rate - (0.85 + 0.3 * 0.1 + 0.95) / 2) < 1e-9 && Math.abs(Q.beatQuestGearPerf(gp, { greatUp: 5 }, gn).rate - 0.95) < 1e-9);
    ok('GREAT 救い: 式があるので落とし物に付く・装備の効き目は足し算', Q.BEAT_QUEST_INSCS.find((x) => x.id === 'great').live === true && Q.BEAT_QUEST_INSCS.find((x) => x.id === 'great').fx === 'greatUp');
    const ringAt = (rate, base) => Q.beatQuestTurnApply(withFx({ gamble: 1 }), { rate, crit: false, base }, tid).dealt - b.dealt;
    ok('賭けの指輪: 装備で数え直して 95% を超えても、素の成績が 95% 未満なら外れ(−12%)', ringAt(1, 0.9) < ringAt(1, 0.96) && Math.abs(ringAt(1, 0.9) - d0 * 0.88) <= 1);
    ok('賭けの指輪: 素の成績が無い(装備で数え直さなかった)時は今までどおり成績で見る', Math.abs(ringAt(1, undefined) - d0 * 1.15) <= 1);
  }
  {
    // セット 3品: 素の成績 90% 以上が3回続いたら次の技は足し算 +15%(使うと 0 から)
    const seq = []; let c = 0;
    for (let k = 0; k < 5; k += 1) { const x = withFx({ chain: 1 }); x.members[i].chain = c; const y = Q.beatQuestTurnApply(x, { rate: 1, crit: false, base: 1 }, tid); c = y.members[i].chain; seq.push([y.dealt - x.dealt, c]); }
    ok('セット 3品: 3回続けて90%以上 → 4回目が +15% 相当・使うと 0 から', seq[0][1] === 1 && seq[2][1] === 3 && seq[3][1] === 0 && seq[4][1] === 1 && Math.abs(seq[3][0] - seq[0][0] * 1.15) <= 2 && Math.abs(seq[0][0] - d0) <= 1);
    let z = withFx({ chain: 1 }); z.members[i].chain = 2; z.foe.hp = 1e9;
    ok('セット 3品: 90% 未満で続きが切れる', Q.beatQuestTurnApply(z, { rate: 0.8, crit: false, base: 0.8 }, tid).members[i].chain === 0);
  }
  const hurtB = JSON.parse(JSON.stringify(b)); hurtB.members.forEach((m) => { m.hp = Math.round(m.hpMax / 2); }); hurtB.members[i].fx = { healer: 1 };
  const healed = Q.beatQuestTurnApply(hurtB, 1, tid);
  const noFlower = JSON.parse(JSON.stringify(hurtB)); noFlower.members[i].fx = {}; const same9 = Q.beatQuestTurnApply(noFlower, 1, tid);
  ok('癒しの花: 攻撃はそのまま(花なしと同じダメージ)・全員のライフが少し戻り、記録にも残る', healed.dealt > hurtB.dealt && healed.dealt === same9.dealt && healed.members.every((m, k) => m.hp - same9.members[k].hp === Math.round(m.hpMax * 0.06)) && healed.log.slice(-1)[0].k === 'ally' && healed.log.slice(-1)[0].hl > 0);
  const sx = withFx({ streak: 1 }); sx.members[i].lastTech = tid;
  ok('連打の手甲: 同じ技を続けると威力 +6%', Math.abs((Q.beatQuestTurnApply(sx, 1, tid).dealt - b.dealt) - d0 * 1.06) <= 1);
  // 固有効果も含めた総ダメージの上限(窓口の答え 2026-12-12): 同じ系統は足し算・最後に上限・数字は BEAT_QUEST_GEAR_CAP だけ
  {
    const G = Q.BEAT_QUEST_GEAR_CAP, dealt = (fx, rate, pre) => { const x = withFx(fx); if (pre) { x.members[i].lastTech = tid; x.members[i].streak = pre; } return Q.beatQuestTurnApply(x, rate, tid).dealt - b.dealt; };
    const near = (v, want) => Math.abs(v - want) <= 1 + want * 0.006; // 丸めの分
    ok('総ダメージ: 連打の手甲と賭けの指輪は掛け合わせず足す(3回続けて当たり = +33% = ×1.33)', G.streakStep === 0.06 && G.streakMax === 3 && G.gambleUp === 0.15 && near(dealt({ streak: 1, gamble: 1 }, 1, 2), d0 * 1.33) && near(dealt({ streak: 1, gamble: 1 }, 1, 9), d0 * 1.33), `${dealt({ streak: 1, gamble: 1 }, 1, 2)} / ${d0}`);
    ok('総ダメージ: 攻撃の数字と固有効果を足して、守りを捨てた組みは ×2.4 で止まる', [1.1, 1.4, 2.88].every((a) => Math.abs(Q.beatQuestGearAtkMul({ atk: a }, 3 * G.streakStep + G.gambleUp) - 2.4) < 1e-9) && near(dealt({ atk: 1.1, streak: 1, gamble: 1 }, 1, 2), d0 * 2.4 / 2.1) && Math.abs(Q.beatQuestGearAtkMul({ atk: 0.9 }, 0.33) - 2.23) < 1e-9 && Math.abs(Q.beatQuestGearAtkMul({ atk: 0.3 }, 0.6) - 1.9) < 1e-9);
    ok('総ダメージ: 自分の防ぎを積んだ子は上限が下がる(防ぎが上限で ×2.0・半分で ×2.2・負や字は防ぎなしと読む)', Math.abs(Q.beatQuestGearDmgCap({ guardUp: 99 }) - 1.0) < 1e-9 && Math.abs(Q.beatQuestGearDmgCap({ guardUp: 0.25 }) - 1.2) < 1e-9 && Q.beatQuestGearDmgCap({}) === 1.4 && Q.beatQuestGearDmgCap(null) === 1.4 && Q.beatQuestGearDmgCap({ guardUp: 'x' }) === 1.4 && Math.abs(Q.beatQuestGearAtkMul({ atk: 2, guardUp: 0.5 }, 1.2) - 2.0) < 1e-9);
    ok('総ダメージ: 賭けの指輪の外れ(−12%)は引き換えなので上限の外で掛かる・連打の分は残る', near(dealt({ gamble: 1 }, 0.9, 0), (Q.beatQuestTurnApply(b, 0.9, tid).dealt - b.dealt) * 0.88) && near(dealt({ streak: 1, gamble: 1 }, 0.9, 2), (Q.beatQuestTurnApply(b, 0.9, tid).dealt - b.dealt) * 1.18 * 0.88));
    ok('総ダメージ: 重い盾の引き換え(攻撃 −4%)は足し算に入る・倍率は 0 以下にならない', Math.abs(Q.beatQuestGearAtkMul({ atk: -0.04 }, 0.6) - 1.56) < 1e-9 && dealt({ atk: -5 }, 1, 0) >= 0 && Number.isFinite(dealt({ atk: -1 }, 1, 0)));
    // 刻印 MARVELOUS・フルコンボ(2026-12-12): その番の足し算として同じ上限に入る。成績の数え方(効き目)は変えない
    { const pd = (fx, perf) => { const x = withFx(fx); return Q.beatQuestTurnApply(x, perf, tid).dealt - b.dealt; };
      const pf = Q.beatQuestPerfOf({ judgments: { MARVELOUS: 6, EXCELLENT: 4 }, fullCombo: true, cleared: true }, null), pm = Q.beatQuestPerfOf({ judgments: { MARVELOUS: 6, EXCELLENT: 3, MISS: 1 }, fullCombo: false }, null);
      ok('成績: MARVELOUS の割合とフルコンボ(終わりまで叩いた時だけ)を持つ・判定が無い・壊れた結果は 0 と なし', Math.abs(pf.marv - 0.6) < 1e-9 && pf.full === true && pm.full === false && Q.beatQuestPerfOf({ judgments: { MARVELOUS: 5 }, fullCombo: true, cleared: false }, null).full === false && Q.beatQuestPerfOf(null, null).marv === 0 && Q.beatQuestPerfOf(null, null).full === false && Q.beatQuestPerfOf({ judgments: {}, fullCombo: true }, null).full === false);
      const one = { rate: 1, crit: false };
      // 冴え(MARVELOUS の割合 × 0.25)は装備の上限の外で掛かるので、刻印だけを見るために期待値へ掛けておく
      const sk = (m) => (1.5 + Q.beatQuestSaeOf({ marv: m })) / 1.5;
      ok('刻印 MARVELOUS: 数字 × MARVELOUS の割合を足す(40% × 半分 = +20%)・割合が無い・字は足さない', near(pd({ marvUp: 0.4 }, { ...one, marv: 0.5 }), d0 * 1.2 * sk(0.5)) && near(pd({ marvUp: 0.4 }, one), d0) && near(pd({ marvUp: 'x' }, { ...one, marv: 1 }), d0 * sk(1)) && near(pd({ marvUp: 0.4 }, { ...one, marv: 9 }), d0 * 1.4 * sk(1)));
      ok('刻印 フルコンボ: フルコンボの時だけ数字を足す(+50%)', near(pd({ fullUp: 0.5 }, { ...one, full: true }), d0 * 1.5) && near(pd({ fullUp: 0.5 }, { ...one, full: false }), d0) && near(pd({ fullUp: 0.5 }, { ...one, full: 'yes' }), d0));
      ok('刻印 MARVELOUS・フルコンボも総ダメージの上限で止まる(攻撃 +100%・連打3回・当たりに足しても ×2.4)', near(pd({ atk: 1.0, streak: 1, gamble: 1, marvUp: 0.4, fullUp: 0.5 }, { ...one, marv: 1, full: true }), d0 * 2.4 / 2.0 * sk(1)) && near(pd({ marvUp: 0.4, fullUp: 0.5, guardUp: 0.5 }, { ...one, marv: 1, full: true }), d0 * 1.9 * sk(1)));
      ok('刻印 MARVELOUS・フルコンボは装備の効き目に足し、強さの物差しに入る', Math.abs(Q.beatQuestItemFx({ base: 'plain_sword', insc: [{ id: 'marv', v: 20 }, { id: 'full', v: 30 }] }).marvUp - 0.033) < 1e-9 && Q.beatQuestItemFx({ base: 'plain_sword', insc: [{ id: 'full', v: 30 }] }).fullUp === 0.05 && Q.beatQuestItemScore({ base: 'plain_sword', insc: [{ id: 'marv', v: 20 }] }) > Q.beatQuestItemScore({ base: 'plain_sword' })); }
    // どの装備の組みでも、装備なしの同じ演奏・同じ技に対して上限を超えない(全部の組みを回す)
    let worst = 0;
    for (const atk of [0, 0.5, 1.4, 2.88, 9]) for (const guardUp of [0, 0.2, 0.5, 2]) for (const streak of [0, 1]) for (const gamble of [0, 1]) for (const pre of [0, 2]) for (const rate of [1, 0.96, 0.5]) {
      const fx = { atk, guardUp, ...(streak ? { streak } : {}), ...(gamble ? { gamble } : {}) };
      const plain = Q.beatQuestTurnApply(b, rate, tid).dealt - b.dealt, total = dealt(fx, rate, pre) * Q.beatQuestGearAtkMul(fx); // m.atk に入る分(始めに掛かる)を掛けて総倍率にする
      if (plain > 0) worst = Math.max(worst, (total - 1) / plain / (1 + Q.beatQuestGearDmgCap(fx))); // −1 … 丸めの1つ分
    }
    ok('総ダメージ: 攻撃 × 防ぎ × 手甲 × 指輪 × 成績の全部の組みで、上限(×2.0〜×2.4)を超えない', worst <= 1.01, `いちばん高い所で上限の ${Math.round(worst * 1000) / 10}%`);
  }
  // 刻印の伸び方(設計書 §A-6: 強化は1段 +8%・進化は★1つ +10%。土台の進化の倍率は刻印に掛けない)
  {
    const F = Q.BEAT_QUEST_FORGE, one = (o) => Q.beatQuestItemFx({ base: 'mu_horn', insc: [{ id: 'atk', v: 25 }], ...o }).atk;
    ok('刻印: ★1つで +10%・強化は1段 +8%(保存25%の戦闘値は +4.2%、★3・+10 で +9%)', F.inscStarUp === 0.1 && Math.abs(one({}) - 0.042) < 1e-9 && Math.abs(one({ star: 2 }) - 0.046) < 1e-9 && Math.abs(one({ star: 3 }) - 0.05) < 1e-9 && Math.abs(one({ plus: 10, star: 3 }) - 0.09) < 1e-9);
    ok('鍛冶: 土台は+10★3で1.75倍(r1226-930)、刻印は別の式で伸びる', Math.abs(Q.beatQuestItemFx({ base: 'plain_sword', star: 3 }).atk - Math.round(0.03 * 1.15 * 1000) / 1000) < 1e-9 && Math.abs(Q.beatQuestItemFx({ base: 'plain_sword', star: 3, plus: 10, insc: [{ id: 'atk', v: 10 }] }).atk - (0.03 * 1.75 + 0.036)) < 2e-3);
  }
  // 精密の技: 装備で成績を数え直しても、精密の重み(GREAT 0.85・GOOD 0.55)のまま(アストラの資料②の指摘)
  {
    const ns = [{ lane: 1, type: 'TAP', j: 'GREAT' }, { lane: 4, type: 'TAP', j: 'GOOD' }, { lane: 1, type: 'HOLD', j: 'MARVELOUS' }], j = { judgments: { GREAT: 1, GOOD: 1, MARVELOUS: 1 } };
    const sure = Q.beatQuestPerfOf(j, 'sure'), norm = Q.beatQuestPerfOf(j, 'heavy'), tiny = { holdUp: 1e-9 };
    ok('精密: 装備を付けても精密の重みで数える(付ける前と同じ成績)・ほかの型は今までどおり', Math.abs(Q.beatQuestGearPerf(sure, tiny, ns, 'sure').rate - sure.rate) < 1e-6 && Math.abs(Q.beatQuestGearPerf(norm, tiny, ns, 'heavy').rate - norm.rate) < 1e-6 && Math.abs(Q.beatQuestGearPerf(norm, tiny, ns).rate - norm.rate) < 1e-6 && sure.rate > norm.rate);
  }
  // 敵の番
  let f = Q.beatQuestTurnStart({ party, boss, tier: 2 }); while (Q.beatQuestTurnNow(f).who !== 'foe') f = Q.beatQuestTurnApply(f, 1, f.members[Q.beatQuestTurnNow(f).i].techs[0]);
  const sumHp = (x) => x.members.reduce((n, m) => n + m.hp, 0);
  const fx = (o) => { const x = JSON.parse(JSON.stringify(f)); x.members[0].fx = o; return x; };
  const lost = (x, r) => sumHp(x) - sumHp(Q.beatQuestTurnApply(x, r, null));
  // 12/14 案A: 守り(重い盾・刻印・お守り)は防御(丈夫さ)の数への上乗せ。受けるダメージは モンサクバトルの割合の式で減る(r1214-001)
  const tough = (k) => { const x = JSON.parse(JSON.stringify(f)); x.members.forEach((m) => { m.tough = Math.round(m.tough * k); }); return x; };
  ok('重い盾: 防御 +8%(受けるダメージが減る)・引き換えは攻撃 −4%', lost(tough(1.08), 0.5) < lost(f, 0.5) && Q.beatQuestItemFx({ base: 'heavy_shield' }).guardUp === 0.08 && Q.beatQuestItemFx({ base: 'heavy_shield' }).atk === -0.04);
  const C = Q.BEAT_QUEST_GEAR_CAP, s0 = Q.beatQuestStatsAt('Mocchi', 5);
  ok('防御: 守りは丈夫さに掛かり、どれだけ重ねても ×2 まで・負や字は 0 と読む', C.defUp === 1 && Q.beatQuestStatsWithFx(s0, { guardUp: 0.4 }).def === Math.round(s0.tough * 1.4) && Q.beatQuestStatsWithFx(s0, { guardUp: 99 }).def === s0.tough * 2 && Q.beatQuestStatsWithFx(s0, { guardUp: -1 }).def === s0.tough && Q.beatQuestStatsWithFx(s0, { guardUp: 'x' }).def === s0.tough);
  ok('防御: 全部落としても守りで減り、きれいに叩くほど減る(割合の式なので 0 にはならない)', lost(f, 1) > 0 && lost(f, 1) < lost(f, 0.5) && lost(f, 0.5) < lost(f, 0) && lost(tough(2), 0) < lost(f, 0));
  {
    const mk = (atk) => { const gear = { items: [1, 2, 3, 4].map((n) => ({ uid: 'c' + n, base: 'plain_sword', rarity: 'N', plus: 10, star: 3, insc: [{ id: 'atk', v: atk }] })) }; return Q.beatQuestTurnStart({ party, boss, tier: 2, equip: { gear, loadout: { Mocchi: { weapon: 'c1' } } } }); };
    const plain = Q.beatQuestTurnStart({ party, boss, tier: 2 }).members[0].atk;
    ok('攻撃: 装備の足し算は +140%(×2.4)で止まる・下では足し算のまま・引き換え(マイナス)はそのまま', C.atk === 1.4 && Q.beatQuestGearAtkMul({ atk: 2.88 }) === 2.4 && Q.beatQuestGearAtkMul({ atk: 0.5 }) === 1.5 && Q.beatQuestGearAtkMul({ atk: -0.2 }) === 0.8 && Q.beatQuestGearAtkMul({}) === 1 && Q.beatQuestGearAtkMul(null) === 1 && mk(25).members[0].atk <= Math.round(plain * 2.4));
  }
  // 経験値(設計書 §B-2 #4・§B-3)
  {
    const E = Q.BEAT_QUEST_EXP, kinds = ['minion', 'elite', 'boss'];
    const st = (kind, over, rates, run) => ({ over, run, foe: { kind }, log: rates.map((r) => ({ k: 'ally', rate: r })) });
    const run = (r, n, story = 0) => kinds.reduce((a, k, step) => a + Q.beatQuestFightExp(st(k, 'win', Array(n).fill(r), story ? { story, step } : undefined), kinds), 0);
    ok('経験値: 物語の遠征は成績80%で第1話58・第5話174・第10話319、その他の1遠征は基準38の配分', run(80, 6, 1) === 58 && run(80, 6, 5) === 174 && run(80, 6, 10) === 319 && E.otherModeBase === 38 && Math.abs(run(80, 6) - 38) <= 2, `${run(80, 6, 1)}/${run(80, 6, 5)}/${run(80, 6, 10)}/${run(80, 6)}`);
    ok('経験値: 技を使った回数では変わらない(早く倒しても減らない)', run(80, 2) === run(80, 12));
    ok('経験値: 成績が良いほど多い(0.6〜1.0 で止まる)', run(100, 5) > run(80, 5) && run(80, 5) > run(60, 5) && run(10, 5) === run(60, 5));
    ok('経験値: 負けた戦い・時間切れの分は入らない・重い戦いほど多い', Q.beatQuestFightExp(st('boss', 'lose', [90]), kinds) === 0 && Q.beatQuestFightExp(st('boss', 'time', [90]), kinds) === 0 && Q.beatQuestFightExp(st('boss', 'win', [80]), kinds) > Q.beatQuestFightExp(st('elite', 'win', [80]), kinds) && Q.beatQuestFightExp(st('minion', 'win', []), kinds) >= 1);
    ok('経験値: 今週のボス1戦は従来の38・修行の主1戦は選んだLvの表', Q.beatQuestFightExp(st('boss', 'win', [80]), null) === 38 && Q.beatQuestFightExp(st('boss', 'win', [80], { train: 'test', trainLv: 10 }), null) === 319);
  }
  const horn = Q.beatQuestItemFx({ base: 'mu_horn' }), curse = Q.beatQuestItemFx({ base: 'cursed_mask' });
  ok('ムーの角笛・呪いの仮面: 敵の技の傷が増える・隊の引き換え上限 +18%', horn.foeHurt === 0.06 && curse.foeHurt === 0.08 && horn.gutsUp === 1.2
    && lost(fx({ foeHurt: curse.foeHurt }), 0.2) > lost(f, 0.2) && C.foeHurtMax === 0.18
    && lost(fx({ foeHurt: 0.42 }), 0.2) === lost(fx({ foeHurt: 0.18 }), 0.2));
  // 落とし物
  const r = Q.beatQuestRng(7);
  const dc = Q.beatQuestDropChoices({ won: true }, r), dc2 = Q.beatQuestDropChoices({ won: true, extra: 1 }, Q.beatQuestRng(7));
  ok('落とし物は3つ(呪いの仮面で増える)・かぶらない・知っている元だけ', dc.length === 3 && dc2.length === 4 && new Set(dc).size === 3 && dc.every((x) => Q.BEAT_QUEST_GEAR_BY_ID[x]));
  const rare = (o) => { let n = 0; const rr = Q.beatQuestRng(11); for (let k = 0; k < 300; k++) n += Q.beatQuestDropChoices(o, rr).filter((x) => Q.BEAT_QUEST_GEAR_BY_ID[x].rarity !== 'N').length; return n; };
  ok('ミミックを倒すとレア以上が出やすい', rare({ won: true, mimic: true }) > rare({ won: true }) && rare({ won: true }) > rare({ won: false }));
  let rb = Q.beatQuestRunStart({ party, boss, tier: 2, seed: 3 }); while (!rb.over) { const n = Q.beatQuestTurnNow(rb); rb = Q.beatQuestTurnApply(rb, 1, n.who === 'ally' ? rb.members[n.i].techs[0] : null); }
  rb = Q.beatQuestRunSettle(rb);
  ok('戦いが決まると落とし物の候補が出る(同じ遠征・同じ戦いならいつも同じ)', rb.run.drop.length === 3 && rb.run.dropTaken === '' && JSON.stringify(Q.beatQuestRunSettle({ ...rb, run: { ...rb.run, settled: -1 } }).run.drop) === JSON.stringify(rb.run.drop));
  const nx = Q.beatQuestRunNext(rb, party);
  ok('次の戦いでは落とし物の候補は空に戻る', Array.isArray(nx.run.drop) && nx.run.drop.length === 0);
  const play = read('monster-hero/src/parts/30-rhythm-play.jsx');
  ok('演奏画面: ターン制の番だけ、ノーツごとの判定を結果に添える', play.includes("...(dungeonRef.current&&dungeonRef.current.quest&&dungeonRef.current.quest.turn?{questNotes:run.notes.map(n=>({lane:n.lane,type:n.type,j:n._rhythmFinalJudgment||'MISS'}))}:{}),"));
}

// 社長の決め・バランス: ボス戦は4ラウンドの勝負(撃破後も追い打ち)・敵の技の傷 ×1.6
{
  const party = { members: [{ sp: 'Mocchi', exp: 0 }, { sp: 'Tiger', exp: 0 }, { sp: 'Pixie', exp: 0 }] };
  const boss = Q.BEAT_QUEST_TURN_BOSSES[0];
  const runFight = (kindFoe, rate) => { let b = Q.beatQuestTurnStart({ party, boss: kindFoe, tier: 1 }); let killedAt = 0; for (let g = 0; g < 300 && !b.over; g++) { const n = Q.beatQuestTurnNow(b); b = Q.beatQuestTurnApply(b, rate, n.who === 'ally' ? b.members[n.i].techs[0] : null); if (b.killed && !killedAt) killedAt = b.dealt; } return { b, killedAt }; };
  const strong = { ...boss, hp: 200 };
  const r1 = runFight(strong, 1);
  ok('ボス戦: 倒したあとも4ラウンド目の終わりまで追い打ちで数える', r1.b.over === 'win' && r1.b.killed && r1.b.round === Q.BEAT_QUEST_BOSS_ROUNDS && r1.b.dealt > r1.killedAt && r1.b.foe.hp === 0, `${r1.killedAt}→${r1.b.dealt}`);
  const r2 = runFight({ ...boss, hp: 999999 }, 1);
  ok('ボス戦: 4ラウンドで倒せなければ時間切れ(負けではない・遠征は終わる)', r2.b.over === 'time' && !r2.b.killed && r2.b.round === Q.BEAT_QUEST_BOSS_ROUNDS);
  const r3 = runFight({ ...boss, kind: 'minion', hp: 200 }, 1);
  ok('手下戦は倒したらすぐ終わる', r3.b.over === 'win' && r3.b.round < Q.BEAT_QUEST_BOSS_ROUNDS);
  ok('敵の技の倍率 ×1.6 は無くした(12/14 案A の式と敵のステータスに置き換えた)', !/BEAT_QUEST_FOE_HURT\s*=/.test(src));
}

// 物語も本体と同じく遠征に話の番号を付け、手下・2戦目から山場まで進めて調べる。
{
  const party = { members: ['Mocchi', 'Tiger', 'Pixie'].map((sp) => ({ sp, exp: 0 })) };
  const boss = { ...Q.BEAT_QUEST_TURN_BOSSES[0], id: 'bq_story_10', hp: 200, atk: 0.45 };
  const advance = (b, rest, rate = 1) => {
    const n = Q.beatQuestTurnNow(b);
    const tech = n.who !== 'ally' ? null : rest ? Q.BEAT_QUEST_REST_ID : b.members[n.i].techs[0];
    return Q.beatQuestTurnApply(b, rate, tech);
  };
  let b = Q.beatQuestRunStart({ party, boss, tier: 1, seed: 3 });
  b.run.story = 10;
  for (let step = 0; step < 2; step++) {
    for (let k = 0; k < 100 && !b.over; k++) b = advance(b, false);
    b = Q.beatQuestRunNext(Q.beatQuestRunSettle(b), party);
  }
  ok('物語: 道中2戦を経ても山場には話の印が残る', b.run.story === 10 && b.run.step === 2 && b.foe.kind === 'boss');
  for (let k = 0; k < 40 && !b.over && b.round < 5; k++) b = advance(b, true);
  ok('物語: 倒せなくても5ターン目に入る', !b.over && b.round === 5 && b.foe.hp > 0);
  let win = b, lose = b;
  for (let k = 0; k < 40 && !win.over && !win.killed; k++) win = advance(win, false);
  win = Q.beatQuestRunSettle(win);
  ok('物語: 5ターン目以降に倒せば追い打ちなしで直ちにクリア', win.killed && win.over === 'win' && win.run.ended && win.foe.hp === 0);
  for (let k = 0; k < 300 && !lose.over; k++) lose = advance(lose, true, 0);
  ok('物語: 5ターン目以降に全滅すれば敗北', lose.over === 'lose' && lose.members.every((m) => m.hp === 0));
  let first = Q.beatQuestTurnStart({ party: { members: party.members.slice(0, 1) }, boss: { ...boss, id: 'bq_story_1' }, tier: 1 });
  first.run = { story: 1, step: 2, firstClear: true };
  first.members[0].hp = 1;
  for (let k = 0; k < 20 && !first.over && first.round < 5; k++) first = advance(first, true, 0);
  ok('第1話: 休み続けても体力は1で踏みとどまる', !first.over && first.round === 5 && first.members[0].hp === 1);
  for (let k = 0; k < 40 && !first.over; k++) first = advance(first, false);
  ok('第1話: 攻撃を再開すれば倒せる', first.over === 'win');
  // 戦いの始まり方4つ(初めて・負けた後・終えた後の再戦・周回)を別々に見る。印は beat-quest-story-skip-check.js が本物の始め方で見る
  const foes = Q.beatQuestRunPlan({ party, boss, seed: 5 }), hurt = (run, kind) => {
    const s = Q.beatQuestTurnStart({ party: { members: party.members.slice(0, 1) }, boss: kind === 'boss' ? { ...boss, id: 'bq_story_x' } : foes[0], tier: 1 });
    s.run = { step: 0, foes, ...run }; s.queue = [{ who: 'foe', i: 0 }]; s.members[0].hp = s.members[0].hpMax = 1e6; return 1e6 - Q.beatQuestTurnApply(s, 0, null).members[0].hp;
  }, edge = (run) => {
    let s = Q.beatQuestTurnStart({ party: { members: party.members.slice(0, 1) }, boss: { ...boss, id: 'bq_story_x' }, tier: 1 });
    s.run = { step: 0, foes, ...run }; s.members[0].hp = 1; for (let k = 0; k < 20 && !s.over && s.round < 4; k++) s = advance(s, true, 0); return s.members[0].hp;
  };
  const kinds = { 初めて: { firstClear: true }, 負けた後: { firstClear: true, step: 0 }, 再戦: { firstClear: false, replayPlan: foes }, 周回: { firstClear: false, lap: true }, 印なし: {} };
  const base = { minion: hurt({ story: 5 }, 'minion'), boss: hurt({ story: 5 }, 'boss') };
  ok('始まり方: 比べる元のダメージが数で出る', base.minion > 10 && base.boss > 10, JSON.stringify(base));
  for (const [name, run] of Object.entries(kinds)) {
    const on = run.firstClear === true;
    ok(`始まり方「${name}」: 第1話の終わり方`, edge({ story: 1, ...run }) === (on || run.lap ? 1 : 0));
    ok(`始まり方「${name}」: 第2話の1戦目・2戦目・ボス`, (on ? Math.abs(hurt({ story: 2, ...run }, 'minion') - base.minion / 2) <= 1 : hurt({ story: 2, ...run }, 'minion') === base.minion)
      && hurt({ story: 2, ...run, step: 1 }, 'minion') === base.minion && hurt({ story: 2, ...run }, 'boss') === base.boss);
    ok(`始まり方「${name}」: 第3話は変わらない`, edge({ story: 3, ...run }) === 0 && hurt({ story: 3, ...run }, 'minion') === base.minion);
  }
  let train = Q.beatQuestTurnStart({ party, boss: { ...boss, id: 'bq_train_hill' }, tier: 1 });
  train.run = { train: 'hill', step: 2 };
  for (let k = 0; k < 40 && !train.over; k++) train = advance(train, true);
  ok('修行の主: 5ターンで倒せなければ時間切れ', train.over === 'time' && train.round === 5);
  ok('今週のボス: 上限は4ターンのまま', Q.BEAT_QUEST_BOSS_ROUNDS === 4);
}

// 段: わざの種類ごとの譜面の型(社長 12/14)と、防ぐ番の別の行動
{
  const share = (role, pred) => { let n = 0, h = 0; for (const t of supAll.filter((x) => x.role === role)) for (const song of Object.keys(Q.BEAT_QUEST_SONG_GRID)) { const ch = Q.beatQuestTechChart(t, song, 3, false); n += ch.notes.length; h += ch.notes.filter(pred).length; } return h / Math.max(1, n); };
  const atkShare = (pred) => { let n = 0, h = 0; for (const t of all.slice(0, 35)) for (const song of Object.keys(Q.BEAT_QUEST_SONG_GRID)) { const ch = Q.beatQuestTechChart(t, song, 3, false); n += ch.notes.length; h += ch.notes.filter(pred).length; } return h / Math.max(1, n); };
  const hold = (x) => x.type === 'HOLD', flick = (x) => x.type === 'FLICK';
  ok('譜面の型: 回復は長押し中心(ノーツの4分の1以上が長押し)', share('heal', hold) >= 0.25, `${share('heal', hold).toFixed(2)} / ${atkShare(hold).toFixed(2)}`);
  ok('譜面の型: 弱体はフリックが攻撃のわざより多い', share('drain', flick) > atkShare(flick) * 1.5, `${share('drain', flick).toFixed(2)} / ${atkShare(flick).toFixed(2)}`);
  const chordShare = (role) => { let n = 0, c = 0; for (const t of supAll.filter((x) => x.role === role)) { const ns = Q.beatQuestTechChart(t, 'sheriruth', 3, false).notes; n += ns.length; c += ns.filter((a) => ns.some((b) => b !== a && Math.abs(b.timeMs - a.timeMs) < 30)).length; } return c / Math.max(1, n); };
  ok('譜面の型: 守りは同時押しが半分以上', chordShare('guard') >= 0.5, chordShare('guard').toFixed(2));
  const stairs = supAll.filter((x) => x.role === 'cheer').filter((t) => { const ns = Q.beatQuestTechChart(t, 'sheriruth', 3, false).notes; for (let i = 0; i + 3 < ns.length; i++) { const l = ns.slice(i, i + 4).map((x) => x.lane); if (l.every((v, k) => k === 0 || v === l[k - 1] + 1) || l.every((v, k) => k === 0 || v === l[k - 1] - 1)) return true; } return false; }).length;
  ok('譜面の型: 強化は階段状(隣のレーンへ1つずつ4つ続く並び)がある', stairs === supAll.filter((x) => x.role === 'cheer').length, `${stairs}本`);
  const atkT = all[3];
  ok('譜面の型: 攻撃のわざの譜面は変わらない(役目の無い技は型のまま)', Q.beatQuestChartKindOf(atkT) === '' && Q.beatQuestChartKindOf({ role: 'heal' }) === 'heal');
  // 戦い: 何もしない・支援のわざ
  const party = { members: ['Mocchi', 'Tiger', 'Pixie'].map((sp) => ({ sp, exp: 0 })), bank: {} };
  let st = Q.beatQuestTurnStart({ party, boss: Q.BEAT_QUEST_TURN_BOSSES[0], tier: 2 });
  st.queue = [{ who: 'foe' }]; st.members[0].hp = Math.round(st.members[0].hpMax / 2); st.members[1].hp = 0; st.members.forEach((m) => { m.guts = 50; });
  const a = Q.beatQuestTurnApply(st, 0, null, { idle: true }), b0 = Q.beatQuestTurnApply(st, 0, null);
  const li = a.log[a.log.length - 2], lf = a.log[a.log.length - 1];
  ok('何もしない: 記録は idle → 敵の攻撃(pre: idle・防御の効き目 0%・成績は無し)', li && li.k === 'idle' && lf.k === 'foe' && lf.pre === 'idle' && lf.rate === 0 && lf.q === undefined);
  // 敵の番の記録は、当たる前のライフ(h0)を持つ。全体の技で倒れる子も場面に写し、前から倒れている子の帯を動かさないため
  { const h0 = st.members.map((m) => m.hp), y = Q.beatQuestTurnApply(st, 0, null).log.slice(-1)[0]; ok('敵の番: 記録に当たる前のライフがある', JSON.stringify(y.h0) === JSON.stringify(h0) && y.h0[1] === 0, JSON.stringify(y.h0)); }
  // r1223-878: 画面に出すのは叩いた成績そのもの(q)。防御の効き目(rate)は敵の技のランクで変わるので、「成績」と書いて出さない
  { const story = { ...st, run: { ...(st.run || {}), story: 1 } }, qs = [0, 0.6, 0.8, 1].map((r) => Q.beatQuestTurnApply(story, r, null).log.slice(-1)[0]);
    ok('敵の番: 記録の成績(q)は、叩いた成績のまま', qs.every((x, i) => x.k === 'foe' && x.q === [0, 60, 80, 100][i]), qs.map((x) => `${x.q}/${x.rate}`).join(' ')); }
  ok('何もしない: 生きている子の体力が最大の10%ずつ戻る・倒れた子は起き上がらない', li.v === Math.round(st.members[0].hpMax * 0.1) + Math.min(st.members[2].hpMax - st.members[2].hp, Math.round(st.members[2].hpMax * 0.1)) && a.members[1].hp === 0, `${li.v}`);
  ok('何もしない: ガッツは +10(最大の10%)', a.members[2].guts >= 60);
  // 全体の技は生きている子の平均で記録するので、起き上がった子のぶん数がずれる(1〜2 の差)。1体ぶんの受け方は同じ
  ok('何もしない: 受けるダメージは叩かなかった時(成績0%の防御)と同じ', Math.abs(lf.v - b0.log[b0.log.length - 1].v) <= 3, `${lf.v} / ${b0.log[b0.log.length - 1].v}`);
  // 支援のわざ(回復)を直接: ダメージを出さず体力が戻る
  const st2 = JSON.parse(JSON.stringify(st)); st2.members[0].hp = 10; const foeHp = st2.foe.hp;
  Q.beatQuestSupportApply(st2, 0, { id: 'x', name: '癒しの光', role: 'heal', habit: 'sure', power: 14, rank: 2 }, { rate: 1, full: true });
  const lh = st2.log[st2.log.length - 1];
  ok('支援のわざ(回復): 敵の体力は減らず、味方の体力が戻る(満点で最大の30%)', st2.foe.hp === foeHp && st2.members[0].hp === 10 + Math.round(st2.members[0].hpMax * Q.BEAT_QUEST_SUPPORT.heal) && lh.k === 'heal' && lh.sup === 'heal');
  const st3 = JSON.parse(JSON.stringify(st)); Q.beatQuestSupportApply(st3, 0, { id: 'y', name: '守りの構え', role: 'guard', habit: 'sure', power: 14, rank: 2 }, { rate: 1 });
  const g1 = Q.beatQuestTurnApply(st3, 0, null), g0 = Q.beatQuestTurnApply(st, 0, null);
  ok('支援のわざ(守り): 次に受ける攻撃が減り、1回で使い切る', g1.log[g1.log.length - 1].v < g0.log[g0.log.length - 1].v && !(g1.wall > 1), `${g1.log[g1.log.length - 1].v} / ${g0.log[g0.log.length - 1].v}`);
  ok('防ぐ番に使えるわざは支援・回復だけ(今の技表の技は出ない)', Q.beatQuestGuardActs(st).length === 0);
}

// 属性の相性(設計 LEVEL-AND-TECH-PLAN.md §13-1・社長 12/13): 4属性の輪(水 → 火 → 風 → 土 → 水)+ 光と闇はお互いに得意。得意 ×1.3・苦手 ×0.8・受ける側は弱め(×1.15・×0.9)
{
  const E = (n) => vm.runInContext(n, ctx);
  const EL = ['fire', 'water', 'wind', 'earth', 'light', 'dark'];
  const want = { 'water>fire': 1.3, 'fire>wind': 1.3, 'wind>earth': 1.3, 'earth>water': 1.3, 'light>dark': 1.3, 'dark>light': 1.3, 'fire>water': 0.8, 'wind>fire': 0.8, 'earth>wind': 0.8, 'water>earth': 0.8 };
  const atk = E('beatQuestElAtkMul'), take = E('beatQuestElTakeMul');
  const bad = []; for (const a of EL) for (const d of EL) { const w = want[`${a}>${d}`] || 1; if (atk(a, d) !== w) bad.push(`${a}>${d}`); }
  ok('相性の表: 6×6 の全部の組が設計の表どおり(向かいどうしと 4属性⇔光・闇は ×1.0)', bad.length === 0, bad.join(' '));
  ok('相性: 受ける側は弱め(得意な相手から ×1.15・苦手な相手から ×0.9・光の子が闇の敵から ×1.15)', take('water', 'fire') === 1.15 && take('fire', 'water') === 0.9 && take('dark', 'light') === 1.15 && take('fire', 'earth') === 1);
  ok('相性: 属性が無い所は ×1.0', atk('', 'fire') === 1 && atk('fire', '') === 1 && take('', '') === 1);
  const weak = E('beatQuestElWeak');
  ok('今週のボスの弱点は表から1つ出る(火 → 水・闇 → 光)', EL.every((d) => weak(d).length === 1) && weak('fire')[0] === 'water' && weak('dark')[0] === 'light');
  const tel = E('beatQuestTechElOf');
  ok('わざの属性: 自身・流れのわざはその子の属性・形と添えは属性なし(詠唱と属性の一撃だけその子の属性)',
    tel({ id: 'a' }, 'fire') === 'fire' && tel({ from: 'weapon', slot: 'n' }, 'fire') === 'fire' && tel({ from: 'weapon', slot: 'f', role: 'sure' }, 'fire') === '' && tel({ from: 'weapon', slot: 'x', role: 'element' }, 'fire') === 'fire' && tel({ from: 'weapon', slot: 'f', role: 'element' }, 'water') === 'water');
  // 戦いに効く: 同じ番を、敵の属性だけ替えて当てる(得意 ×1.3・苦手 ×0.8・1回だけ掛かる)
  const s0 = Q.beatQuestTurnStart({ party, boss, tier: 2 }); s0.members.forEach((m) => { m.el = 'water'; });
  const ai = s0.members.findIndex(() => true); s0.queue = [{ who: 'ally', i: ai }];
  const hit = (el) => { const s = JSON.parse(JSON.stringify(s0)); s.foe.el = el; const r = Q.beatQuestTurnApply(s, 1, s.members[ai].techs[0]); return r.log[r.log.length - 1].v; };
  const vn = hit('light'), vg = hit('fire'), vb = hit('earth');
  ok('攻める番: 水の子が火の敵に ×1.3・土の敵に ×0.8(相性なしと比べて)', Math.abs(vg / vn - 1.3) < 0.02 && Math.abs(vb / vn - 0.8) < 0.02, `${vb} / ${vn} / ${vg}`);
  // 属性の弱み(窓口の判断 12/14 案A): 苦手 → なし・なし → 得意・得意はそのまま(×1.3 を超えない)
  ok('属性の弱み: 相性が1段こちら寄り(苦手 ×0.8 → ×1.0・なし → ×1.3・得意は ×1.3 のまま・わざに属性が無ければ効かない)', atk('water', 'earth', true) === 1 && atk('water', 'light', true) === 1.3 && atk('water', 'fire', true) === 1.3 && atk('', 'fire', true) === 1);
  const hitW = (el) => { const s = JSON.parse(JSON.stringify(s0)); s.foe.el = el; s.foe.buffs = [{ id: 'elWeak', name: '属弱', turns: 2, bad: true, v: 1 }]; const r = Q.beatQuestTurnApply(s, 1, s.members[ai].techs[0]); return r.log[r.log.length - 1].v; };
  ok('属性の弱み: 戦いで効く(水の子が土の敵に ×1.0・光の敵に ×1.3)', Math.abs(hitW('earth') / vn - 1) < 0.02 && Math.abs(hitW('light') / vn - 1.3) < 0.02, `${hitW('earth')} / ${hitW('light')} / ${vn}`);
  const fxId = vm.runInContext('beatQuestTechFxIds', ctx);
  ok('属性の弱み: 付くのは役目 element のわざ(詠唱・属性の一撃)の1つ目', fxId({ name: '詠唱', habit: 'heavy', role: 'element', slot: 'f' }, 'Mocchi')[0] === 'elWeak' && fxId({ name: '属性の一撃', habit: 'heavy', role: 'element', slot: 'x' }, 'Mocchi')[0] === 'elWeak' && fxId({ name: '断ち切り', habit: 'heavy', role: 'heavy', slot: 'f' }, 'Mocchi')[0] !== 'elWeak');
  {
    const s = JSON.parse(JSON.stringify(s0)); s.foe.kind = 'minion';
    const fxApply = vm.runInContext('beatQuestFoeFxApply', ctx);
    const t = { id: 'wq:x', name: '詠唱', habit: 'heavy', role: 'element', slot: 'f', from: 'weapon', rarity: 'N', fxMastery: 5 };
    fxApply(s, 0, t, { rate: 0.8 }); const b1 = (s.foe.buffs || []).find((x) => x.id === 'elWeak');
    const sb = JSON.parse(JSON.stringify(s0)); sb.foe.kind = 'boss'; fxApply(sb, 0, { ...t, fxMastery: 0 }, { rate: 0.8 }); const b2 = (sb.foe.buffs || []).find((x) => x.id === 'elWeak');
    ok('属性の弱み: 熟練で長くなる(熟練5 は3ラウンド)・ボスは1ラウンド短い(最短1)', b1 && b1.turns === 3 && b2 && b2.turns === 1, `${b1 && b1.turns} / ${b2 && b2.turns}`);
  }
  const f0 = JSON.parse(JSON.stringify(s0)); f0.queue = [{ who: 'foe' }];
  const hurt = (el) => { const s = JSON.parse(JSON.stringify(f0)); s.foe.el = el; const r = Q.beatQuestTurnApply(s, 0, null); return r.log[r.log.length - 1].v; };
  const hn = hurt('light'), hg = hurt('earth'), hb = hurt('fire');
  ok('防ぐ番: 土の敵から水の子へ ×1.15・火の敵から ×0.9(相性なしと比べて)', Math.abs(hg / hn - 1.15) < 0.03 && Math.abs(hb / hn - 0.9) < 0.03, `${hb} / ${hn} / ${hg}`);
}

console.log(ng ? `\nNG ${ng} 件` : '\nすべて OK');
process.exit(ng ? 1 : 0);
