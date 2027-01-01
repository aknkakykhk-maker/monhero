// ── ビートクエスト: 武器の熟練の、節目の試練(計算だけ) ── 画面は 39-beat-quest-jukuren-trial-ui.jsx・働きは 39-beat-quest-jukuren-fight.jsx
//   決まりと目標の文は表(39-beat-quest-jukuren-kinds.jsx の trial)。ここは、その文どおりに数える所だけ。Lv.30・50・100 の3つずつ
//   戦いはふつうの戦いと同じ(beatQuestTurnApply)。違うのは: 敵のライフが減らない試練がある・数が目標に届いたら勝ち・決まったラウンドを過ぎたら終わり
//   敵の強さは、その隊の能力から毎回決める(どの隊でも同じ手ごたえ)。試練の間だけ、その節目の特性を使える(大槌の「一回休み」など、無いと数えられない物があるため)
//   勝ったら jukuren.won だけを書く。経験値・熟練値・物・ほかの人の順位は動かない。負けても失う物は無い
// 5つの型
const BEAT_QUEST_SHIREN_STYLE = Object.freeze({ hit: '決めた数だけ当てる', stand: '立ったまま耐える', keep: '守り切る', time: '時間までに倒す', pile: '積み上げる' });
// foe … [種族('' は自分と同じ), 名前] / rounds … Lv.30・50・100 の、何ラウンドまで('goal' は目標と同じ) / dmg … 敵の一撃の重さ(ふつうの子の最大ライフの何割か。成績50%で防いだ時) / up … 1ラウンドごとに重くなる割合 / aim … 敵が狙う子(own 自分・light 灯を持つ仲間)
// any … 成績を問わない試練(自分の決まりで、もう成績を見ている物)
// hp … 倒す型のライフの厚さ。無ければ敵のライフは減らない(数は、その間ずっと残っている割合)
const BEAT_QUEST_SHIREN = Object.freeze({
  katana: { style: 'hit', any: 1, foe: ['Plant', '竹'], pic: 'bq_village_night.webp', rounds: [14, 19, 22], dmg: 0.13, word: '竹' },
  dagger: { style: 'hit', foe: ['Plant', '舞う木の葉'], pic: 'bq_windmill_hill.webp', rounds: [6, 10, 10], dmg: 0.2, word: '木の葉' },
  chakram: { style: 'hit', foe: ['Golem', 'くいの番人'], pic: 'bq_village_festival.webp', rounds: [5, 8, 9], dmg: 0.2, word: 'くい' },
  knuckle: { style: 'hit', any: 1, foe: ['', '自分の影'], pic: 'bq_whisper_cave.webp', rounds: [8, 12, 15], dmg: 0.13, aim: 'own', word: '影' },
  spear: { style: 'hit', foe: ['Pixie', '輪を回す風'], pic: 'bq_field_gate.webp', rounds: [7, 10, 15], dmg: 0.2, slow: 1, word: '輪' },
  bow: { style: 'hit', any: 1, foe: ['Suezo', '風の的'], pic: 'bq_great_rock.webp', rounds: [9, 11, 13], dmg: 0.18, word: '続けて', clean: 0.9 },
  gauntlet: { style: 'stand', foe: ['Golem', '大岩'], pic: 'bq_great_rock.webp', rounds: 'goal', dmg: 0.26, up: 0.045, aim: 'own', word: '耐えた' },
  hammer: { style: 'stand', foe: ['Monol', '暴れ石像'], pic: 'bq_castle_cellar.webp', rounds: [6, 9, 13], dmg: 0.2, word: '休ませた' },
  mirror: { style: 'stand', foe: ['', '鏡の中の自分'], pic: 'bq_castle_hall.jpg', rounds: [7, 10, 13], dmg: 0.1, aim: 'own', word: '返した' },
  flag: { style: 'stand', foe: ['Pixie', '向かい風'], pic: 'bq_watchtower.webp', rounds: 'goal', dmg: 0.62, up: 0.06, all: 1, word: '登った' },
  bell: { style: 'keep', foe: ['Ghost', '灯を消す風'], pic: 'bq_whisper_cave.webp', rounds: 'goal', dmg: 0.49, up: 0.05, aim: 'light', word: '守った' },
  fan: { style: 'keep', foe: ['Undine', '川の流れ'], pic: 'bq_village_night.webp', rounds: [8, 12, 16], dmg: 0.17, word: '灯籠' },
  flute: { style: 'keep', foe: ['Pixie', '森の小鳥'], pic: 'bq_windmill_hill.webp', rounds: [6, 8, 10], dmg: 0.2, word: '合唱' },
  baton: { style: 'keep', foe: ['Melody', '月夜の客席'], pic: 'bq_village_festival.webp', rounds: [7, 10, 8], dmg: 0.2, word: '灯り' },
  greatsword: { style: 'time', foe: ['Golem', '坂の大岩'], pic: 'bq_great_rock.webp', rounds: [4, 7, 10], dmg: 0.2, hp: 1.05, word: '大岩' },
  scythe: { style: 'time', foe: ['Plant', '麦の穂'], pic: 'bq_wheat_maze.webp', rounds: [6, 10, 14], dmg: 0.17, left: 0.5, show: 1, word: '束' },
  cannon: { style: 'time', foe: ['Golem', '砂の城'], pic: 'bq_field_gate.webp', rounds: [12, 10, 8], dmg: 0.18, hp: 1.5, shots: 1, word: '砲弾' },
  axe: { style: 'time', foe: ['Plant', '大木'], pic: 'bq_field_gate.webp', rounds: [4, 5, 5], dmg: 0.2, word: 'ひび' },
  claw: { style: 'pile', foe: ['Golem', '爪とぎ岩'], pic: 'bq_great_rock.webp', rounds: 'goal', dmg: 0.16, hp: 1.25, word: '岩' },
  whip: { style: 'pile', foe: ['Tiger', '荒馬'], pic: 'bq_field_gate.webp', rounds: [8, 12, 15], dmg: 0.17, up: 0.05, word: '受けた' },
  stick: { style: 'pile', foe: ['Ham', '祭りの囃子'], pic: 'bq_village_festival.webp', rounds: [6, 7, 8], dmg: 0.2, word: '総打ち' },
  staff: { style: 'pile', foe: ['Monol', '色ガラスの塔'], pic: 'bq_castle_hall.jpg', rounds: [3, 4, 5], dmg: 0.2, word: '色' },
  tome: { style: 'pile', foe: ['Suezo', '白紙の本'], pic: 'bq_room.jpg', rounds: [3, 5, 7], dmg: 0.2, word: '頁' },
  sword: { style: 'pile', foe: ['KenshiMocchi', '木の人形'], pic: 'bq_village_day.webp', rounds: [7, 9, 11], dmg: 0.2, show: 1, word: '型' },
});
// 数に入るのは、この成績から上の番だけ(Lv.30・50・100)
const BEAT_QUEST_SHIREN_RATE = Object.freeze([60, 70, 75]);
const beatQuestShirenStage = (lv) => BEAT_QUEST_JUKUREN_TRIALS.indexOf(lv); // 0・1・2
// 目標の数。文の中の数と同じ物(色ガラスの「3色を2回」だけは6つ)
const beatQuestShirenGoal = (k, lv) => { const t = BEAT_QUEST_JUKUREN_KINDS[k].trial[2][beatQuestShirenStage(lv)], n = /^(\d+)色を(\d+)回$/.exec(t); return n ? n[1] * n[2] : Number(/\d+/.exec(t)[0]); };
const beatQuestShirenRounds = (k, lv) => { const r = BEAT_QUEST_SHIREN[k].rounds; return r === 'goal' ? beatQuestShirenGoal(k, lv) : r[beatQuestShirenStage(lv)]; };
// 次に挑める試練。0 … 無い(Lv. が足りない・全部勝った)
const beatQuestShirenNext = (j, key, form) => { const { lv, won } = beatQuestJukurenOf(j, key, form); return BEAT_QUEST_JUKUREN_TRIALS.find((x) => x > won && x <= lv) || 0; };
// 挑めない訳。'' … 挑める
const beatQuestShirenWhy = (s, key, form) => {
  const party = beatQuestFieldParty(s.party, s.starter), i = party.members.findIndex((m) => beatQuestMemberKey(m) === key), lv = beatQuestShirenNext(s.jukuren, key, form), name = BEAT_QUEST_JUKUREN_KINDS[form].name;
  if (!lv) return 'まだ挑めません'; if (i < 0) return '隊に入れると挑めます'; if (!beatQuestArmsOf(s.armWield, s.arms, key, beatQuestArmSlotsAt(beatQuestArmReachNow)).some((w) => w.form === form)) return `${name}を持たせると挑めます`;
  if (party.members.length < 2 && !['hit', 'time'].includes(BEAT_QUEST_SHIREN[form].style)) return '仲間がいると挑めます';
  if (form === 'staff' && lv >= 50 && new Set(party.members.filter((_, n) => n !== i).map((m) => beatQuestElOf(m.sp))).size < 2) return '属性のちがう仲間2体がいると挑めます';
  return '';
};

// ── 始まり ── 隊の能力から、敵のライフと攻撃を決める。本体の計算を試しに1手ずつ回して量る
const beatQuestShirenTry = (b, who, i, id, rate) => beatQuestTurnApply({ ...b, trial: null, queue: [{ who, i }, { who: 'foe', i: 0 }] }, rate === null ? 0 : { rate, crit: false, critForce: 0, marv: 0, just: 0 }, id);
const beatQuestShirenTune = (b) => {
  const T = b.trial, D = BEAT_QUEST_SHIREN[T.k], f = b.foe, put = (a) => { for (const k of ['atk', 'pow', 'wise']) f[k] = a; }, mean = b.members.reduce((n, m) => n + m.hpMax, 0) / b.members.length, bare = { ...b, jk: undefined, members: b.members.map((m) => ({ ...m, hp: m.hpMax, guts: beatQuestGutsMaxOf(m) })) };
  f.hp = f.hpMax = 1e7; bare.foe = { ...f };
  const hurt = (a) => { bare.foe = { ...f, atk: a, pow: a, wise: a }; const L = beatQuestShirenTry(bare, 'foe', 0, null, 0.5).log.at(-1); return Math.max(1, L.vs.reduce((n, v) => n + v, 0) / Math.max(1, L.vs.filter((v) => v > 0).length)); };
  const lo = hurt(200), hi = hurt(1200), k = Math.max(0.01, (hi - lo) / 1000); put(Math.max(1, Math.round(200 + (mean * D.dmg - lo) / k)));
  T.atk = f.atk; if (!D.hp) { f.hp = f.hpMax = 99999; return b; } // 減らないライフ。1撃で倒せる数に見えないように、大きくしておく
  bare.foe = { ...f, hp: 1e7, hpMax: 1e7 }; const best = (i) => { const m = b.members[i]; return m.techs.reduce((v, id) => Math.max(v, beatQuestShirenTry(bare, 'ally', i, id, 0.8).dealt || 0), 0); };
  const all = D.shots ? best(T.i) * T.goal : T.k === 'claw' ? b.members.reduce((n, _, i) => n + best(i), 0) * T.goal : b.members.reduce((n, _, i) => n + best(i), 0) * T.rounds / T.goal;
  f.hp = f.hpMax = Math.max(50, Math.round(all * D.hp)); return b;
};
const beatQuestShirenBattle = (s, key, form, seed) => {
  if (!beatQuestJukurenReady(s) || beatQuestShirenWhy(s, key, form)) return null;
  const party = beatQuestFieldParty(s.party, s.starter), i = party.members.findIndex((m) => beatQuestMemberKey(m) === key), lv = beatQuestShirenNext(s.jukuren, key, form), D = BEAT_QUEST_SHIREN[form], own = party.members[i].sp, sp = D.foe[0] || own, foe = { kind: 'boss', id: `bq_trial_${form}`, sp, name: D.foe[1], songId: beatQuestMinionSongOf(sp), hp: 1000, atk: 1, speed: 50, lv: 1 };
  const b = beatQuestTurnStart({ party, boss: foe, tier: 2, equip: beatQuestEquipOf(s, true), progression: true, ch: 1 }), m = b.members[i], mates = b.members.map((_, n) => n).filter((n) => n !== i);
  const moves = beatQuestJukurenMoves(s.jukuren, key, own, [form]).map((t) => ({ ...t, kind: (Number(m.wise) || 0) > (Number(m.pow) || 0) ? 'wise' : 'pow' })).slice(-2), arms = Object.values(m.wt).filter((t) => t.from === 'arm' && t.form === form && !t.jkt).slice(0, BEAT_QUEST_ARM_SLOTS - moves.length);
  for (const t of moves) m.wt[t.id] = t; m.techs = [...arms, ...moves].map((t) => t.id); // 使える武器は、その種類だけ
  b.jk.forEach((o) => { if (o.i === i && o.k === form) { o.won = Math.max(o.won, lv); BEAT_QUEST_JUKUREN_HOOKS[form].begin?.(bqjX(b, o), {}); } });
  const light = D.aim === 'light' ? mates.reduce((a, n) => (b.members[n].hpMax < b.members[a].hpMax ? n : a), mates[0]) : -1;
  b.trial = { i, k: form, lv, goal: beatQuestShirenGoal(form, lv), rounds: beatQuestShirenRounds(form, lv), n: 0, ...(light >= 0 ? { light } : {}) };
  const one = b.foe.techs.filter((id) => beatQuestTechTarget(beatQuestTechById(b.foe.sp, id)) === 'one'), any = beatQuestTechsOf(b.foe.sp).filter((t) => t.rank <= 3 && beatQuestTechTarget(t) === 'one').map((t) => t.chartId || t.id); b.foe.techs = (one.length ? one : any.length ? any : b.foe.techs).slice(0, 2); delete b.foe.set; // 狙いのある試練が多いので、敵は1体を狙う技だけ
  b.foe.speed = D.slow ? Math.max(1, m.speed - 1) : Math.round(b.members.reduce((n, x) => n + x.speed, 0) / b.members.length);
  b.run = { step: 0, foes: [foe], exp: 0, bossDealt: 0, ended: false, gained: 0, seed, train: 'trial', trainLv: 1, ch: 1, trial: { key, form, lv, pic: D.pic } };
  beatQuestShirenTune(b); beatQuestShirenShow(b); b.queue = beatQuestTurnOrder(b); return b;
};

// ── 数える ── a … 今の1手(log の最後)・o … 育てた子の、その種類の数(st.jk)
// 光った穂・人形の型。ラウンドごとに決まる(先の分は見せない)
const beatQuestShirenShow = (st) => { const T = st.trial, h = beatQuestHash(`trial|${st.run.seed}|${Math.floor((st.round - 1) / 3)}`) % 3; if (T.k === 'scythe') T.show = (st.round - 1) % 3 === h ? '' : 'lit'; if (T.k === 'sword') T.show = beatQuestHash(`trial|${st.run.seed}|${st.round}`) % 2 ? 'a' : 'g'; };
// 数え方。返すのは「ここまでの数」。前との差だけを足す(成績が足りない番の差は捨てる)
const BEAT_QUEST_SHIREN_COUNT = Object.freeze({
  katana: (T, S, a) => T.at + (a.mine && a.L.crit ? 1 : 0), dagger: (T, S, a) => T.at + (a.mine ? (S.zb ? 2 : 1) : 0), chakram: (T, S, a) => T.at + (a.mine ? 1 + (S.was || 0) : 0), knuckle: (T, S, a) => T.at + (a.own && S.zg ? 1 : 0),
  scythe: (T, S, a) => T.at + (a.mine && T.show ? 1 : 0), sword: (T, S, a) => T.at + (a.mine && (T.show === 'a' ? S.la : S.lg) ? 1 : 0), whip: (T, S, a) => T.at + (a.foe && S.rp > 0 ? 1 : 0),
  gauntlet: (T, S, a) => T.at + (a.round ? 1 : 0), flag: (T, S, a) => T.at + (a.round ? 1 : 0), bell: (T, S, a) => T.at + (a.round ? 1 : 0),
  spear: (T, S) => S.n || 0, axe: (T, S) => S.all || 0, fan: (T, S) => S.n || 0, flute: (T, S) => S.n || 0, baton: (T, S) => S.n || 0, tome: (T, S) => S.n || 0, mirror: (T, S) => S.n || 0, hammer: (T, S) => S.ev || 0, stick: (T, S) => S.ev || 0, staff: (T, S) => (S.el || []).length,
});
const beatQuestShirenOwn = (st) => st.jk.find((x) => x.i === st.trial.i && x.k === st.trial.k);
const beatQuestShirenCount = (st, a, before = null) => {
  const T = st.trial, D = BEAT_QUEST_SHIREN[T.k], o = beatQuestShirenOwn(st), C = BEAT_QUEST_SHIREN_COUNT[T.k]; if (!o || !C && T.k !== 'bow') return; const S = o.S, turn = a.foe ? a.L.q : a.L.rate;
  if (T.k === 'bow') { if (a.mine) T.shot = 1; if (a.foe && a.L.vs[T.i] > 0 && turn < D.clean * 100) T.hit = 1; if (a.round) { T.n = T.hit ? 0 : T.n + (T.shot ? 1 : 0); T.hit = 0; T.shot = 0; } return; }
  const ok = D.any || a.round || !Number.isFinite(turn) || turn + 1e-9 >= BEAT_QUEST_SHIREN_RATE[beatQuestShirenStage(T.lv)]; T.skip = ok ? 0 : 1; if (!ok && !a.foe) T.bad = 1; if (!ok && a.own) T.miss = (T.miss || 0) + 1;
  if (!ok && before && (T.k === 'staff' || T.k === 'tome')) { const was = beatQuestShirenOwn(before).S; for (const k of ['el', 'pk', 'n']) if (was[k] !== undefined || S[k] !== undefined) S[k] = was[k]; } // 数に入らなかった色・技は、もう一度使える
  T.at = T.at || 0; const now = C(T, S, a), up = Math.max(0, now - T.at); T.at = now; if (ok && !(a.round && T.k === 'flute' && T.bad)) T.n += up; if (a.round) T.bad = 0;
  if (T.k === 'staff' && T.goal === 6 && T.at >= 3) { S.el = []; T.at = 0; } // 3色そろったら、次の窓へ
};
// 1手の後。before … その手の前の戦い。敵のライフを戻す・岩を数える・数える(倒れたかを見る前に呼ぶ)
const beatQuestShirenStep = (st, before) => {
  const T = st.trial, D = BEAT_QUEST_SHIREN[T.k], L = st.log.length > before.log.length ? st.log[st.log.length - 1] : null, ally = !!L && (L.k === 'ally' || L.k === 'heal') && !!L.id, t = ally ? beatQuestTechById(st.members[L.i].sp, L.id, st.members[L.i]) : null;
  const own = ally && L.i === T.i, mine = own && !!t && t.from === 'arm' && t.form === T.k, shot = mine && !t.jkt; if (D.hp && D.shots) { if (shot) T.n += 1; else st.foe.hp = before.foe.hp; } // 砂の城は、武器の大砲の技だけが効く
  if (L) beatQuestShirenCount(st, { L, own, mine, t, foe: L.k === 'foe' }, before);
  if (!D.hp) { st.foe.hp = Math.round(st.foe.hpMax * (D.left || 1)); return; }
  if (T.k === 'greatsword' && !(st.foe.hp > 0)) { T.n += 1; if (T.n < T.goal) st.foe.hp = st.foe.hpMax; }
};
// ラウンドの終わり。敵の一撃が少しずつ重くなる
const beatQuestShirenRound = (st) => {
  const T = st.trial, D = BEAT_QUEST_SHIREN[T.k]; if (!D.hp) st.foe.hp = Math.round(st.foe.hpMax * (D.left || 1));
  beatQuestShirenCount(st, { round: true, L: {} }); if (T.k === 'claw') T.n = st.round;
  for (const k of ['atk', 'pow', 'wise']) st.foe[k] = Math.round(T.atk * (1 + (D.up || 0.03) * st.round)); T.over = st.round >= T.rounds;
};
// 勝ち負け。1手の計算がすべて終わった後
const beatQuestShirenJudge = (st) => {
  const T = st.trial, D = BEAT_QUEST_SHIREN[T.k], dead = (n) => !(st.members[n].hp > 0);
  if (dead(T.i) || (T.light >= 0 && dead(T.light)) || (D.all && st.members.some((_, n) => dead(n)))) st.over = 'lose';
  else if (D.hp ? !(st.foe.hp > 0) : T.n >= T.goal) st.over = 'win';
  else if (T.over || (D.shots && T.n >= T.goal)) st.over = 'time'; else st.over = null;
  if (!st.over) { st.killed = false; beatQuestShirenShow(st); }
};
// EX・合体技を撃った後。岩を砕く・割る試練だけ、ダメージがそのまま入る
const beatQuestShirenEx = (st, before) => { const T = st.trial, D = BEAT_QUEST_SHIREN[T.k]; if (!D.hp || D.shots) st.foe.hp = before.foe.hp; else if (T.k === 'greatsword' && !(st.foe.hp > 0)) { T.n += 1; if (T.n < T.goal) st.foe.hp = st.foe.hpMax; } beatQuestShirenJudge(st); };
// 敵が狙う子。決まっていない試練は −1
const beatQuestShirenAim = (st) => { const T = st.trial, a = BEAT_QUEST_SHIREN[T.k].aim, n = a === 'own' ? T.i : a === 'light' ? T.light : -1; return n >= 0 && st.members[n].hp > 0 ? n : -1; };
// 終わった時。経験値も物も無い。勝った時だけ、勝った試練を1つ書く
const beatQuestShirenSettle = (st) => ({ ...st, run: { ...st.run, exp: 0, gained: 0, ended: true, settled: st.run.step, drop: [] } });
const beatQuestShirenResolve = (s, battle) => {
  const T = battle.run.trial; if (battle.over !== 'win' || !battle.run.ended || !beatQuestJukurenReady(s) || beatQuestJukurenOf(s.jukuren, T.key, T.form).won >= T.lv) return { battle };
  const won = s.jukuren.won, mine = Object.hasOwn(won, T.key) ? won[T.key] : {}; return { battle, jukuren: { ...s.jukuren, won: { ...won, [T.key]: { ...mine, [T.form]: T.lv } } } };
};
