// 第1章を通して測る。node tools/mode/beat-quest-all-monsters.js --chapter
// --runs 48 --rate 80、武器なしは --bare、交互に試す時は --alternate。保存や配信は行わない。
'use strict';
const assert = require('node:assert/strict');
module.exports = ({ Q: afterQ, beforeQ, roster, weapons, perfOf, reference16 }) => {
  let Q;
  const args = process.argv.slice(2);
  const arg = (k, value) => args.includes(k) ? args[args.indexOf(k) + 1] : value;
  const runs = Number(arg('--runs', 48)), rate = Number(arg('--rate', 80)) / 100;
  const bare = args.includes('--bare'), alternate = args.includes('--alternate'), perf = perfOf(rate);
  assert(!bare || !alternate);
  assert(Number.isInteger(runs) && runs > 0 && rate > 0 && rate <= 1);
  const size = no => no < 3 ? 1 : no < 5 ? 2 : 3;
  // 物語の受け渡しと自動装備は本体の計算。新たな枠には受け取り済みの余りを順番に入れる。
  function distribute(team, no, when) {
    if (bare) return;
    const members = team.members.slice(0, size(no));
    if (when === 'start') {
      for (const w of team.arms.items) {
        if (Object.values(team.wield).some(r => r.includes(w.uid))) continue;
        for (const m of members) {
          if (!Q.beatQuestArmCanUse(m.sp, w)) continue;
          const row = team.wield[Q.beatQuestMemberKey(m)] ||= [null, null, null, null];
          const free = row.findIndex((uid, i) => !uid && i < Q.beatQuestArmSlotsAt(no));
          if (free < 0) continue;
          row[free] = w.uid;
          break;
        }
      }
      return;
    }
    const gifts = Q.beatQuestArmGiftsOf(no, when).map(g => [no, g]);
    if (!gifts.length) return;
    const starter = { pick: members[0].sp, joined: members.slice(1).map(m => m.sp) };
    const out = Q.beatQuestArmGiftGive({ armOk: true, arms: team.arms, armWield: team.wield,
      party: { members, bank: {}, techs: {} }, starter }, gifts, no, true);
    assert(out);
    team.arms = out.arms;
    team.wield = out.armWield || team.wield;
  }
  function kit(team, no) {
    const members = team.members.slice(0, size(no)).map(m => ({ ...m }));
    const party = { members, bank: {}, techs: {} };
    const equip = { gear: { items: [] }, loadout: {}, arms: team.arms,
      armWield: structuredClone(team.wield), armSlots: Q.beatQuestArmSlotsAt(no) };
    return { party, equip };
  }


  // 初期技は本体の仕組みで読む。同じ名の武器は測定時だけ共通の定義を使う。
  function applyPlan(st, team, before) {
    for (const m of st.members) for (const id of m.techs) {
      const t = Q.beatQuestTechById(m.sp, id, m);
      assert(t && (t.own || t.from === 'arm'), m.sp + 'の技 ' + id);
      if (t.own || before || roster[m.sp].trial) continue;
      const w = team.arms.items.find(x => x.uid === t.uid);
      assert(w && w.form === t.form);
      const form = weapons.equivalent(m.sp, w.form);
      const fixed = form === w.form ? t : Q.beatQuestArmTech({ ...w, form }, m.sp);
      assert(fixed.rank === t.rank && fixed.id === id);
      m.wt[id] = { ...fixed, kind: t.kind, name: weapons.name(m.sp, w.form, w.tier) };
    }
    return st;
  }
  function episode(team, no, seed, before) {
    let st = Q.beatQuestRunStart({ ...kit(team, no), boss: Q.beatQuestStoryBossOf(no), tier: 2,
      seed, progression: true, ch: 1 });
    st.run.story = no;
    st.run.firstClear = true;
    applyPlan(st, team, before);
    let turns = 0, own = 0, total = 0;
    const visits = st.members.map(() => 0);
    for (let i = 0; i < 600; i++) {
      const now = Q.beatQuestTurnNow(st);
      if (!now) {
        st = Q.beatQuestRunSettle(st);
        if (st.run.ended) {
          const hp = st.members.reduce((sum, m) => sum + Math.max(0, m.hp) / m.hpMax, 0) * 100 / st.members.length;
          if (st.over === 'win') {
            for (const m of team.members.slice(0, size(no))) m.exp += st.run.exp || 0;
            return { turns, hp, own, total };
          }
          return null;
        }
        if (st.run.step === st.run.foes.length - 2) distribute(team, no, 'before');
        const next = kit(team, no);
        st = applyPlan(Q.beatQuestRunNext(st, next.party, next.equip), team, before);
        continue;
      }
      total++;
      if (now.who === 'foe') {
        st = Q.beatQuestTurnApply(st, perf, null);
        continue;
      }
      turns++;
      const ready = Q.beatQuestExReady(st);
      if (ready.length) {
        st = Q.beatQuestExFire(st, ready);
        if (st.over) continue;
      }
      const m = st.members[now.i];
      const ownTech = id => roster[m.sp].techs.some(t => t.id === id);
      let id = Q.beatQuestPickTechFor(m, rate) || Q.BEAT_QUEST_REST_ID;
      if (alternate) {
        const preferOwn = visits[now.i]++ % 2 === 0;
        const group = m.techs.filter(x => ownTech(x) === preferOwn);
        const pick = Q.beatQuestPickTechFor({ ...m, techs: group }, rate);
        if (pick && pick !== Q.BEAT_QUEST_REST_ID) id = pick;
      }
      if (now.i === 0 && ownTech(id)) own++;
      st = Q.beatQuestTurnApply(st, id === Q.BEAT_QUEST_REST_ID ? 0 : perf, id);
    }
    throw Error('第' + no + '話が終わりません');
  }
  function chapter(sp, before) {
    Q = before ? beforeQ : afterQ;
    const rows = Array.from({ length: 10 }, () => ({ turns: 0, total: 0, hp: 0, own: 0 }));
    const mates = Q.beatQuestStarterMatesOf(sp);
    assert.equal(mates.length, 2);
    for (let i = 0; i < runs; i++) {
      const team = { members: [sp, ...mates].map(s => ({ sp: s, exp: 0 })), arms: Q.beatQuestNormalizeArms({ items: [] }), wield: {} };
      for (let no = 1; no <= 10; no++) {
        distribute(team, no, 'start');
        const seed = 1000 * i + 37 * no + 5;
        const result = episode(team, no, seed, before);
        assert(result, roster[sp].name + 'の第' + no + '話で再挑戦が必要。条件を確認してください');
        const r = rows[no - 1];
        for (const k of Object.keys(r)) r[k] += result[k];
        distribute(team, no, 'after');
      }
      assert.equal(team.arms.items.length, bare ? 0 : 12);
    }
    for (const r of rows) for (const k of Object.keys(r)) r[k] /= runs;
    return rows;
  }
  const members = {};
  for (const [sp, m] of Object.entries(roster)) {
    const before = chapter(sp, true);
    const after = chapter(sp, false);
    if (m.trial) assert.deepEqual(before, after);
    members[sp] = { trial: m.trial, mates: Q.beatQuestStarterMatesOf(sp), before, after };
  }
  return { runs, rate, bare, alternate, reference16, members };
};
