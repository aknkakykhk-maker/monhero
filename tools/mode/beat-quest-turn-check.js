#!/usr/bin/env node
// ビートクエストのターン制(monster-hero/src/parts/39-beat-quest-turn.jsx・T1・r1211-026)を確かめる。
//   node tools/mode/beat-quest-turn-check.js
// 見ること: 技の短い譜面の作り手が、全527技 × 段1〜3 × ボスの曲3つで決まりを守る(同時は2つまで・同時は左右に分ける・
//   同じ側の押し始めは 90ms 以上・長押しの間はその側に置かない・区間の中に収まる・同じ技はいつも同じ譜面)/
//   素早さ順(敵も含む)/ 成績 → ダメージ・防ぐ / 全体の技と1体の技 / 勝ち負け / 演奏画面と本体の口 / 保存しない
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let ng = 0;
const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note ? ` (${note})` : ''}`); };

const ctx = { Math, Object, Array, JSON, String, Number, Set, RHYTHM_LANE_COUNT: 6,
  ALL_PLAYER_MONSTERS: { Mocchi: { baseGuts: 140 }, Tiger: { baseGuts: 110 }, Pixie: { baseGuts: 170 }, Kyubi: { baseGuts: 150 } },
  beatQuestMemberStats: (m) => ({ sp: m.sp, lv: 1, atk: 14, hp: 100 }) };
vm.createContext(ctx);
const src = read('monster-hero/src/parts/39-beat-quest-turn.jsx');
vm.runInContext(`${read('monster-hero/data/assistant-masmon-techs.js')}\n${src}\nthis.T=ASSISTANT_MASMON_TECHS;this.Q={BEAT_QUEST_SONG_GRID,BEAT_QUEST_TURN_BOSSES,beatQuestTechChart,beatQuestTechSection,beatQuestAutoTechs,beatQuestTurnStart,beatQuestTurnOrder,beatQuestTurnApply,beatQuestTurnNow,beatQuestRateOf,beatQuestTechTarget,beatQuestFoeTechNow,beatQuestTechStars,BEAT_QUEST_MUSIC_TECHS,beatQuestTechsOf,beatQuestMonOf,BEAT_QUEST_RUN_KINDS,beatQuestRunPlan,beatQuestRunStart,beatQuestRunSettle,beatQuestRunNext,beatQuestRunSecondKind,BEAT_QUEST_MINION_SONGS,beatQuestPerfOf,beatQuestTechCost,BEAT_QUEST_REST_ID,beatQuestLoadout,beatQuestShortChart,BEAT_QUEST_GUTS_MAX,beatQuestTechById,BEAT_QUEST_GEAR_BASES,BEAT_QUEST_GEAR_BY_ID,BEAT_QUEST_GEAR_KEY,BEAT_QUEST_LOADOUT_KEY,beatQuestNormalizeGear,beatQuestNormalizeLoadout,beatQuestGearFx,beatQuestGearPerf,beatQuestDropChoices,beatQuestRng,BEAT_QUEST_MINION_SONG_BY_SP};`, ctx);
const Q = ctx.Q;
const all = [...Object.values(ctx.T.species).flat(), ...Object.values(Q.BEAT_QUEST_MUSIC_TECHS).flat()];
ok('技表の技は500本を超える(30種)+音楽の技', all.length >= 500 && Object.keys(ctx.T.species).length === 30, `${all.length}本`);
ok('音楽の技(ジャック・パンドラ)は技表と id がかぶらない', Object.values(Q.BEAT_QUEST_MUSIC_TECHS).flat().every((t) => /^bq-/.test(t.id)) && new Set(all.map((t) => t.id)).size === new Set(all.map((t) => t.id)).size);
ok('ジャックは音楽の技だけで4つ以上の技を覚えられる・パンドラは技表の技に音楽の技が足される', Q.beatQuestTechsOf('Jack').length >= 4 && Q.beatQuestTechsOf('Pandora').length === ctx.T.species.Pandora.length + Q.BEAT_QUEST_MUSIC_TECHS.Pandora.length);
ok('音楽の技の名前は札に1行で入る9字まで', Object.values(Q.BEAT_QUEST_MUSIC_TECHS).flat().every((t) => [...t.name].length <= 9));
ok('ジャックの名前と絵がある(味方モンスターの表にいない子)', !!(Q.beatQuestMonOf('Jack') && Q.beatQuestMonOf('Jack').imgUrl && fs.existsSync(path.join(root, 'monster-hero', Q.beatQuestMonOf('Jack').faceIconUrl))));

// 作り手の決まり
let bad = { few: 0, three: 0, sameSide: 0, near: 0, hold: 0, out: 0 }; let total = 0;
for (const t of all) for (const tier of [1, 2, 3]) for (const song of Object.keys(Q.BEAT_QUEST_SONG_GRID)) for (const foe of [false, true]) {
  const ch = Q.beatQuestTechChart(t, song, tier, foe); const n = ch.notes; total++;
  if (n.length < 4) bad.few++;
  for (let i = 0; i < n.length; i++) {
    const a = n[i];
    if (a.timeMs < ch.section.startMs || (a.endTimeMs || a.timeMs) > ch.section.endMs) bad.out++;
    const same = n.filter((b) => Math.abs(b.timeMs - a.timeMs) < 30);
    if (same.length > 2) bad.three++;
    if (same.length === 2 && (same[0].lane < 3) === (same[1].lane < 3)) bad.sameSide++;
    for (let j = i + 1; j < n.length && n[j].timeMs - a.timeMs < 90; j++) if (n[j].timeMs - a.timeMs >= 30 && (a.lane < 3) === (n[j].lane < 3)) bad.near++;
    if (a.type === 'HOLD') for (const b of n) if (b !== a && (b.lane < 3) === (a.lane < 3) && b.timeMs > a.timeMs - 30 && b.timeMs < a.endTimeMs + 40) bad.hold++;
  }
}
ok('どの技の譜面もノーツが4つ以上', bad.few === 0, `${total}本中 ${bad.few}`);
ok('同じ時刻のノーツは2つまで', bad.three === 0, String(bad.three));
ok('同じ時刻の2つは左右の手に分ける', bad.sameSide === 0, String(bad.sameSide));
ok('同じ側の押し始めは 90ms 以上あける(手の決まり)', bad.near === 0, String(bad.near));
ok('長押しの間は、その側にノーツを置かない', bad.hold === 0, String(bad.hold));
ok('ノーツは技の区間(曲の決まった区間)の中', bad.out === 0, String(bad.out));
const t0 = all[0];
ok('同じ技・同じ段・同じ曲はいつも同じ譜面(覚えて上手くなれる)', JSON.stringify(Q.beatQuestTechChart(t0, 'sheriruth', 2, false).notes) === JSON.stringify(Q.beatQuestTechChart(t0, 'sheriruth', 2, false).notes));
ok('技ごとに譜面が違う', JSON.stringify(Q.beatQuestTechChart(all[0], 'sheriruth', 2, false).notes) !== JSON.stringify(Q.beatQuestTechChart(all[5], 'sheriruth', 2, false).notes));
const sec = Q.beatQuestTechSection(t0, 'sheriruth');
ok('区間は約6秒(2小節以上)', sec.endMs - sec.startMs >= 5000 && sec.endMs - sec.startMs <= 8000, `${Math.round(sec.endMs - sec.startMs)}ms`);
const dens = (tier) => all.reduce((s, t) => s + Q.beatQuestTechChart(t, 'sheriruth', tier, false).notes.length, 0);
ok('段が上がるとノーツが増える(難しさは段で上げる)', dens(1) < dens(2) && dens(2) < dens(3));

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
ok('敵の番: 成績 100% なら傷なし・0% なら傷', sumHp(f1) === sumHp(sf) && sumHp(f0) < sumHp(sf));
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
ok('演奏画面: ターン制のときだけ、ボスの曲の区間から鳴らす', play.includes("if(dungeonRef.current&&dungeonRef.current.quest&&dungeonRef.current.quest.turn&&Number(dungeonRef.current.quest.atMs)>0&&typeof audio.seek==='function')"));
ok('演奏画面: ターン制のときだけ、曲名の幕を出さない', play.includes("const introMs=tutorial||calibrating||(dungeon&&dungeon.quest&&dungeon.quest.turn)?0:"));
ok('演奏画面: ターン制のときだけ、終えたらすぐ戻る', play.includes("useEffect(()=>{if(!(dungeon&&dungeon.quest&&dungeon.quest.turn))return;"));
const app = read('monster-hero/src/parts/60-app.jsx');
ok('本体: ターン制の番は、ビートランク・ミッション・記録に入れずに戦いを進めるだけ', /if\(rhythmPlay\.dungeon&&rhythmPlay\.dungeon\.quest&&rhythmPlay\.dungeon\.quest\.turn\)\{if\(typeof beatQuestTurnDone==='function'\)await beatQuestTurnDone\(result,rhythmPlay\.dungeon\.quest\);return;\}/.test(app));
ok('計算の部品は保存に触れない', !/storeSet|storeGet|localStorage/.test(src));

// 遠征(3戦・r1211-022 Q4)
{
  const party = { members: [{ sp: 'Mocchi', exp: 0 }, { sp: 'Tiger', exp: 0 }, { sp: 'Pixie', exp: 0 }] };
  const boss = Q.BEAT_QUEST_TURN_BOSSES[0];
  const plan = Q.beatQuestRunPlan({ party, boss, seed: 7 });
  ok('遠征は3戦: 手下 → 手下かエリートかミミック → 今週のボス', plan.length === 3 && plan[0].kind === 'minion' && ['minion', 'elite', 'mimic'].includes(plan[1].kind) && plan[2].kind === 'boss' && plan[2].id === boss.id, plan.map((f) => f.kind).join('→'));
  ok('手下はボスともパーティの子とも違う種族で、1戦目と2戦目もかぶらない', plan[0].sp !== boss.sp && plan[1].sp !== boss.sp && plan[0].sp !== plan[1].sp && !party.members.some((m) => m.sp === plan[0].sp || m.sp === plan[1].sp));
  ok('曲: 手下戦はゲームにある戦いの曲(r1211-035)・ボス戦はボスの曲', plan.slice(0, 2).every((f) => Q.BEAT_QUEST_MINION_SONGS.includes(f.songId)) && plan[2].songId === boss.songId);
  ok('手下戦の曲は拍が分かる', Q.BEAT_QUEST_MINION_SONGS.length >= 20 && Q.BEAT_QUEST_MINION_SONGS.every((id) => { const g = Q.BEAT_QUEST_SONG_GRID[id]; return g && g.bpm >= 140 && g.bpm <= 200 && g.zeroMs >= 0 && g.endMs > 40000; }), `${Q.BEAT_QUEST_MINION_SONGS.length}曲`);
  const bgmSrc = read('monster-hero/src/parts/13-bgm-and-rhythm-settings.jsx'), modeSrc = read('monster-hero/data/rhythm-mode.js');
  ok('手下戦の曲は、ゲームにある曲(配信中のモンヒロビートの曲か、BGM)。新しく作らない', Q.BEAT_QUEST_MINION_SONGS.every((id) => { const g = Q.BEAT_QUEST_SONG_GRID[id]; return g.bgm ? bgmSrc.includes(`id:'${g.bgm}'`) : modeSrc.includes(`songId:'${id}'`) || modeSrc.includes(`songId: '${id}'`) || modeSrc.includes(`"songId":"${id}"`); }));
  ok('敵の種族ごとに曲が決まる(技表の30種すべて・同じ敵はいつも同じ曲)', Object.keys(ctx.T.species).every((sp) => Q.BEAT_QUEST_MINION_SONG_BY_SP[sp] && Q.BEAT_QUEST_SONG_GRID[Q.BEAT_QUEST_MINION_SONG_BY_SP[sp]]) && plan.slice(0, 2).every((f) => f.songId === Q.BEAT_QUEST_MINION_SONG_BY_SP[f.sp]));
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
  ok('省エネはガッツが半分で済む', Q.beatQuestTechCost(eco) === Math.round(Math.max(8, Math.round(eco.guts * 1.5)) / 2));
  const j = { MARVELOUS: 6, GREAT: 4 };
  ok('精密は GREAT を高く数える', Q.beatQuestPerfOf({ judgments: j }, 'sure').rate > Q.beatQuestPerfOf({ judgments: j }, 'eco').rate);
  ok('会心は MARVELOUS が7割以上のときだけ', Q.beatQuestPerfOf({ judgments: { MARVELOUS: 7, GREAT: 3 } }, 'crit').crit && !Q.beatQuestPerfOf({ judgments: { MARVELOUS: 6, GREAT: 4 } }, 'crit').crit && !Q.beatQuestPerfOf({ judgments: { MARVELOUS: 10 } }, 'sure').crit);
  // 味方の番まで進める
  let b = Q.beatQuestTurnStart({ party, boss, tier: 2 });
  while (Q.beatQuestTurnNow(b).who !== 'ally') b = Q.beatQuestTurnApply(b, 1, null);
  const now = Q.beatQuestTurnNow(b), m = b.members[now.i], t = Q.beatQuestTechById(m.sp, m.techs[0]);
  const hit = Q.beatQuestTurnApply(b, { rate: 1, crit: false }, t.id), crit = Q.beatQuestTurnApply(b, { rate: 1, crit: true }, t.id);
  ok('会心はダメージ2倍', crit.dealt === hit.dealt * 2 || Math.abs(crit.dealt - hit.dealt * 2) <= 1, `${hit.dealt}→${crit.dealt}`);
  ok('技を使うとガッツが減る', hit.members[now.i].guts === Q.BEAT_QUEST_GUTS_MAX - Q.beatQuestTechCost(t));
  const low = JSON.parse(JSON.stringify(b)); low.members[now.i].guts = 10;
  const rest = Q.beatQuestTurnApply(low, 0, Q.BEAT_QUEST_REST_ID);
  ok('ためる: ダメージなしでガッツが戻り、番が進む', rest.dealt === b.dealt && rest.members[now.i].guts > 10 && rest.log[rest.log.length - 1].k === 'rest' && rest.queue.length !== low.queue.length);
  const drainT = all.find((x) => x.habit === 'drain');
  const bd = JSON.parse(JSON.stringify(b)); bd.members[now.i].techs = [drainT.id]; bd.members[now.i].sp = Object.keys(ctx.T.species).find((sp) => ctx.T.species[sp].some((x) => x.id === drainT.id));
  const dr = Q.beatQuestTurnApply(bd, 0.9, drainT.id);
  ok('削り: 当てると敵が弱る(次の敵の技は短く・弱い)', dr.foe.drained === true);
  const ch = Q.beatQuestTechChart(drainT, 'sheriruth', 2, true), sh = Q.beatQuestShortChart(ch);
  ok('削られた敵の技の譜面は短い(頭の6割)', sh.notes.length < ch.notes.length && sh.notes.length > 0 && sh.notes.every((n) => (n.endTimeMs || n.timeMs) <= sh.section.endMs));
  let f = dr; let g = 0; while (Q.beatQuestTurnNow(f) && Q.beatQuestTurnNow(f).who !== 'foe' && g++ < 10) f = Q.beatQuestTurnApply(f, 1, f.members[Q.beatQuestTurnNow(f).i].techs[0]);
  const fNot = JSON.parse(JSON.stringify(f)); fNot.foe.drained = false;
  const hurtD = Q.beatQuestTurnApply(f, 0, null).log.slice(-1)[0], hurtN = Q.beatQuestTurnApply(fNot, 0, null).log.slice(-1)[0];
  ok('弱った敵の技は傷が小さく、弱りは1回で消える', hurtD.v < hurtN.v && hurtD.drained && !Q.beatQuestTurnApply(f, 0, null).foe.drained);
  const r1 = Q.beatQuestTurnStart({ party, boss, tier: 2 }); const spent = JSON.parse(JSON.stringify(r1)); spent.members.forEach((x) => { x.guts = 0; });
  let rr = spent; const round0 = rr.round; while (rr.round === round0 && !rr.over) { const n = Q.beatQuestTurnNow(rr); rr = Q.beatQuestTurnApply(rr, 1, n.who === 'ally' ? Q.BEAT_QUEST_REST_ID : null); }
  ok('ラウンドが回るとガッツが戻る', rr.members.every((x) => x.guts > 0));
  ok('重撃は威力が1.2倍', (() => { const bb = JSON.parse(JSON.stringify(b)); const sp = Object.keys(ctx.T.species).find((k) => ctx.T.species[k].some((x) => x.id === heavy.id)); bb.members[now.i].sp = sp; const a = Q.beatQuestTurnApply(bb, 1, heavy.id); return a.dealt - b.dealt === Math.round(m.atk * heavy.power * 0.5 * 1.4 * 1.2); })());
}

// ③ 装備と落とし物
{
  ok('装備の保存は新しいキー2つだけ', Q.BEAT_QUEST_GEAR_KEY === 'mh_beat_quest_gear_v1' && Q.BEAT_QUEST_LOADOUT_KEY === 'mh_beat_quest_loadout_v1');
  ok('装備は11品・どれも得が書いてあり、数字だけの物は「ふつう」だけ', Q.BEAT_QUEST_GEAR_BASES.length === 11 && Q.BEAT_QUEST_GEAR_BASES.every((b) => b.gain && (b.cost || b.rarity === 'N')));
  const gear = Q.beatQuestNormalizeGear({ items: [{ uid: 'a1', base: 'twin_bell' }, { uid: 'a1', base: 'plain_sword' }, { uid: 'bad uid', base: 'plain_sword' }, { uid: 'a2', base: 'nope' }, { uid: 'a3', base: 'heavy_shield', rarity: 'L' }, 5] });
  ok('持ち物: かぶりと壊れた値と知らない元は落とし、レア度は元から決める', JSON.stringify(gear.items) === JSON.stringify([{ uid: 'a1', base: 'twin_bell', rarity: 'U' }, { uid: 'a3', base: 'heavy_shield', rarity: 'R' }]));
  ok('持ち物: 古い値が無くても空で読める', JSON.stringify(Q.beatQuestNormalizeGear(null)) === '{"items":[]}' && JSON.stringify(Q.beatQuestNormalizeLoadout(null, gear)) === '{}');
  const lo = Q.beatQuestNormalizeLoadout({ Mocchi: { weapon: 'a1', charm: 'a1', deco: 'zz' }, Tiger: { weapon: 'a1', charm: 'a3' } }, gear);
  ok('付け方: 持っていない物・枠の違う物は外し、同じ物を2体に付けない', JSON.stringify(lo) === JSON.stringify({ Mocchi: { weapon: 'a1' }, Tiger: { charm: 'a3' } }));
  const party = { members: [{ sp: 'Mocchi', exp: 0 }, { sp: 'Tiger', exp: 0 }, { sp: 'Pixie', exp: 0 }] };
  const boss = Q.BEAT_QUEST_TURN_BOSSES[0];
  const g2 = Q.beatQuestNormalizeGear({ items: [{ uid: 's1', base: 'plain_sword' }, { uid: 'c1', base: 'plain_charm' }] });
  const st = Q.beatQuestTurnStart({ party, boss, tier: 2, equip: { gear: g2, loadout: { Mocchi: { weapon: 's1', charm: 'c1' } } } });
  const st0 = Q.beatQuestTurnStart({ party, boss, tier: 2 });
  ok('装備の攻撃・体力は戦いの始めに足す(装備の無い子は変わらない)', st.members[0].atk > st0.members[0].atk && st.members[0].hpMax > st0.members[0].hpMax && st.members[1].atk === st0.members[1].atk);
  const notes = [{ lane: 0, type: 'TAP', j: 'MARVELOUS' }, { lane: 2, type: 'TAP', j: 'MARVELOUS' }, { lane: 5, type: 'HOLD', j: 'MARVELOUS' }, { lane: 3, type: 'FLICK', j: 'MISS' }];
  const base = { rate: 0.75, crit: false };
  ok('二刀の鈴: 外側は2倍・内側は0に数える', Math.abs(Q.beatQuestGearPerf(base, { outer: 1 }, notes).rate - 1) < 1e-9);
  ok('長押しの杖: 長押しは2倍・タップは半分に数える', Math.abs(Q.beatQuestGearPerf(base, { hold: 1 }, notes).rate - (0.5 + 0.5 + 2) / 4) < 1e-9);
  ok('装備の無い子・結果にノーツが無いときは成績を変えない', Q.beatQuestGearPerf(base, {}, notes) === base && Q.beatQuestGearPerf(base, { outer: 1 }, null) === base);
  let b = Q.beatQuestTurnStart({ party, boss, tier: 2 });
  while (Q.beatQuestTurnNow(b).who !== 'ally') b = Q.beatQuestTurnApply(b, 1, null);
  const i = Q.beatQuestTurnNow(b).i, tid = b.members[i].techs[0];
  const withFx = (fx) => { const x = JSON.parse(JSON.stringify(b)); x.members[i].fx = fx; return x; };
  const d0 = Q.beatQuestTurnApply(b, 1, tid).dealt - b.dealt;
  ok('賭けの指輪: 95%以上で ×1.6・未満は半分', Q.beatQuestTurnApply(withFx({ gamble: 1 }), 1, tid).dealt - b.dealt === Math.round(d0 * 1.6) || Math.abs(Q.beatQuestTurnApply(withFx({ gamble: 1 }), 1, tid).dealt - b.dealt - d0 * 1.6) <= 1);
  const hurtB = JSON.parse(JSON.stringify(b)); hurtB.members.forEach((m) => { m.hp = Math.round(m.hpMax / 2); }); hurtB.members[i].fx = { healer: 1 };
  const healed = Q.beatQuestTurnApply(hurtB, 1, tid);
  ok('癒しの花: 攻撃の代わりに全員の体力が戻る', healed.dealt === hurtB.dealt && healed.members.every((m, k) => m.hp > hurtB.members[k].hp) && healed.log.slice(-1)[0].k === 'heal');
  const sx = withFx({ streak: 1 }); sx.members[i].lastTech = tid;
  ok('連打の手甲: 同じ技を続けると威力 +20%', Math.abs((Q.beatQuestTurnApply(sx, 1, tid).dealt - b.dealt) - d0 * 1.2) <= 1);
  // 敵の番
  let f = Q.beatQuestTurnStart({ party, boss, tier: 2 }); while (Q.beatQuestTurnNow(f).who !== 'foe') f = Q.beatQuestTurnApply(f, 1, f.members[Q.beatQuestTurnNow(f).i].techs[0]);
  const sumHp = (x) => x.members.reduce((n, m) => n + m.hp, 0);
  const fx = (o) => { const x = JSON.parse(JSON.stringify(f)); x.members[0].fx = o; return x; };
  const lost = (x, r) => sumHp(x) - sumHp(Q.beatQuestTurnApply(x, r, null));
  ok('重い盾: 敵の番の成績 +15%(傷が減る)', lost(fx({ guardUp: 0.15 }), 0.5) < lost(f, 0.5));
  ok('ムーの角笛・呪いの仮面: 敵の技の傷が増える', lost(fx({ foeHurt: 0.3 }), 0.2) > lost(f, 0.2));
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

// r1211-037 技の譜面を大きく難しく・変な動き・釣り合い
{
  const sideOf = (l) => (l < 3 ? 0 : 1);
  let skyBad = 0, slideBad = 0, n = 0; const dens = { 1: [], 2: [], 3: [] }; const fxBy = { weak: 0, weakN: 0, strong: 0, strongN: 0 };
  for (const t of all) for (const tier of [1, 2, 3]) for (const foe of [false, true]) {
    const ch = Q.beatQuestTechChart(t, 'sheriruth', tier, foe); const ns = ch.notes; n++;
    if (!foe) dens[tier].push(ns.length / ((ch.section.endMs - ch.section.startMs) / 1000));
    for (let i = 0; i < ns.length; i++) {
      const a = ns[i];
      for (let j = i + 1; j < ns.length && ns[j].timeMs - a.timeMs < 150; j++) if (ns[j].timeMs - a.timeMs >= 30 && sideOf(a.lane) === sideOf(ns[j].lane) && !!a.skyHeight !== !!ns[j].skyHeight) skyBad++;
      if (a.type === 'SLIDE') for (const x of ns) if (x !== a && sideOf(x.lane) === sideOf(a.lane) && x.timeMs > a.timeMs - 30 && x.timeMs < a.endTimeMs + 40) slideBad++;
    }
    if (tier === 1 && !foe) { const strong = Q.beatQuestTechStars(t) >= 3; const has = Array.isArray(ch.fx) && ch.fx.length > 0; if (strong) { fxBy.strongN++; if (has) fxBy.strong++; } else { fxBy.weakN++; if (has) fxBy.weak++; } }
  }
  const med = (a) => { const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
  ok('同じ側の地上⇔空中は 150ms 以上', skyBad === 0, `${skyBad}`);
  ok('スライドの間はその側に置かない', slideBad === 0, `${slideBad}`);
  ok('技の譜面は通常の同じ段より明らかに密(段1 > 通常 NORMAL 1.95 の1.8倍・段3 > 通常 EXPERT 3.28 の1.8倍・段で増える)', med(dens[1]) > 1.95 * 1.8 && med(dens[3]) > 3.28 * 1.8 && med(dens[1]) < med(dens[2]) && med(dens[2]) < med(dens[3]), `${med(dens[1]).toFixed(2)} / ${med(dens[2]).toFixed(2)} / ${med(dens[3]).toFixed(2)}`);
  ok('空中・スライド・長押し・フリックが混ざる', (() => { const c = {}; for (const t of all) for (const x of Q.beatQuestTechChart(t, 'evans', 3, false).notes) { const k = x.skyHeight ? 'SKY' : x.type; c[k] = (c[k] || 0) + 1; } return ['TAP', 'FLICK', 'HOLD', 'SLIDE', 'SKY'].every((k) => c[k] > 0); })());
  ok('変な動き: 段1では強い技(★3)に付き、弱い技には付かない(段が上がると全部に付く)', fxBy.strong > 0 && fxBy.strong / fxBy.strongN > fxBy.weak / Math.max(1, fxBy.weakN) && all.every((t) => (Q.beatQuestTechChart(t, 'evans', 3, false).fx || []).length > 0), `★3 ${fxBy.strong}/${fxBy.strongN}・ほか ${fxBy.weak}/${fxBy.weakN}`);
  ok('変な動きはボス曲と同じ書き方(止まる・一気・戻る・速さ)', all.every((t) => (Q.beatQuestTechChart(t, 'humanoid', 3, true).fx || []).every((f) => ['stop', 'rush', 'back', 'ease', 'speed'].includes(f.kind) && Number.isFinite(f.at))));
  const tt = all.find((x) => x.habit === 'eco');
  ok('同じ技・同じ曲・同じ段ならいつも同じ譜面', JSON.stringify(Q.beatQuestTechChart(tt, 'evans', 2, false)) === JSON.stringify(Q.beatQuestTechChart(tt, 'evans', 2, false)));
  // 釣り合い: 成績 0.6 でも満点の8割以上のダメージ
  const party = { members: [{ sp: 'Mocchi', exp: 0 }, { sp: 'Tiger', exp: 0 }, { sp: 'Pixie', exp: 0 }] };
  let b = Q.beatQuestTurnStart({ party, boss: Q.BEAT_QUEST_TURN_BOSSES[0], tier: 2 }); while (Q.beatQuestTurnNow(b).who !== 'ally') b = Q.beatQuestTurnApply(b, 1, null);
  const i = Q.beatQuestTurnNow(b).i, id = b.members[i].techs[0];
  const d = (r) => Q.beatQuestTurnApply(b, r, id).dealt - b.dealt;
  ok('釣り合い: 成績 60% でも満点の8割のダメージ(満点でなくても戦える)', d(0.6) >= d(1) * 0.8 && d(1) > d(0.6), `${d(0.6)} / ${d(1)}`);
}

console.log(ng ? `\nNG ${ng} 件` : '\nすべて OK');
process.exit(ng ? 1 : 0);
