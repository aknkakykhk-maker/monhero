#!/usr/bin/env node
// ビートクエスト(monster-hero/src/parts/39-beat-quest.jsx・2026-12-11 段1・r1211-022)の計算と、差し込み口を確かめる。
//   node tools/mode/beat-quest-check.js
// 見ること: 公開の印は偽で見る印の端末だけ / 保存は新しいキーだけ(壊れた値でも既定へ)/ 6レーンを3体で分ける /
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
vm.runInContext(`${src}\n${read('monster-hero/src/parts/80-screen-rhythm-quest.jsx').split('\n').filter((l) => /^const (BEAT_QUEST_PREVIEW_KEY|beatQuestPreviewOn|beatQuestOpen) /.test(l)).join('\n')}\nthis.Q={BEAT_QUEST_RELEASE,BEAT_QUEST_PARTY_KEY,BEAT_QUEST_BEST_KEY,BEAT_QUEST_SPECIES,BEAT_QUEST_BOSSES,BEAT_QUEST_DEFAULT_PARTY,beatQuestOpen,beatQuestNormalizeParty,beatQuestNormalizeBest,beatQuestWeeklyBoss,beatQuestWeekKey,beatQuestLevelOf,beatQuestSlotOfNote,beatQuestGuardWindows,beatQuestBattleConfig,beatQuestLiveStart,beatQuestOnJudge,beatQuestSummarize,beatQuestComboMul};this.Q2={beatQuestMemberStats,beatQuestMemberKey,beatQuestArtsAt,beatQuestSpeciesOf};this.Q3={BEAT_QUEST_GEAR_BASES,BEAT_QUEST_GEAR_BY_ID,BEAT_QUEST_GEAR_KEY,BEAT_QUEST_LOADOUT_KEY,beatQuestNormalizeGear,beatQuestNormalizeLoadout,beatQuestGearFx,beatQuestDropChoices,beatQuestGearMul};`, ctx);
const Q = ctx.Q;

// 公開の印・見る印
ok('公開の印は偽(段1は見る印の端末だけ)', Q.BEAT_QUEST_RELEASE === false);
ok('見る印が無ければ開かない', Q.beatQuestOpen() === false);
store.mh_beat_quest_preview_proto = '1';
ok('見る印が入ると開く', Q.beatQuestOpen() === true);

// 保存は新しいキーだけ
ok('保存のキーは mh_beat_quest_*_v1(新しいキー)', Q.BEAT_QUEST_PARTY_KEY === 'mh_beat_quest_party_v1' && Q.BEAT_QUEST_BEST_KEY === 'mh_beat_quest_best_v1');
const keys = [...src.matchAll(/'(mh_[a-z0-9_]+)'/g)].map((m) => m[1]);
ok('既存の mh_* のキーを書かない(この部品に出てくるキーは新しい物だけ)', keys.every((k) => k.startsWith('mh_beat_quest_')), keys.join(','));
ok('装備のキーも新しいキー', ctx.Q3.BEAT_QUEST_GEAR_KEY === 'mh_beat_quest_gear_v1' && ctx.Q3.BEAT_QUEST_LOADOUT_KEY === 'mh_beat_quest_loadout_v1');
ok('キー名に dex・zukan を入れない(図鑑の検査と取り違えない)', keys.every((k) => !/dex|zukan/.test(k)));

// 保存の形を整える
const p0 = Q.beatQuestNormalizeParty(null);
ok('隊員が無ければ既定の3体(モッチー・ライガー・ピクシー)・経験値0', p0.members.length === 3 && p0.members.map((m) => m.sp).join() === Q.BEAT_QUEST_DEFAULT_PARTY.join() && p0.members.every((m) => m.exp === 0));
const p1 = Q.beatQuestNormalizeParty({ members: [{ sp: 'Nope', exp: 'x' }, { sp: 'Golem', exp: -5 }, 3, { sp: 'Ham', exp: 9 }], bank: { Golem: 12, Nope: 4, Ham: 'a' } });
ok('壊れた隊員は既定へ・知らない種族は戻す・経験値は0以上の整数・3体まで', p1.members.length === 3 && p1.members[0].sp === 'Mocchi' && p1.members[1].sp === 'Golem' && p1.members[1].exp === 0 && p1.members[2].sp === 'Pixie' && p1.bank.Golem === 12 && !('Nope' in p1.bank) && !('Ham' in p1.bank));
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
ok('レベルは経験値で上がり、上限は50', Q.beatQuestLevelOf(200).lv > 1 && Q.beatQuestLevelOf(1e9).lv === 50);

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
ok('印の無い端末は今の2枚(RhythmDungeonModeTiles)のまま', multi.includes(": ms.multi && ms.onDungeon && typeof RhythmDungeonModeTiles === 'function' && <RhythmDungeonModeTiles onDungeon={ms.onDungeon} onEndless={ms.onEndless} />}") && multi.includes('ms.onHub && typeof RhythmBeatHubTile'));
const screen = read('monster-hero/src/parts/80-screen-rhythm-quest.jsx');
const sKeys = [...screen.matchAll(/'(mh_[a-z0-9_]+)'/g)].map((m) => m[1]);
ok('画面の部品に出てくる既存のキーは、マスモン一覧(読むだけ)と見る印だけ', sKeys.every((k) => k === 'mh_beat_quest_preview_proto' || k === 'mh_masu_mons'), sKeys.join(','));
ok('マスモン一覧は読むだけ(storeSet で書かない)', !/storeSet\(\s*'mh_masu_mons'/.test(screen) && /storeGet\('mh_masu_mons', \[\]\)/.test(screen));

// 段2: 育てたマスモンを連れてくる(見た目と名前だけ)・技
const p2 = Q.beatQuestNormalizeParty({ members: [{ sp: 'Mocchi', exp: 10, from: 'abc-1', name: '  もちお  ', colors: ['#ff0000', 3, 'x'.repeat(40)] }, { sp: 'Tiger', from: 'bad id!' }, { sp: 'Pixie' }], bank: { 'm:abc-1': 30, 'm:bad id': 5, Pixie: 7 } });
ok('連れてきた子は 種族・名前・染めた色(部位の並びは詰めない)・元の id だけを持つ(壊れた値は落とす)', p2.members[0].from === 'abc-1' && p2.members[0].name === 'もちお' && p2.members[0].colors.length === 3 && p2.members[0].colors[0] === '#ff0000' && p2.members[0].colors[1] === null && !('from' in p2.members[1]) && p2.bank['m:abc-1'] === 30 && !('m:bad id' in p2.bank) && p2.bank.Pixie === 7);
const st2 = ctx.Q2.beatQuestMemberStats({ sp: 'Mocchi', exp: 0, from: 'abc-1', name: 'もちお' });
ok('連れてきた子も強さは Lv.1 から(育てた能力値は使わない)', st2.lv === 1 && st2.atk === Q.BEAT_QUEST_SPECIES.Mocchi.atk && st2.name === 'もちお');
ok('経験値のしまい場所は、連れてきた子は「m:元の id」・種族の子は種族', ctx.Q2.beatQuestMemberKey({ sp: 'Mocchi', from: 'abc-1' }) === 'm:abc-1' && ctx.Q2.beatQuestMemberKey({ sp: 'Mocchi' }) === 'Mocchi');
ok('技は Lv.5・15・30 で覚える', ctx.Q2.beatQuestArtsAt(4).length === 0 && ctx.Q2.beatQuestArtsAt(5).join() === 'rally' && ctx.Q2.beatQuestArtsAt(30).length === 3);
{
  const cfgA = Q.beatQuestBattleConfig({ party, boss, chart: { notes }, difficultyId: 'HARD' });
  cfgA.members = cfgA.members.map((m) => ({ ...m, arts: ['counter'] }));
  const lv = Q.beatQuestLiveStart(cfgA); const g = cfgA.guards[0]; const n = notes.find((x) => x.timeMs >= g.a && x.timeMs < g.b);
  Q.beatQuestOnJudge(cfgA, lv, n, 'GREAT', n.timeMs);
  ok('技「かえし」: 守るノーツを叩くと小さく反撃', lv.guarded === 1 && lv.bossHp < cfgA.bossMax);
}


// 段3: 装備
{
  const Q3 = ctx.Q3;
  ok('装備の元の絵が有る', Q3.BEAT_QUEST_GEAR_BASES.every((b) => fs.existsSync(path.join(root, 'monster-hero', b.art))), Q3.BEAT_QUEST_GEAR_BASES.filter((b) => !fs.existsSync(path.join(root, 'monster-hero', b.art))).map((b) => b.id).join(','));
  ok('数字だけの装備は「ふつう」だけ(めずらしい以上は必ず引き換えがある)', Q3.BEAT_QUEST_GEAR_BASES.every((b) => b.rarity === 'N' || (b.cost && b.cost.length > 0)));
  const g = Q3.beatQuestNormalizeGear({ items: [{ uid: 'a1', base: 'twin_bell' }, { uid: 'a1', base: 'gamble_ring' }, { uid: 'bad uid!', base: 'twin_bell' }, { uid: 'a2', base: 'nope' }, { uid: 'a3', base: 'heavy_shield', rarity: 'L' }] });
  ok('持ち物を整える(同じ uid・壊れた uid・知らない元は落とす・レア度は元のまま)', g.items.length === 2 && g.items[1].rarity === 'R');
  const lo = Q3.beatQuestNormalizeLoadout({ Mocchi: { weapon: 'a1', charm: 'a1' }, Tiger: { weapon: 'a1' }, 'm:x1': { charm: 'a3', deco: 'zz' }, 'bad key': { weapon: 'a1' } }, g);
  ok('付け方を整える(枠の違う物・2体に同じ物・持っていない物は外す)', lo.Mocchi.weapon === 'a1' && !lo.Mocchi.charm && !lo.Tiger && lo['m:x1'].charm === 'a3' && !lo['m:x1'].deco && !lo['bad key']);
  const fx = Q3.beatQuestGearFx(lo, g, 'Mocchi');
  ok('付けた装備の効き目が取れる', fx.outer === 1.5 && fx.inner === 0);
  const tap = (sub, type = 'TAP') => ({ type, subLane: sub, subLaneWidth: 2 });
  ok('二刀の鈴: 外側のレーン ×1.5・内側 0・中のレーンでは効かない', Q3.beatQuestGearMul({ outer: 1.5, inner: 0 }, tap(0), 'EXCELLENT', 0, null) === 1.5 && Q3.beatQuestGearMul({ outer: 1.5, inner: 0 }, tap(2), 'EXCELLENT', 0, null) === 0 && Q3.beatQuestGearMul({ outer: 1.5, inner: 0 }, tap(4), 'EXCELLENT', 1, null) === 1);
  ok('賭けの指輪: EXCELLENT 以上だけ ×1.6・GREAT は 0', Q3.beatQuestGearMul({ gamble: 1.6 }, tap(0), 'MARVELOUS', 0, null) === 1.6 && Q3.beatQuestGearMul({ gamble: 1.6 }, tap(0), 'GREAT', 0, null) === 0);
  const sk = { lane: -1, n: 0 }; [0, 0, 0].forEach(() => Q3.beatQuestGearMul({ streak: 1 }, tap(0), 'GREAT', 0, sk)); const up = Q3.beatQuestGearMul({ streak: 1 }, tap(0), 'GREAT', 0, sk); const back = Q3.beatQuestGearMul({ streak: 1 }, tap(2), 'GREAT', 0, sk);
  ok('連打の手甲: 同じレーンを続けると上がり、別のレーンで戻る', up > 1.1 && back === 1);
  const cfgG = Q.beatQuestBattleConfig({ party, boss, chart: { notes }, difficultyId: 'HARD', gearFx: [{ atk: -0.2, guardHurt: 0.5 }, { curse: 1, drop: 1 }, {}] });
  const cfg0 = Q.beatQuestBattleConfig({ party, boss, chart: { notes }, difficultyId: 'HARD' });
  ok('重い盾: 攻撃 −20%', cfgG.members[0].atk < cfg0.members[0].atk);
  ok('呪いの仮面: 守るノーツの時間が長く、落とし物が1つ増える', cfgG.guards[0].b - cfgG.guards[0].a > cfg0.guards[0].b - cfg0.guards[0].a && cfgG.drop === 1);
  let i = 0; const rnd = () => [0.01, 0.5, 0.99, 0.3, 0.7, 0.2][i++ % 6];
  const d = Q3.beatQuestDropChoices(false, 0, rnd), d2 = Q3.beatQuestDropChoices(true, 1, rnd);
  ok('落とし物の候補は3つ(仮面で4つ)・同じ物は並べない', d.length === 3 && new Set(d).size === 3 && d2.length === 4 && new Set(d2).size === 4);
}

console.log(ng ? `\nNG ${ng} 件` : '\nすべて OK');
process.exit(ng ? 1 : 0);
