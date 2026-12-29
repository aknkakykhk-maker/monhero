#!/usr/bin/env node
// ビートクエストの初期技案を比べる。リポジトリの根で node tools/mode/beat-quest-all-monsters.js
// ファイルへ書かず、保存・通信・画面を使わない。案の役割だけを測定用の別の環境へ渡す。
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const { Q: base, setup, start, perfOf } = require('./beat-quest-arm-balance');
const dir = path.resolve(__dirname, '../../docs/progress/beat-quest-codex-all-monsters-2026-12-29');
const roster = structuredClone(require(path.join(dir, 'plan.js')));
const weapons = require(path.join(dir, 'weapons.js'));
const abilities = require(path.join(dir, 'abilities.js'));
const changes = abilities.build(base.BEAT_QUEST_ARM_ROLES);
// 通常の章比較は初期技を同じにして武器だけを替える。旧比較も再現できるようにする。
const initialComparison = process.argv.includes('--initial-comparison');
const read = file => fs.readFileSync(file, 'utf8');
// 体験版はそのまま。--reference16 のときだけ、依頼時点の最高威力16の3体を比較用に読む。
const reference16 = process.argv.includes('--reference16');
if (reference16) {
  for (const m of Object.values(roster)) if (m.trial) m.techs = m.reference16;
}
const previous = process.argv.includes('--before') && !process.argv.includes('--chapter');
// 比較用。選んだ案のうち、威力15〜16の技だけを14で試す。
if (process.argv.includes('--cap14')) {
  assert(process.argv.includes('--solo') && !previous, '比較は --solo --cap14 で実行');
  const { worth } = require(path.join(dir, 'worth.js'));
  for (const m of Object.values(roster)) {
    if (m.trial) continue;
    for (const t of m.techs) if (t.power > 14) {
      t.power = 14;
      t.guts = Math.round(t.power * .9 + worth(t));
    }
  }
}
// 測定環境内の技そのものから、現在の効果を確認する。
const shared = read(path.join(__dirname, 'beat-quest-measure.js')).split('const fieldOf =')[0]
  .replace('({ BEAT_QUEST_RUSH,', '({ beatQuestTechRole, BEAT_QUEST_RUSH,');
function measure(before, fit) {
  // 案は測定用の別環境で初期技の表に足す。技の番号・処理・敵は本体と共通。
  const proposal = {};
  for (const [sp, m] of Object.entries(roster)) {
    assert.equal(m.techs.length, 2);
    if (m.trial && !reference16) continue;
    proposal[sp] = {};
    for (const { id, name, kind, rank, power, guts, beforePower, beforeGuts, ...fx } of m.techs) {
      proposal[sp][id] = { ...fx, power: before ? beforePower : power, guts: before ? beforeGuts : guts };
    }
  }
  const marker = 'const BEAT_QUEST_ARM_OWN = Object.freeze({';
  const load = { ...vm, runInNewContext(code, ctx) {
    const begin = code.indexOf(marker), end = code.indexOf('\n});', begin);
    assert(begin >= 0 && end > begin, '初期技の表を確認');
    let source = code.slice(0, end) + '\n  ...proposal,' + code.slice(end);
    if (fit) {
      // 武器の能力は戦闘中にも引き直す。威力・消費だけでなく、その参照先も測定中だけ変更。
      const role = "const beatQuestArmRoleOf = (form, sp = '', line = 1) => {";
      const help = 'const beatQuestArmHelpOf = (form, sp, line = 1) => ';
      assert(source.includes(role) && source.includes(help), '武器の能力の参照先を確認');
      source = source.replace(role, role + '\n  if (changes[sp]?.[form]) return changes[sp][form];')
        .replace(help, help + 'changes[sp]?.[form] ? !!changes[sp][form].help : ');
    }
    return vm.runInNewContext(source, { ...ctx, proposal, changes });
  } };
  const api = vm.runInNewContext(shared + '\nQ', { console, __dirname, require: id => id === 'vm' ? load : require(id) });
  assert.equal(typeof api.beatQuestTechRole, 'function');
  for (const [sp, m] of Object.entries(roster)) for (const r of m.techs) {
    const t = api.beatQuestTechById(sp, r.id, { ab: {} });
    assert(t && t.own && t.kind === r.kind && t.name === r.name && t.rank === r.rank, sp + r.name);
    if (m.trial && !reference16) {
      const live = base.beatQuestTechById(sp, r.id, { ab: {} });
      assert.deepEqual({ ...t.own }, { ...live.own });
    } else {
      assert.equal(t.power, before ? r.beforePower : r.power);
      assert.equal(api.beatQuestTechCost(t), before ? r.beforeGuts : r.guts);
    }
  }
  return api;
}
const Q = measure(previous, !initialComparison && !previous);
const perf = perfOf(0.8);
function prepare(group, stage) {
  const set = setup(10, false, group);
  set.equip.arms.items = [];
  set.equip.armWield = {};
  const state = start(stage, set);
  state.foe.hp = state.foe.hpMax = Number.MAX_SAFE_INTEGER;
  state.foe.el = 'none';
  state.foe.quirks = [];
  assert.equal(state.members.length, group.length);
  for (const m of state.members) {
    const plan = roster[m.sp];
    assert.deepEqual([...m.techs].sort(), plan.techs.map(t => t.id).sort(), m.sp + "の初期技が変わりました");
    assert(plan);
    m.techs = plan.techs.map(t => t.id);
  }
  return state;
}
function play(initial, seq, seed, withWeapon = false) {
  let swings = 0, armedDamage = 0;
  let st = { ...initial, run: { ...initial.run, seed } };
  const counts = initial.members.map(() => 0);
  while (!st.over && st.round <= 10) {
    assert(st.log.length < 100);
    const q = Q.beatQuestTurnNow(st);
    if (q.who === 'foe') { st = Q.beatQuestTurnApply(st, perf, null); continue; }
    const m = st.members[q.i], pattern = seq[q.i], k = Number(pattern[counts[q.i]++ % pattern.length]);
    const choices = withWeapon ? [m.techs[2], m.techs[k]].filter(Boolean) : [m.techs[k], m.techs[1 - k]];
    const id = choices.find(x => Q.beatQuestTechCost(Q.beatQuestTechById(m.sp, x, m)) <= m.guts);
    if (id && id === m.techs[2]) swings++;
    const before = st.dealt;
    st = Q.beatQuestTurnApply(st, id ? perf : 0, id || Q.BEAT_QUEST_REST_ID);
    // 斧を持つ仲間が出した合計。斧の合間の初期技も含め、応援役自身の一撃は除く。
    if (withWeapon && m.techs[2]) armedDamage += st.dealt - before;
  }
  assert.equal(st.round, 11, "10ラウンド未満で終了");
  const hp = st.members.reduce((s,m) => s + Math.max(0,m.hp) / m.hpMax, 0) / st.members.length;
  return { d: st.dealt, hp: hp * 100, swings, armedDamage };
}
const mean = (list, key) => list.reduce((n,x) => n + x[key], 0) / list.length;
const avg = list => ({ d: mean(list, 'd'), hp: mean(list, 'hp') });
const byDamage = (a,b) => b.d - a.d || b.hp - a.hp;
const order = ['0','1','01','10','011','100','001','110','1000','0111'];
function trials(st, seq, count, offset) {
  return avg(Array.from({length:count}, (_,i) => play(st, seq, offset + i)));
}
const all = Object.keys(roster);
const list = all.filter(sp => !roster[sp].trial);
assert.equal(list.length,28);
assert.deepEqual(all.slice().sort(),Object.keys(base.BEAT_QUEST_ARM_CAN).sort());
const stage = 5;
function single(sp) {
  const st = prepare([sp],stage);
  const tests = order.map(p => ({ p, ...trials(st, [p], 12, 1) }));
  const best = tests.sort(byDamage)[0];
  const safe = tests.filter(x => x.d >= best.d * .85).sort((a,b) => b.hp-a.hp || byDamage(a,b))[0];
  const run = p => trials(st,[p],48,100);
  return { sp, ...run(best.p), p:best.p, safe:run(safe.p), safeP:safe.p, a:run('0'), b:run('1') };
}
// 補足。重い武器の合間にどちらの初期技を使うか。斧の技を優先し、両方使えなければ休む。
function axes(group, fallback) {
  const st = prepare(group, stage);
  const seq = st.members.map(m => {
    if (m.sp === 'Melody' || m.sp === 'Orihime') return String(fallback);
    assert(Q.BEAT_QUEST_ARM_CAN[m.sp].includes('axe'));
    const t = Q.beatQuestArmTech({ uid: 'axe' + m.sp, form: 'axe', tier: 1, rarity: 'N', plus: 0, dup: 0 }, m.sp);
    m.wt[t.id] = t;
    m.techs.push(t.id);
    return group.length === 1 ? String(fallback) : '1';
  });
  const runs = Array.from({ length: 48 }, (_, i) => play(st, seq, 100 + i, true));
  return { group, fallback, ...avg(runs), swings: mean(runs, 'swings'), armedDamage: mean(runs, 'armedDamage') };
}
if (process.argv.includes('--abilities')) {
  const run = require('./beat-quest-all-monsters-abilities');
  const { worth } = require(path.join(dir, 'worth.js'));
  const result = run({ Q, beforeQ: measure(false, false), roster, changes, weapons, abilities, worth, prepare, perf });
  console.log(JSON.stringify(result, null, 2));
  return;
}
if (process.argv.includes('--chapter') || process.argv.includes('--names')) {
  const result = process.argv.includes('--names') ? weapons.check(Q, roster)
    : require('./beat-quest-all-monsters-chapter')({
      Q, beforeQ: measure(initialComparison, false), roster, weapons, perfOf, reference16, initialComparison, changes,
      aid: abilities.aid
    });
  console.log(JSON.stringify(result, null, 2));
  return;
}
if (process.argv.includes('--solo')) {
  console.log(JSON.stringify(all.map(single).sort(byDamage), null, 2));
  return;
}
const mixed = [['Golem'], ['Mitarashi'], ['Ham'], ['Golem','Mitarashi','Melody'], ['Golem','Mitarashi','Orihime']]
  .flatMap(group => [0,1].map(i => axes(group, i)));
if (process.argv.includes('--axes')) {
  console.log(JSON.stringify(mixed, null, 2));
} else {
  compare();
}

function compare() {
  const solo = all.map(single).sort(byDamage);
  const results = Object.fromEntries(solo.map(x => [x.sp,x]));
  const candidates = new Map();
  function add(group, why) {
    const key = group.slice().sort().join('/');
    if (new Set(group).size === 3 && !candidates.has(key))
      candidates.set(key, {group,why});
  }
  const top = solo.slice(0,6).map(x=>x.sp);
  for (let i=0;i<top.length;i++) for (let j=i+1;j<top.length;j++)
    for (const sp of all) add([top[i],top[j],sp],'火力上位の2体に1体');
  const has = (...keys) => all.filter(sp => roster[sp].techs.some(r => keys.some(k=>r[k])));
  for (const a of has('atkUp','teamGuts','heal','regen')) for (const b of has('defDown','atkDown','stagger'))
    for (const c of top.slice(0,3)) add([a,b,c],'支援と弱体に主力');
  for (const a of has('perWeak','vsDefDown','spendWeak')) for (const b of has('defDown','atkDown'))
    for (const c of top.slice(0,3)) add([a,b,c],'弱体から追撃');
  const cycle = ([a,b,c]) => [[a,b,c],[b,c,a],[c,a,b],[a,c,b],[c,b,a],[b,a,c]];
  function team({group,why}) {
    const tests = [];
    for (const g of cycle(group)) {
      const st = prepare(g,stage);
      const soloPlan = g.map(sp => results[sp].p);
      const support = g.map((sp,i) => {
        const j = roster[sp].techs.findIndex(r=>r.atkUp||r.teamGuts||r.defDown||r.atkDown||r.heal||r.regen);
        if (j < 0) return soloPlan[i];
        return String(j) + String(1-j).repeat((roster[sp].techs[j].turns || 1)-1);
      });
      for (const seq of (soloPlan.join() === support.join() ? [soloPlan] : [soloPlan,support])) {
        tests.push({ group:g, why, seq, ...trials(st,seq,3,1) });
      }
    }
    const x = tests.sort(byDamage)[0];
    return { ...x, ...trials(prepare(x.group,stage),x.seq,12,100) };
  }
  const teams = [...candidates.values()].map(team).sort(byDamage);
  for (const x of teams.slice(0,40)) Object.assign(x, trials(prepare(x.group,stage),x.seq,48,100));
  teams.sort(byDamage);
  const control = ['Mocchi','Tiger','Suezo'];
  const ref = team({group:control,why:'体験版'});
  Object.assign(ref, trials(prepare(ref.group,stage),ref.seq,48,100));

  // 比較用の3体は型平均と中央値の母集団から外す。
  const sample = solo.filter(x => !roster[x.sp].trial);
  const mid = (sample[13].d + sample[14].d) / 2;
  const types = [...new Set(list.map(s => roster[s].type))].map(type => {
    const group = sample.filter(x => roster[x.sp].type === type);
    return { type, count: group.length, ...avg(group), safe: avg(group.map(x => x.safe)) };
  });
  for (const x of solo) {
    x.name = roster[x.sp].name;
    x.type = roster[x.sp].type;
    x.mark = roster[x.sp].trial ? '比較用' : x.d > mid * 1.2 ? '強め' : x.d < mid * .9 ? '弱め' : '標準';
  }
  assert.equal(types.length, 6);
  assert(teams.length >= 10 && teams.length < all.length * (all.length - 1) * (all.length - 2) / 6);
  console.log(JSON.stringify({ mixed, types, solo, ref, top: teams.slice(0, 10), teams }, null, 2));
}
