#!/usr/bin/env node
// ビートクエスト(monster-hero/src/parts/39-beat-quest.jsx・2026-12-11 段1・r1211-022)の計算と、差し込み口を確かめる。
//   node tools/mode/beat-quest-check.js
// 見ること: 公開の印(12/15 体験版の公開で真) / 保存は新しいキーだけ(壊れた値でも既定へ)/ 6レーンを3体で分ける /
//   叩くと攻撃・守るノーツ・必殺・パーティの体力 / ボスは週で決まる / 経験値は叩いた数から /
//   演奏(30-rhythm-play.jsx)は dungeon.quest があるときだけ動く / 本体は自己ベスト・全国ランキングの前で抜ける /
//   入口まとめは見る印の端末だけ(印の無い端末は今の2枚のまま)
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let ng = 0;
const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note ? ` (${note})` : ''}`); };

const src = read('monster-hero/src/parts/39-beat-quest.jsx');
const store = {};
const ctx = { localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } }, Math, Date, Number, JSON, Object, Array, Set, String, RHYTHM_LANE_COUNT: 6, RHYTHM_LIFE_MAX: 1000 };
vm.createContext(ctx);
vm.runInContext(`${src}\n${read('monster-hero/src/parts/39-beat-quest-turn.jsx')}\n${read('monster-hero/src/parts/80-screen-rhythm-quest.jsx').split('\n').filter((l) => /^const (BEAT_QUEST_PREVIEW_KEY|beatQuestPreviewOn|beatQuestOpen) /.test(l)).join('\n')}\nthis.Q={BEAT_QUEST_RELEASE,BEAT_QUEST_PARTY_KEY,BEAT_QUEST_BEST_KEY,BEAT_QUEST_SPECIES,BEAT_QUEST_BOSSES,BEAT_QUEST_DEFAULT_PARTY,beatQuestOpen,beatQuestNormalizeParty,beatQuestNormalizeBest,beatQuestWeeklyBoss,beatQuestWeekKey,beatQuestLevelOf,BEAT_QUEST_AWAKE,BEAT_QUEST_AWAKE_MAX,beatQuestAwakeOf,beatQuestAwakenCheck,beatQuestAwaken,beatQuestMemberStats,beatQuestMemberKey,beatQuestExpToNext,beatQuestSlotOfNote,beatQuestGuardWindows,beatQuestBattleConfig,beatQuestLiveStart,beatQuestOnJudge,beatQuestSummarize,beatQuestComboMul};`, ctx);
const Q = ctx.Q;

// 公開の印・見る印
// 社長 12/15「今日の15じぐらいにいけない？」: 体験版(第1章まで・装備あり)を公開
ok('公開の印は真(体験版の再開)', Q.BEAT_QUEST_RELEASE === true);
ok('公開の印が真なら、見る印が無い端末でも開く', Q.beatQuestOpen() === true);
store.mh_beat_quest_preview_proto = '1';
ok('見る印が入ると開く', Q.beatQuestOpen() === true);

// 保存は新しいキーだけ
ok('保存のキーは mh_beat_quest_*_v1(新しいキー)', Q.BEAT_QUEST_PARTY_KEY === 'mh_beat_quest_open_party_v2' && Q.BEAT_QUEST_BEST_KEY === 'mh_beat_quest_open_best_v2');
const keys = [...src.matchAll(/'(mh_[a-z0-9_]+)'/g)].map((m) => m[1]);
ok('既存の mh_* のキーを書かない(この部品に出てくるキーは新しい物だけ)', keys.every((k) => k.startsWith('mh_beat_quest_')), keys.join(','));
ok('キー名に dex・zukan を入れない(図鑑の検査と取り違えない)', keys.every((k) => !/dex|zukan/.test(k)));

// 保存の形を整える
const p0 = Q.beatQuestNormalizeParty(null);
ok('隊員が無ければ既定の3体(モッチー・ライガー・ピクシー)・経験値0', p0.members.length === 3 && p0.members.map((m) => m.sp).join() === Q.BEAT_QUEST_DEFAULT_PARTY.join() && p0.members.every((m) => m.exp === 0));
const p1 = Q.beatQuestNormalizeParty({ members: [{ sp: 'Nope', exp: 'x' }, { sp: 'Golem', exp: -5 }, 3, { sp: 'Ham', exp: 9 }], bank: { Golem: 12, Nope: 4, Ham: 'a' } });
ok('壊れた隊員は既定へ・知らない種族は戻す・経験値は0以上の整数・3体まで', p1.members.length === 3 && p1.members[0].sp === 'Mocchi' && p1.members[1].sp === 'Golem' && p1.members[1].exp === 12 && p1.members[2].sp === 'Pixie' && p1.bank.Golem === 12 && !('Nope' in p1.bank) && !('Ham' in p1.bank));
{ const at = (exp, bank) => Q.beatQuestNormalizeParty({ members: [{ sp: 'Golem', exp }], ...(bank === undefined ? {} : { bank: { Golem: bank } }) }).members[0].exp;
  ok('経験値は、隊員の側としまい場所の大きい方から続ける(しまい場所が無い・使えない時、0未満は0)', at(-5) === 0 && at('x') === 0 && at(-5, 'a') === 0 && at(-5, -9) === 0 && at(-5, 12) === 12 && at(30, 12) === 30 && at(12, 30) === 30); }
ok('付けた技(techs)が無い古い保存値は、項目を足さずにそのまま読める', !('techs' in p0) && !('techs' in p1));
const p2 = Q.beatQuestNormalizeParty({ members: [{ sp: 'Mocchi', exp: 5 }], techs: { Mocchi: ['sk-1', 'sk-1', 3, '', 'sk-2', 'sk-3', 'sk-4', 'sk-5'], Nope: ['sk-9'], Tiger: 'x' } });
ok('付けた技: 種族ごとに文字の id を4つまで・かぶりと壊れた値と知らない種族は外す', JSON.stringify(p2.techs) === JSON.stringify({ Mocchi: ['sk-1', 'sk-2', 'sk-3', 'sk-4'] }) && p2.members[0].exp === 5);
ok('付けた技: 正規化をもう一度通しても変わらない', JSON.stringify(Q.beatQuestNormalizeParty(p2)) === JSON.stringify(p2));
const p3 = Q.beatQuestNormalizeParty({ members: [{ sp: 'Golem', from: 'mm-1', name: ' ゴロ ', colors: ['#f00', 5, null], exp: 30 }, { sp: 'Nope', from: 'mm-2' }, { sp: 'Pixie', from: 'bad id!' }], bank: { 'm:mm-1': 40, 'm:bad id': 3, Tiger: 2 }, techs: { 'm:mm-1': ['sk-1'], 'm:!!': ['x'] } });
ok('育てたマスモン: 種族・名前・染めた色・元の id だけを写す(壊れた色は null・知らない種族と壊れた id は戻す)', p3.members[0].from === 'mm-1' && p3.members[0].name === 'ゴロ' && JSON.stringify(p3.members[0].colors) === JSON.stringify(['#f00', null, null]) && p3.members[1].sp === 'Tiger' && !p3.members[1].from && !p3.members[2].from);
ok('育てたマスモン: 経験値と付けた技は「m:元の id」でしまう(壊れた名前は外す)', p3.bank['m:mm-1'] === 40 && !('m:bad id' in p3.bank) && p3.bank.Tiger === 2 && JSON.stringify(p3.techs) === JSON.stringify({ 'm:mm-1': ['sk-1'] }));
ok('育てたマスモン: 正規化をもう一度通しても変わらない', JSON.stringify(Q.beatQuestNormalizeParty(p3)) === JSON.stringify(p3));
const week = Q.beatQuestWeekKey(Date.UTC(2026, 11, 16, 3));
const b0 = Q.beatQuestNormalizeBest({ week: '2000-01-03', best: 999, wins: 3 }, week);
ok('自己ベストは週が替わると0から', b0.best === 0 && b0.wins === 0 && b0.week === week);
const b1 = Q.beatQuestNormalizeBest({ week, bossId: 'lamia', best: '1234.7', wins: -2, plays: 4 }, week);
ok('同じ週の自己ベストは残る(壊れた値は0)', b1.best === 1234 && b1.wins === 0 && b1.plays === 4);

// ボスは週で決まり、曲は無料のボス曲
ok('同じ週は同じボス', Q.beatQuestWeeklyBoss(week).id === Q.beatQuestWeeklyBoss(week).id);
const prices = read('monster-hero/src/parts/39-rhythm-song-owned.jsx');
const priceLine = prices.split('\n').find((l) => l.startsWith('const RHYTHM_SONG_PRICES')) || '';
ok('ボスの曲は無料の曲(有料の曲を買わずに遊べる形にしない)', Q.BEAT_QUEST_BOSSES.every((b) => !priceLine.includes(`${b.songId}:`)), Q.BEAT_QUEST_BOSSES.map((b) => b.songId).join(','));
ok('ボスの絵は有る', Q.BEAT_QUEST_BOSSES.every((b) => fs.existsSync(path.join(root, 'monster-hero', b.img))));

// 6レーンを3体で分ける
const slotOf = (sub, w = 2) => Q.beatQuestSlotOfNote({ subLane: sub, subLaneWidth: w });
ok('左の2レーン=0・中の2レーン=1・右の2レーン=2', [0, 2].every((s) => slotOf(s) === 0) && [4, 6].every((s) => slotOf(s) === 1) && [8, 10].every((s) => slotOf(s) === 2));
ok('幅の広いノーツは真ん中で決める', slotOf(2, 4) === 1 && slotOf(6, 4) === 2);

// レベル
ok('経験値0は Lv.1', Q.beatQuestLevelOf(0).lv === 1);
ok('レベルは経験値で上がり、上限は無い(r1213-003)', Q.beatQuestLevelOf(200).lv > 1 && Q.beatQuestLevelOf(1e9).lv > 100);
{ let e50 = 0; for (let lv = 1; lv < 50; lv++) e50 += Q.beatQuestExpToNext(lv);
  ok('要る経験値は Lv10 まで軽く・Lv20〜50 は12/18の確定表・Lv51 から1Lvごとに +4% 重い', Q.beatQuestExpToNext(10) === 319 && Q.beatQuestExpToNext(20) === 6151 && Q.beatQuestExpToNext(50) === Math.round(29 * 51 * (1 + 49 ** 0.75)) && Q.beatQuestExpToNext(60) === Math.round(Math.round(29 * 61 * (1 + 59 ** 0.75)) * 1.4) && Q.beatQuestLevelOf(e50).lv === 50); }
// 覚醒(r1213-003 の続き・案A: 段ごとに全部の能力 +5%・覚醒できる Lv は 30 と 50)
{
  const A = Q.BEAT_QUEST_AWAKE;
  ok('覚醒: 表は 覚醒できる Lv 30・50・1段 +5%・素材の表は段の数だけある', JSON.stringify(A.need) === '[30,50]' && A.up === 0.05 && A.cost.length === A.need.length && A.cost.every((c) => c.soul > 0 && c.keeper > 0) && Q.BEAT_QUEST_AWAKE_MAX === 2);
  ok('覚醒: 段は Lv に効かない(壊れた段も同じ)', [0, 500, 20000, 1e7].every((e) => [0, 1, 2, 9, -1, 'x'].every((a) => Q.beatQuestLevelOf(e, a).lv === Q.beatQuestLevelOf(e, 0).lv)));
  { const m = { sp: 'Mocchi', exp: 3000 }, s0 = Q.beatQuestMemberStats(m), s1 = Q.beatQuestMemberStats({ ...m, aw: 1 }), s2 = Q.beatQuestMemberStats({ ...m, aw: 2 });
    ok('覚醒: 段ごとに全部の能力が +5%(体力・攻撃・防御も作り直す・Lv は同じ)', s1.lv === s0.lv && s2.lv === s0.lv && s1.pow === Math.round(s0.pow * 1.05) && s2.pow === Math.round(s0.pow * 1.1) && s2.life === Math.round(s0.life * 1.1) && s2.tough === Math.round(s0.tough * 1.1) && s2.atk > s0.atk && s2.hp > s0.hp && s2.def > s0.def && Q.beatQuestMemberStats({ ...m, aw: 'x' }).pow === s0.pow); }
  let need50 = 0; for (let lv = 1; lv < 30; lv++) need50 += Q.beatQuestExpToNext(lv); // 1段目に要る Lv30 の経験値(名前は前のまま)
  const old = { members: [{ sp: 'Mocchi', exp: need50 }, { sp: 'Tiger', exp: 10 }, { sp: 'Pixie', exp: 0 }], bank: { Mocchi: need50 }, techs: { Mocchi: ['a'] } };
  const p0 = Q.beatQuestNormalizeParty(old);
  ok('覚醒: 古い保存(awake が無い)はそのまま読める(経験値・技は残り、覚醒は 0・項目は足さない)', p0.members[0].exp === need50 && p0.bank.Mocchi === need50 && p0.techs.Mocchi[0] === 'a' && !('awake' in p0) && !('aw' in p0.members[0]) && Q.beatQuestAwakeOf(p0, 'Mocchi') === 0);
  const mats = { shard: 9, stone: 1, soul: 10, keeper: 5 };
  const c0 = Q.beatQuestAwakenCheck(p0, mats, 'Mocchi');
  ok('覚醒: Lv が覚醒できる Lv(30)に届き・素材がある子は覚醒できる', c0.ok && c0.lv === 30 && c0.need === 30 && c0.cost === A.cost[0]);
  ok('覚醒: Lv が届かない・素材が足りない・知らない子はできない(何も減らない)', Q.beatQuestAwakenCheck(p0, mats, 'Tiger').why === 'lv' && Q.beatQuestAwaken(p0, mats, 'Tiger') === null && Q.beatQuestAwakenCheck(p0, { soul: 0, keeper: 9 }, 'Mocchi').why === 'mats' && Q.beatQuestAwaken(p0, { soul: 9, keeper: 0 }, 'Mocchi') === null && Q.beatQuestAwaken(p0, null, 'Mocchi') === null && Q.beatQuestAwaken(p0, mats, '__proto__') === null);
  const r1 = Q.beatQuestAwaken(p0, mats, 'Mocchi');
  ok('覚醒: 段が1つ上がり、素材だけ減る(かけら・進化の石・経験値・技・ほかの子はそのまま)', r1 && r1.aw === 1 && r1.party.awake.Mocchi === 1 && r1.party.members[0].aw === 1 && !('aw' in r1.party.members[1]) && r1.mats.soul === 10 - A.cost[0].soul && r1.mats.keeper === 5 - A.cost[0].keeper && r1.mats.shard === 9 && r1.mats.stone === 1 && r1.party.members[0].exp === need50 && r1.party.techs.Mocchi[0] === 'a' && p0.members[0].aw === undefined);
  ok('覚醒: 覚醒した直後は Lv が2段目(Lv50)に届かないので続けてはできない・Lv は変わらない', Q.beatQuestAwakenCheck(r1.party, r1.mats, 'Mocchi').why === 'lv' && Q.beatQuestAwakenCheck(r1.party, r1.mats, 'Mocchi').need === 50 && Q.beatQuestMemberStats(r1.party.members[0]).lv === 30);
  const top = Q.beatQuestNormalizeParty({ ...old, members: [{ sp: 'Mocchi', exp: 1e9 }, old.members[1], old.members[2]], awake: { Mocchi: 2 } });
  ok('覚醒: いちばん上の段はもう覚醒できない・Lv は上限なしのまま', Q.beatQuestAwakenCheck(top, { soul: 99, keeper: 99 }, 'Mocchi').why === 'max' && Q.beatQuestAwaken(top, { soul: 99, keeper: 99 }, 'Mocchi') === null && Q.beatQuestMemberStats(top.members[0]).lv > 100);
  const bad = Q.beatQuestNormalizeParty({ ...old, members: [{ sp: 'Mocchi', exp: 5, aw: 2 }, old.members[1], old.members[2]], awake: { Mocchi: 'x', Tiger: 7, Pixie: -3, nobody: 2, 'm:ok-1': 1.9 } });
  ok('覚醒: 壊れた値は整える(字・負は 0・大きすぎは上の段まで・知らない名前は捨てる・隊員の aw は表から作り直す)', !('aw' in bad.members[0]) && bad.members[1].aw === 2 && bad.awake.Tiger === 2 && !('Mocchi' in bad.awake) && !('Pixie' in bad.awake) && !('nobody' in bad.awake) && bad.awake['m:ok-1'] === 1);
  const sw = Q.beatQuestNormalizeParty({ ...r1.party, members: [{ sp: Object.keys(Q.BEAT_QUEST_SPECIES).find((k) => !['Mocchi', 'Tiger', 'Pixie'].includes(k)), exp: 0 }, r1.party.members[1], r1.party.members[2]] });
  ok('覚醒: 並びから外しても段は残る(しまい場所ごと)', sw.awake.Mocchi === 1 && !('aw' in sw.members[0]));
}

// 戦いの組み立て
const notes = Array.from({ length: 400 }, (_, i) => ({ type: 'TAP', timeMs: 2000 + i * 300, subLane: (i % 6) * 2, subLaneWidth: 2 }));
const party = Q.beatQuestNormalizeParty(null);
const boss = Q.BEAT_QUEST_BOSSES[0];
const cfg = Q.beatQuestBattleConfig({ party, boss, chart: { notes }, difficultyId: 'HARD' });
ok('守るノーツの時間がある(曲の頭の15秒より後)', cfg.guards.length >= 3 && cfg.guards[0].a >= 2000 + 15000, `${cfg.guards.length}か所`);
ok('守るノーツの時間は重ならず、短い', cfg.guards.every((g, i) => g.b - g.a <= 4000 && (i === 0 || g.a >= cfg.guards[i - 1].b)));
ok('本気は曲の後半から', cfg.rageAt > notes[200].timeMs);

// 判定で戦いが進む
const live = Q.beatQuestLiveStart(cfg);
const outside = notes.find((n) => !cfg.guards.some((g) => n.timeMs >= g.a && n.timeMs < g.b) && n.timeMs < cfg.guards[0].a);
let life = Q.beatQuestOnJudge(cfg, live, outside, 'EXCELLENT', outside.timeMs);
ok('攻撃の外で叩くとボスの体力が減り、パーティは減らない', live.bossHp < cfg.bossMax && live.partyHp === cfg.partyMax && life === 1000);
const hp1 = live.bossHp;
Q.beatQuestOnJudge(cfg, live, outside, 'MISS', outside.timeMs);
ok('攻撃の外で落とすと、コンボが切れ、小さな傷', live.combo === 0 && live.partyHp === cfg.partyMax - cfg.chipHit && live.bossHp === hp1);
const g0 = cfg.guards[0];
const inGuard = notes.find((n) => n.timeMs >= g0.a && n.timeMs < g0.b);
const php = live.partyHp, bhp = live.bossHp;
Q.beatQuestOnJudge(cfg, live, inGuard, 'GREAT', inGuard.timeMs);
ok('守るノーツを叩くと防ぐ(攻撃にならない・傷もない)', live.guarded === 1 && live.partyHp === php && live.bossHp === bhp);
life = Q.beatQuestOnJudge(cfg, live, inGuard, 'MISS', inGuard.timeMs);
ok('守るノーツを落とすと傷(ライフはパーティの体力の割合)', live.guardMissed === 1 && live.partyHp === php - cfg.bossHit && life === Math.round((live.partyHp / cfg.partyMax) * 1000));
ok('コンボの倍率は ×1.0 → 60コンボで ×2.5 が上限', Q.beatQuestComboMul(0) === 1 && Q.beatQuestComboMul(60) === 2.5 && Q.beatQuestComboMul(200) === 2.5);
// 必殺: ゲージが満ちると出る
const live2 = Q.beatQuestLiveStart(cfg);
const left = notes.filter((n) => n.subLane <= 2 && !cfg.guards.some((g) => n.timeMs >= g.a && n.timeMs < g.b));
for (let k = 0; k < 40 && k < left.length; k++) Q.beatQuestOnJudge(cfg, live2, left[k], 'EXCELLENT', left[k].timeMs);
ok('左の子のゲージが満ちると必殺が出る(モッチー = 大きな一撃)', live2.skills >= 1 && live2.fx.some((f) => f.k === 'skill' && f.kind === 'blast'), `必殺${live2.skills}回`);
// 撃破と結果
const live3 = Q.beatQuestLiveStart(cfg);
for (const n of notes) Q.beatQuestOnJudge(cfg, live3, n, 'MARVELOUS', n.timeMs);
const sum = Q.beatQuestSummarize(cfg, live3, { cleared: true });
ok('全部 MARVELOUS で叩けば倒せる(ボスの体力は叩いて届く数)', live3.bossHp <= 0 && sum.won === true, `与えた ${sum.dealt} / ${cfg.bossMax}`);
const live4 = Q.beatQuestLiveStart(cfg);
for (const n of notes.slice(0, 60)) Q.beatQuestOnJudge(cfg, live4, n, 'GOOD', n.timeMs);
const sum4 = Q.beatQuestSummarize(cfg, live4, { cleared: true });
ok('GOOD ばかりでは倒せない(腕前の手応え)', live4.bossHp > 0 && sum4.won === false);
ok('経験値は叩いた数から(途中でやめた戦いはそこまで)', sum4.exp.every((x) => x === Math.round(60 * 0.4)) && sum.exp[0] > sum4.exp[0]);
ok('倒した後も追い討ちでダメージが伸びる(ランキングの物差し)', sum.dealt > cfg.bossMax, `${sum.dealt} > ${cfg.bossMax}`);
ok('体力が0のまま終えたら倒していない扱い(演奏の失敗)', Q.beatQuestSummarize(cfg, live3, { cleared: false }).won === false);

// 差し込み口
const play = read('monster-hero/src/parts/30-rhythm-play.jsx');
ok('演奏は dungeon.quest があるときだけ戦いを進める', /if\(!tutorial&&!calibrating&&dungeonRef\.current&&dungeonRef\.current\.quest&&typeof beatQuestOnJudge==='function'\)/.test(play));
ok('戦いの絵は dungeon.quest があるときだけ出す', /\{dungeon&&dungeon\.quest&&!tutorial&&!calibrating&&typeof BeatQuestPlayFx==='function'&&<BeatQuestPlayFx /.test(play));
const app = read('monster-hero/src/parts/60-app.jsx');
ok('クエストの演奏は自己ベスト・全国ランキングの前で抜ける', (() => { const i = app.indexOf("if(rhythmPlay.from==='quest'){"); const j = app.indexOf('saveRhythmBestRecord(rhythmBestRecords'); return i > 0 && (j < 0 || i < j) && app.slice(i, i + 900).includes('return;'); })());
ok('演奏の口へ渡すのはダンジョンとクエストのときだけ', app.includes("<RhythmTapTest dungeon={rhythmPlay.from==='dungeon'||rhythmPlay.from==='quest'?rhythmPlay.dungeon||null:null}"));
ok('入口まとめはダンジョンが開いていて、見る印の端末だけ', app.includes("onHub:(typeof rhythmDungeonOpen==='function'&&rhythmDungeonOpen()&&typeof beatQuestOpen==='function'&&beatQuestOpen())?()=>setGameState('RHYTHM_HUB'):null,"));
const multi = read('monster-hero/src/parts/77-screen-rhythm-multi.jsx');
// 社長 12/15 選択「今の本番もまとめる」(台帳 r1213-001 追記53 の続き): 印の無い端末も「ダンジョン」1枚(無限回廊は段の「無限」から)
ok('印の無い端末は「ダンジョン」1枚(RhythmDungeonModeTiles one)', multi.includes(": ms.multi && ms.onDungeon && typeof RhythmDungeonModeTiles === 'function' && <RhythmDungeonModeTiles one onDungeon={ms.onDungeon} onEndless={ms.onEndless} bestRecords={ms.bestRecords} />}") && multi.includes('ms.onHub && typeof RhythmBeatHubTile'));
const screen = read('monster-hero/src/parts/80-screen-rhythm-quest.jsx');
const sKeys = [...screen.matchAll(/'(mh_[a-z0-9_]+)'/g)].map((m) => m[1]);
ok('画面の部品も既存の mh_* を直接書かない(出てくるのは新しい見る印・新しい保存の確定の印・酒場の名簿と入れ替えの印と、読むだけの育てたマスモン・ブリーダーの名前・物語の進み具合・ランキング用の記録・遊び方の案内の新しいキー)', sKeys.every((k) => k === 'mh_beat_quest_preview_proto' || k === 'mh_beat_quest_open_tx_v2' || k === 'mh_masu_mons' || k === 'mh_breeder_name' || k === 'mh_beat_quest_open_story_v2' || k === 'mh_beat_quest_rank_v1' || k === 'mh_beat_quest_open_tutorial_v2' || k === 'mh_beat_quest_open_train_daily_v1' || k === 'mh_beat_quest_open_train_intro_v1' || k === 'mh_beat_quest_open_tavern_v2' || k === 'mh_beat_quest_open_tavern_tx_v2'), sKeys.join(','));
ok('酒場の新しいキー2つ(名簿・入れ替えの印)は _v2 の新しいキーで、本編のマスモン(mh_masu_mons)へは書かない', /const BEAT_QUEST_TAVERN_KEY = 'mh_beat_quest_open_tavern_v2';/.test(screen) && /const BEAT_QUEST_TAVERN_TX_KEY = 'mh_beat_quest_open_tavern_tx_v2';/.test(screen) && !/(storeSet|\.set)\(\s*['"]mh_masu_mons/.test(screen));
ok('ブリーダーの名前(mh_breeder_name)は読むだけ(ランキングに出す名前)', !/storeSet\(\s*'mh_breeder_name'/.test(screen));
ok('結果の画面: 舞台・経験値の欄と戦利品の見比べは戦いに出た隊だけ(3体そろうまで、まだ仲間でない子を出さない)', /const \[fought\] = React\.useState\(\(\) => beatQuestFieldParty\(st\.party, st\.starter\)\.members\)/.test(screen) && /<BeatQuestLoot /.test(screen) && /const beatQuestLootFits = [\s\S]{0,200}?base = beatQuestForceRows\(st, equip\);[\s\S]{0,200}?return base\.filter\(/.test(read('monster-hero/src/parts/39-beat-quest-loot.jsx')) && /const beatQuestForceRows = [\s\S]{0,120}?const field = beatQuestFieldParty\([\s\S]{0,260}?return field\.members\.map\(/.test(read('monster-hero/src/parts/39-beat-quest-force-ui.jsx'))); // 動く形は beat-quest-loot-record-check.js の最後で見る
ok('育てたマスモン(mh_masu_mons)は読むだけ(storeGet だけ・storeSet しない)', !/storeSet\(\s*'mh_masu_mons'/.test(screen) && /storeGet\('mh_masu_mons'/.test(screen));

// ④ ランキング(設計 r1211-039: 今週のボスへの4ラウンドの合計ダメージ・深層の最深到達階)
{
  const sql = read('supabase/migrations/202612120001_beat_quest_rank.sql');
  ok('ランキング: 表は新しく足すだけ(if not exists・既存の表を変えない・drop しない)', /create table if not exists public\.beat_quest_scores/.test(sql) && /create table if not exists public\.beat_quest_rank_usage/.test(sql) && !/drop table|truncate|delete from/i.test(sql) && !/alter table public\.(?!beat_quest_)/i.test(sql));
  ok('ランキング: 端末は表に直接書けない(RLS・revoke)。書くのは鍵を確かめる関数だけ', /enable row level security/.test(sql) && /revoke all on public\.beat_quest_scores\s+from anon, authenticated/.test(sql) && /masmon_pvp_owner_check\(p_owner, p_key\)/.test(sql) && /security definer/.test(sql));
  ok('ランキング: 週はサーバが決める(月曜4:00 JST)・上限と回数の制限がある', /date_trunc\('week', \(now\(\) at time zone 'Asia\/Tokyo'\) - interval '4 hours'\)/.test(sql) && /over_cap/.test(sql) && /'busy'/.test(sql));
  const sb = read('monster-hero/src/parts/26-supabase.jsx');
  ok('ランキング: 書く関数は検査のブラウザから本物へ届かない一覧に入っている', /SB_WRITE_RPCS[\s\S]*'beat_quest_rank_put'/.test(sb));
  ok('ランキング: 公開の印で送る(印が偽なら送らない形のまま)', /const beatQuestRankOn = \(\) => !\(typeof BEAT_QUEST_TRIAL !== 'undefined' && BEAT_QUEST_TRIAL\) && typeof BEAT_QUEST_RELEASE !== 'undefined' && BEAT_QUEST_RELEASE === true;/.test(screen) && /if \(!beatQuestRankOn\(\)\) return \{ ok: false, reason: 'off' \};/.test(screen) && /^const BEAT_QUEST_TRIAL = true;/m.test(src));
  ok('ランキング: 送るのはランキング用の記録(新しいキー)を更新したときだけ', /if \(st\.last && st\.last\.rankNew && st\.battle && st\.battle\.over/.test(screen) && /const BEAT_QUEST_RANK_KEY = 'mh_beat_quest_rank_v1';/.test(screen));
  // 指摘3: 段・敵・週は始めたときに固定し、終わりに照合する。決まった段(HARD)だけ
  // 2026-12-13 r1213-001 追記14 案A: どの段も1つの表・点は段の倍率つき(HARD ×1)
  ok('ランキング: 点はダメージ × 段の倍率(HARD ×1・5段)・始めた段と戦った段が同じ遠征だけ', /const BEAT_QUEST_RANK_MUL = Object\.freeze\(\[0, 0\.6, 1, 1\.3, 1\.6, 2\]\);/.test(screen) && /best: score,/.test(screen) && /battle\.tier !== cond\.tier/.test(screen));
  ok('ランキング: 遠征を始めたときに段・敵・週を run.cond に固定する', /battle\.run = \{ \.\.\.battle\.run, cond: beatQuestRankCond\(tier, boss, now\) \}/.test(screen));
  ok('ランキング: 終わりは始めたときの条件で照合する(週・敵を引き直さない)', /beatQuestRankOn\(\) && beatQuestRankCondOk\(cond, battle\)/.test(screen) && !/bossId: beatQuestTurnWeeklyBoss\(\)\.id/.test(screen) && /period: r\.week/.test(screen));
  // 指摘9: 送れなかった記録は開いたときに一度だけ送り直す
  ok('ランキング: 送れなかった記録は開いたときに一度だけ送り直す', /beatQuestRankRetryOnce/.test(screen) && /let beatQuestRankRetried = false;/.test(screen) && /beatQuestRankRetried = true;/.test(screen));
  const sql2 = read('supabase/migrations/202612120002_beat_quest_rank_period.sql');
  ok('ランキング: 始めた週(period)を受ける関数は差し替えだけ(表に触らない)・先週は1時間以内だけ・それ以外は late', /create or replace function public\.beat_quest_rank_put/.test(sql2) && !/create table|alter table|drop |truncate|delete from/i.test(sql2) && /interval '1 hour'/.test(sql2) && /'late'/.test(sql2));
}

console.log(ng ? `\nNG ${ng} 件` : '\nすべて OK');
process.exit(ng ? 1 : 0);

