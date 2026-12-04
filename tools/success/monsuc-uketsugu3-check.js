#!/usr/bin/env node
// モンサクのアシモン「受け継ぐもの」(第3話)の作り直し・β3 の試し(r1119-005・2026-11-29 社長「β3に含める」)の見張り。
//   (1) 起きる条件: その子の親密度100・助手の親密度80以上・その札でその子と友情タッグが起きたときに50%
//   (2) 覚える技は教える子の技そのもの(種の表に無い技も、元の種 techFrom ごと覚える)
//   (3) 教える技は持ち主が選ぶ(teachTech・新しいキー mh_monsuc_teach_v1)
//   ★既定は切: newRun に uketsugu3: true を渡したときだけ育成に uk3 を持つ。切の育成は今の公開版と同じ動き。
//
//   node tools/success/monsuc-uketsugu3-check.js               … 切の決まり・入の決まり・試合の芯・画面の配線
//   node tools/success/monsuc-uketsugu3-check.js --base <rev>  … さらに、その版の芯と同じ種・同じ手で回し、切の育成が1点も違わないかを突き合わせる
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { ROOT, CORE, load, loadDeps, depsFor } = require('./load');

const args = process.argv.slice(2);
const BASE = (() => { const i = args.indexOf('--base'); return i >= 0 ? args[i + 1] : null; })();
let ng = 0; let okN = 0;
const ok = (c, msg) => { if (c) okN += 1; else { ng += 1; console.log(`NG: ${msg}`); } };

const { SUC } = load();
const bl = require('../masmon-battle/load.js').load();
const K = SUC.KEYS;

// ---- 編成の子(試し用。決まった値) ----
const statsOf = (v) => Object.fromEntries(K.map((k, i) => [k, v + i * 40]));
const raised = (species, extra = {}) => ({ kind: 'raised', species, stats: statsOf(600), loy: 90, pop: 60, lv: 40, techs: SUC.techsOf(species).map(t => t.id).slice(0, 5), ...extra });
const SP = SUC.speciesList.filter(sp => SUC.techsOf(sp).length >= 4 && bl.catalog.species[sp]);
const teamOf = (i, species) => [0, 1, 2, 3, 4].map(j => raised(SP[(i + j + 1) % SP.length] === species ? SP[(i + j + 7) % SP.length] : SP[(i + j + 1) % SP.length]));

// ---- かんたんな回し方(同じ手を2つの芯で打つ) ----
const drive = (E, s0, hook) => {
  let s = s0; let guard = 0; const steps = [];
  const push = (tag, st, out) => steps.push(JSON.stringify([tag, st, out || null]));
  while (!s.over && guard++ < 240) {
    if (s.battle) { const n = E.opponents(s).length; const r = E.settle(s, Array(n).fill(true)); s = r.state; push('settle', s, r.out); if (s.mealReady && !s.over) { const o = E.mealOpts(s); if (o[0]) { const m = E.meal(s, o[0]); s = m.state; push('meal', s, m.out); } } continue; }
    if (E.storyDue(s) !== null) { const r = E.storyStep(s, 'a'); s = r.state; push('story', s, r.out); }
    const v = E.peek(s);
    let a = { kind: 'rest' };
    if (v.can.includes('retry')) a = { kind: 'retry' };
    else if (v.can.includes('cond')) a = { kind: 'cond' };
    else if (v.can.includes('train') && s.hp > s.hpMax * 0.35) {
      // 編成の子がいちばん多く来た札(タッグが起きやすい)
      const best = K.map(k => ({ k, c: v.cards[`train:${k}`] })).filter(x => x.c).sort((x, y) => y.c.members.length - x.c.members.length || x.k.localeCompare(y.k))[0];
      a = { kind: 'train', stat: best ? best.k : 'pow' };
    }
    const card = a.kind === 'train' ? v.cards[`train:${a.stat}`] : null;
    const r = E.act(s, a); s = r.state; push('act', s, r.out);
    if (hook) hook(s, r.out, card);
    if (s.last && ['train', 'shugyo'].includes(s.last.kind)) { const rr = E.react(s, 0); s = rr.state; }
    if (E.issaComes(s)) s = E.issa(s, 'hp').state;
    const e = E.endTurn(s); s = e.state; push('end', s, e.out);
  }
  return { s, steps };
};
const startOf = (E, i, extra = {}) => { const sp = SP[i % SP.length]; return E.newRun({ id: `uk3-${i}`, species: sp, aid: E.AIDS[i % E.AIDS.length], team: teamOf(i, sp), aidBondLv: 10, ...extra }); };

// ===== 1. 切(今の公開版) =====
{
  let st3 = 0;
  for (let i = 0; i < 12; i++) {
    const s0 = startOf(SUC, i);
    ok(s0.uk3 === undefined, '切の育成に uk3 が付く');
    const { s } = drive(SUC, s0, (st, out) => {
      if (out && out.event && out.event.story === 3) st3 += 1;
      ok(!(out && out.teach), '切の育成で第3話に teach(β3 の明細)が出る');
    });
    ok(s.uk3 === undefined && s.techFrom === undefined, `切の育成に uk3 / techFrom が残る(${i})`);
    const own = SUC.techsOf(s.species).map(t => t.id);
    ok(s.techs.every(t => own.includes(t)), `切の育成で種の表に無い技を覚えた(${i}): ${s.techs.join(',')}`);
    const back = SUC.restore(JSON.parse(JSON.stringify(s)));
    ok(back && back.uk3 === undefined, '切の育成を読み直すと uk3 が付く');
  }
  ok(st3 > 0, '切の回しで第3話が1度も起きない(検査の回し方が弱い)');
}

// ===== 2. 入(β3 の試し) =====
{
  // (1) 起きる条件の表
  const s = startOf(SUC, 3, { uketsugu3: true });
  ok(s.uk3 === 1, 'uketsugu3: true で始めても uk3 が付かない');
  const g = (bond, aid, tag) => SUC.uk3Gate({ ...s, bond: s.bond.map((b, j) => (j === 0 ? bond : b)), aidBond: aid }, { tags: tag ? [0] : [] }, 0);
  ok(g(100, 80, true) === true, '親密度100・助手80・タッグで条件を満たさない');
  ok(g(99, 100, true) === false, '親密度99でも起きる');
  ok(g(100, 79, true) === false, '助手の親密度79でも起きる');
  ok(g(100, 100, false) === false, '友情タッグが起きていないのに起きる');
  ok(SUC.UK3.p === 0.5 && SUC.UK3.bond === 100 && SUC.UK3.aidBond === 80, `条件の数が社長の決めと違う: ${JSON.stringify(SUC.UK3)}`);

  // (2)(3) 教える技
  const j = startOf(SUC, 0, { uketsugu3: true });
  const me = j.species;
  const other = SP.find(sp => sp !== me && SUC.techsOf(sp).some(t => !SUC.techsOf(me).some(x => x.id === t.id)));
  const foreign = SUC.techsOf(other).filter(t => !SUC.techsOf(me).some(x => x.id === t.id));
  const mOther = SUC.memberOf(raised(other, { techs: foreign.slice(0, 3).map(t => t.id) }));
  const tk = SUC.teachSelf(j, mOther);
  ok(tk && tk.id && foreign.some(t => t.id === tk.id) && tk.from === other, `違う種の子から、その子の技そのもの(種の表に無い技)を教わらない: ${JSON.stringify(tk)}`);
  const pick = foreign[foreign.length > 1 ? 1 : 0].id;
  const mPick = SUC.memberOf(raised(other, { techs: foreign.slice(0, 3).map(t => t.id), teachTech: pick }));
  ok(mPick.teachTech === pick && SUC.teachSelf(j, mPick).id === pick, '持ち主が選んだ技を教えない');
  const mBad = SUC.memberOf(raised(other, { techs: foreign.slice(0, 2).map(t => t.id), teachTech: 'no_such_tech' }));
  ok(mBad.teachTech === undefined, '持っていない技を teachTech に読み込む');
  ok(SUC.teachSelf(j, SUC.memberOf({ kind: 'base', species: other })) === null, 'ベースモンが技を教える(熟練+10のままのはず)');
  const known = SUC.teachSelf({ ...j, techs: j.techs.concat([pick]) }, mPick);
  ok(known && known.id === null && known.why === 'known', 'もう覚えている技のとき、わけ known を返さない');
  const full = { ...j, techs: Array.from({ length: SUC.TECH_MAX }, (_, x) => `t${x}`) };
  ok(SUC.teachSelf(full, mPick) === null, '技がいっぱいでも教える');
  // 切の教え方(teachFrom)は今までどおり読み替えのまま
  const old = SUC.teachFrom(startOf(SUC, 0), mOther);
  ok(old === null || SUC.techsOf(me).some(t => t.id === old), `切の teachFrom が種の表に無い技を返す: ${old}`);

  // 回して、第3話が条件どおりにだけ起き、技そのものを覚え、保存して読み直しても残る
  let st3 = 0; let taughtForeign = 0; let badGate = 0;
  for (let i = 0; i < 40; i++) {
    const sp = SP[i % SP.length];
    const team = teamOf(i, sp).map((m) => ({ ...m, techs: SUC.techsOf(m.species).map(t => t.id).filter(id => !SUC.techsOf(sp).some(x => x.id === id)).slice(0, 4) }));
    const s0 = SUC.newRun({ id: `uk3on-${i}`, species: sp, aid: SUC.AIDS[i % SUC.AIDS.length], team, aidBondLv: 10, uketsugu3: true });
    s0.bond = s0.bond.map(() => 100); s0.aidBond = 100; s0.story = s0.story.map(() => 2); // 第3話の手前から(条件を満たしやすく)
    const { s } = drive(SUC, s0, (st, out, card) => {
      if (!(out && out.event && out.event.story === 3)) return;
      st3 += 1; const w = out.event.who;
      if (!(st.bond[w] >= 100 && st.aidBond >= 80 && card && card.tags.includes(w))) badGate += 1;
      ok(out.teach && typeof out.teach === 'object', '入の第3話に teach(教えた子・わけ)が無い');
      if (out.taught && st.techFrom && st.techFrom[out.taught]) taughtForeign += 1;
    });
    if (s.techFrom) {
      const back = SUC.restore(JSON.parse(JSON.stringify(s)));
      ok(back && back.uk3 === 1 && JSON.stringify(back.techFrom) === JSON.stringify(s.techFrom) && Object.keys(s.techFrom).every(id => back.techs.includes(id)), '受け継いだ技が、保存して読み直すと消える');
      ok(SUC.techsOfRun(back).length === back.techs.length, '受け継いだ技を techsOfRun で引けない');
    }
  }
  ok(st3 > 0, '入の回しで第3話が1度も起きない');
  ok(badGate === 0, `条件を満たさないのに第3話が起きた: ${badGate}回`);
  ok(taughtForeign > 0, '入の回しで種の表に無い技を1度も受け継がない');
  // 条件が欠けると起きない(親密度99で固定)
  {
    let n = 0;
    for (let i = 0; i < 12; i++) {
      const sp = SP[i % SP.length]; const s0 = SUC.newRun({ id: `uk3no-${i}`, species: sp, aid: SUC.AIDS[0], team: teamOf(i, sp), aidBondLv: 10, uketsugu3: true });
      s0.story = s0.story.map(() => 2); s0.aidBond = 70; // 助手の親密度が 80 に届かない
      let s = s0; for (let t = 0; t < 12 && !s.over && !s.battle; t++) { s.aidBond = 70; const v = SUC.peek(s); if (!v.can.includes('train')) break; const r = SUC.act(s, { kind: 'train', stat: 'pow' }); if (r.out && r.out.event && r.out.event.story === 3) n += 1; s = SUC.endTurn(SUC.react(r.state, 0).state).state; }
    }
    ok(n === 0, `助手の親密度が80未満でも第3話が起きた: ${n}回`);
  }
}

// ===== 3. 試合の芯(assistant-masmon-battle.js と写しの masmon-pvp) =====
{
  const I = bl.engine._internal; const me = SP[0]; const other = SP.find(sp => SUC.techsOf(sp).some(t => !SUC.techsOf(me).some(x => x.id === t.id)));
  const fid = SUC.techsOf(other).find(t => !SUC.techsOf(me).some(x => x.id === t.id)).id;
  const ids = SUC.techsOf(me).slice(0, 2).map(t => t.id).concat([fid]);
  const u = I.normalizeUnit({ species: me, stats: {}, techs: ids, techFrom: { [fid]: other } }, bl.catalog);
  const mv = I.buildMoves(bl.catalog, u.species, u.techs, u.mastery, u.techBoost, u.techFrom);
  ok(bl.engine.FEATURES.techFrom === true && mv.some(m => m.key === fid) && mv.length === 3, `受け継いだ技が試合の技にならない: ${mv.map(m => m.key).join(',')}`);
  const u0 = I.normalizeUnit({ species: me, stats: {}, techs: ids }, bl.catalog);
  ok(!u0.techFrom && I.buildMoves(bl.catalog, u0.species, u0.techs, u0.mastery, u0.techBoost, u0.techFrom).length === 2, '元の種を渡さないのに、表に無い技が試合に入る(今までと変わってしまう)');
  const pvp = fs.readFileSync(path.join(ROOT, 'supabase', 'functions', 'masmon-pvp', 'engine.js'), 'utf8');
  ok(pvp.includes('const foreignTechs = '), 'masmon-pvp の写しに techFrom の口が無い(ビルドで写し直していない)');
}

// ===== 4. 画面の配線(入はデバッグだけ・ランキングへ送らない・保存は新しいキー) =====
{
  const P = (f) => fs.readFileSync(path.join(ROOT, 'monster-hero', 'src', 'parts', f), 'utf8');
  const main = P('56-monhero-success-main.jsx');
  ok(/const b3 = typeof msxBeta3Rel === 'function' && msxBeta3Rel\(\);/.test(main) && /const uk3On = b3 \|\| \(!!debug && msxDbgUk3Read\(\)\)/.test(main) && /\.\.\.\(uk3On \? \{ uketsugu3: true \} : \{\}\)/.test(main), '「受け継ぐもの」β3 の入が β3 の公開の印かデバッグの入口だけになっていない');
  ok(/if \(run\.uk3 !== undefined\) return null;/.test(P('56-monsuc-rank.jsx')), 'β3 の試しの育成をランキングへ送ってしまう');
  const mm = P('56-monhero-success-mm.jsx');
  ok((mm.match(/msxTeachPickOn\(\) \? <MsxTeachPick/g) || []).length === 2 && /const msxTeachPickOn = \(\) => \(typeof msxBeta3Rel === 'function' && msxBeta3Rel\(\)\) \|\| \(typeof msxDbgUk3Read === 'function' && msxDbgUk3Read\(\)\);/.test(mm), '教える技の選びが、β3 の印の入のとき(マスモン・メモモンの2か所)だけになっていない');
  ok(/const MSX_TEACH_KEY = 'mh_monsuc_teach_v1';/.test(P('56-monhero-success-store.jsx')), '教える技の保存が新しいキー mh_monsuc_teach_v1 でない');
}

// ===== 5. 前の芯との突き合わせ(--base <rev>) =====
if (BASE) {
  const tmp = path.join(require('os').tmpdir(), `monsuc-uk3-base-${process.pid}.js`);
  fs.writeFileSync(tmp, execFileSync('git', ['show', `${BASE}:monster-hero/data/monhero-success.js`], { cwd: ROOT, maxBuffer: 64 << 20 }));
  const OLD = require(tmp).create(depsFor(loadDeps()));
  let diff = 0; let steps = 0;
  for (let i = 0; i < 16; i++) {
    const a = drive(OLD, startOf(OLD, i)); const b = drive(SUC, startOf(SUC, i));
    steps += a.steps.length;
    const at = a.steps.findIndex((x, k) => x !== b.steps[k]);
    if (at >= 0 || a.steps.length !== b.steps.length) { diff += 1; if (diff <= 2) console.log(`  違い: 育成 ${i} の ${at} 手目`); }
  }
  fs.unlinkSync(tmp);
  ok(diff === 0, `切の育成が ${BASE} の芯と違う: ${diff}/16`);
  console.log(`  ${BASE} の芯と ${steps} 手を突き合わせた`);
}

console.log(ng ? `NG ${ng}件(OK ${okN})` : `OK: 「受け継ぐもの」β3 の試し(切は今と同じ・入は条件と技そのもの・持ち主の選び) ${okN}項目`);
process.exit(ng ? 1 : 0);
