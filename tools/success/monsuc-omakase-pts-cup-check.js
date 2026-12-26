#!/usr/bin/env node
// モンヒロサクセス: おまかせ育成の能力ポイント・ミドル7月の副タイプの杯・「どんより」の間のブリーダーライセンス(社長 2026-12-26 r1223-989・990・996・997)
//   node tools/success/monsuc-omakase-pts-cup-check.js
// ① ミドル7月に、主タイプの杯がそのまま・副タイプの杯が1つだけ増える。ほかのターンは増えない
// ② 途中の育成でも、前からある大会の並び・名前・賞金・ライバル・相手・勝ったあとの記録が変わらない
//    (くらべる相手は「副タイプの無い」同じ種類。副タイプの杯をライバルのくじの前に足すと、ここが落ちる)
// ③ 副タイプの杯で優勝すると、そのタイプの記念大会に出られる
// ④ おまかせ育成は4ターンごとに能力ポイントを振る。自分で育てる育成では勝手に振らない
// ⑤ 「どんより」の間はブリーダーライセンスだけ使えず、減らない。画面に理由が出る
'use strict';
const fs = require('fs'); const path = require('path'); const vm = require('vm');
const { ROOT, CORE, loadDeps, depsFor } = require('./load');
const deps = loadDeps(); const make = (d) => require(CORE).create(depsFor(d));
const TYPES = deps.MONSTER_TYPE_OF; const C = make(deps);
const OLD = make({ ...deps, MONSTER_TYPE_OF: Object.fromEntries(Object.entries(TYPES).map(([k, t]) => [k, { ...t, sub: t.main }])) }); // 副タイプの杯が出ない芯
const clone = (x) => JSON.parse(JSON.stringify(x)); const J = JSON.stringify;
const part = (f) => fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts', f), 'utf8');
let ng = 0; let n = 0; const seen = new Set();
const ok = (c, m, d = '') => { n += 1; if (!c) { ng += 1; if (!seen.has(m)) { seen.add(m); console.log(`NG: ${m}${d ? ` — ${d}` : ''}`); } } };
const RV = [{ id: 'a', kind: 'aid', breeder: 'きき', name: 'もっさまん', species: 'Mocchi' }, { id: 'b', kind: 'friend', breeder: 'ゆう', name: 'いわお', species: 'Golem' }, { id: 'c', kind: 'aid', breeder: 'あつ', name: 'とら', species: 'Tiger' }];
const B4 = { assistFit: true, rankBeta3: true, rankBeta4: true, uketsugu3: true, hpAssist3: true, aidSkill3: true, aidSkill2: true };
const JUL = Array.from({ length: C.TOTAL_TURNS }, (_, i) => i + 1).find((t) => C.periodOf(t).key === 'middle' && C.periodOf(t).at === 7);
const subOf = (sp) => { const t = TYPES[sp]; return t && t.sub && t.sub !== t.main ? t.sub : null; };
const bare = (c) => { const { entry, ...x } = c; return x; };
ok(JUL > 0, '① ミドル7月のターンが見つからない');

// ①②③
let subs = 0; let typed = 0; let rivals = 0; let same = 0;
for (const sp of C.speciesList) {
  const sub = subOf(sp); if (sub) subs += 1; if (TYPES[sp]) typed += 1;
  for (let i = 0; i < 12; i++) {
    const s0 = { ...C.newRun({ id: `pc-${sp}-${i}`, species: sp, aid: ['mua', 'kiki', 'momosuke'][i % 3], team: [], rivals: RV, ...(i % 2 ? B4 : {}) }), debutWon: true };
    for (let turn = 1; turn <= C.TOTAL_TURNS; turn++) {
      const s = { ...s0, turn }; const now = C.cupsOf(s); const old = OLD.cupsOf(s); const add = turn === JUL && sub ? 1 : 0;
      ok(now.length === old.length + add, '① 大会の数が違う', `${sp} ${turn}ターン目 ${old.length}→${now.length}`);
      ok(J(now.slice(0, old.length).map(bare)) === J(old.map(bare)), '② 前からある大会の並び・賞金・ライバルが変わった', `${sp} ${turn}ターン目`); same += old.length;
      if (turn !== JUL) continue;
      rivals += old.some((c) => c.rival) ? 1 : 0;
      if (!TYPES[sp]) continue; // タイプの無い種類は、前からタイプの杯が出ない
      const main = now.find((c) => c.sys === TYPES[sp].main); ok(main && main.entry.ok, '① 主タイプの杯が出ない', sp);
      if (!add) continue;
      const c = now[now.length - 1];
      ok(c.sys === sub && c.star === 2 && c.entry.ok && c.prize === main.prize && /杯$/.test(c.name) && c.name !== main.name && !c.rival && c.subType === true && !old.some((x) => x.subType), '① 副タイプの杯が正しくない', `${sp} ${J(c)}`);
    }
  }
  if (!sub) continue;
  // 途中の育成(ミドル7月の手前まで優勝の記録がある)を、保存 → 読み直し → 7月の大会
  const mid = { ...C.newRun({ id: `pc-mid-${sp}`, species: sp, aid: 'mua', team: [], rivals: RV, ...B4 }), debutWon: true, turn: JUL, wonNow: ['str:1', 'derby:3'], wonBefore: ['normal:1'], pts: 90, fame: 5000, fameTotal: 5000 };
  const a = C.restore(clone(mid)); const b = OLD.restore(clone(mid));
  ok(J(a) === J(b) && J(a.wonNow) === J(mid.wonNow) && J(a.wonBefore) === J(mid.wonBefore) && a.pts === 90 && a.fame === b.fame, '② 途中の育成を読み直すと記録が変わる', sp);
  const go = (X, s, sys) => { const c = X.cupsOf(s).find((x) => x.sys === sys); const r = X.act(s, { kind: 'cup', id: c.id }); if (!r.out.ok) return null; const e = X.endTurn(r.state).state; if (!e.battle || e.battle.sys !== sys) return null; const foes = X.opponents(e); return { foes, st: X.settle(e, true).state }; };
  const p = go(C, a, TYPES[sp].main); const q = go(OLD, b, TYPES[sp].main);
  ok(p && q && p.foes.length > 0 && p.st.wonNow.includes(`${TYPES[sp].main}:2`) && J(p) === J(q), '② 主タイプの杯の相手か、勝ったあとの記録が変わった', sp);
  const w = go(C, a, sub); ok(w && w.st.wonNow.includes(`${sub}:2`), '③ 副タイプの杯に出て勝てない', sp);
  const gem = (s) => { for (let t = JUL + 1; t <= C.TOTAL_TURNS; t++) { const g = C.cupsOf({ ...s, turn: t, battle: null }).find((x) => x.sys === `gem_${sub}`); if (g) return g.entry.ok; } return null; };
  ok(w && gem(w.st) === true && gem(a) === false, '③ 副タイプの記念大会に出られない(または勝つ前から出られる)', sp);
}
ok(subs >= 20 && typed >= C.speciesList.length - 1 && rivals > 20 && same > 5000, '①② くらべた数が足りない', `${subs}種 ライバル${rivals} 大会${same}`);

ok(/cups\.filter\(\(c\) => !c\.subType\)\.length <= 3 [^?]*\? <MsxCupAhead/.test(part('56-monhero-success-r3-cup.jsx')), '① 副タイプの杯が増えた月に「この先 出られる大会」の欄が消える');

// ④
let ptTurns = 0;
{
  const ctx = vm.createContext({ JSON, Math, Object, Array, Number, String, Boolean, Set });
  vm.runInContext(`${part('56-monsuc-omakase-ai.jsx')};globalThis.__p = msxOmaPlay;`, ctx);
  for (const policy of ['atk', 'def', 'bal']) for (let i = 0; i < 3; i++) {
    const calls = []; const S = { ...C, autoPts: (s) => { const r = C.autoPts(s); calls.push({ t: s.turn, over: !!s.over, left: r.state.pts, before: s.pts }); return r; } };
    const s0 = C.newRun({ id: `pc-oma-${i}`, species: 'Mocchi', aid: 'mua', team: [], ...B4, muaHalf: true });
    const run = () => ctx.__p(S, s0, { policy, fight: (s) => ({ won: (s.turn + i) % 3 !== 0 }) });
    const r = run(); const mid = calls.slice(0, -1); const max = Math.floor(Math.min(r.s.turn, C.TOTAL_TURNS) / 4);
    ok(!r.err && mid.length >= max - 1 && mid.length <= max && mid.every((c, k) => c.t === (k + 1) * 4 && !c.over), '④ 4ターンごとに振っていない', `${policy} ${mid.map((c) => c.t).join()}`);
    ok(mid.some((c) => c.before > 0) && calls.every((c) => c.left === 0 || c.left < c.before || c.before === 0), '④ 振っても能力ポイントが減らない', policy); ptTurns += mid.length;
    calls.length = 0; ok(J(run()) === J(r), '④ 同じ育成をもう1度計算すると結果が変わる', policy);
  }
  let s = { ...C.newRun({ id: 'pc-self', species: 'Mocchi', aid: 'mua', team: [], ...B4 }), pts: 90, turn: 7 };
  for (let t = 0; t < 3; t++) { const x = C.act(s, { kind: 'rest' }); s = C.endTurn(x.state).state; if (s.battle || s.over) break; }
  ok(s.turn > 7 && s.pts >= 90, '④ 自分で育てる育成で、能力ポイントが勝手に減る', String(s.pts));
}

// ⑤
{
  const base = { ...C.newRun({ id: 'pc-lic', species: 'Mocchi', aid: 'mua', team: [], ...B4 }), ama: 10, fear: 10, turn: 14, debutWon: true };
  const during = Object.keys(C.ITEMS).filter((k) => C.ITEMS[k].use === 'during');
  const fine = { ...clone(base), yosu: {}, bag: Object.fromEntries(during.map((k) => [k, 1])) }; const gloomy = { ...clone(fine), yosu: { utsu: { visits: 0 } } };
  const r0 = C.useItem(fine, 'license'); ok(C.itemUsable(fine, 'license') && r0.out.ok && r0.state.ama > 10 && r0.state.fear > 10 && !(r0.state.bag.license > 0), '⑤ ふだんのライセンスが使えない');
  const r1 = C.useItem(gloomy, 'license'); ok(!C.itemUsable(gloomy, 'license') && !r1.out.ok && r1.out.why === 'utsu' && J(r1.state) === J(gloomy), '⑤ 「どんより」の間にライセンスが使える・減る', J(r1.out));
  const stop = during.filter((k) => C.itemUsable(fine, k) && !C.itemUsable(gloomy, k)); ok(stop.join() === 'license', '⑤ ライセンスのほかも止まる', stop.join());
  const sabori = { ...clone(fine), yosu: { sabori: { visits: 0 } } }; ok(C.itemUsable(sabori, 'license'), '⑤ サボりグセでもライセンスが止まる');
  const MAIN = part('56-monhero-success-main.jsx');
  ok(/'「どんより」の間は使えない'/.test(MAIN) && /blocked \? whyNot/.test(MAIN) && /whyNot \|\| '育成中、いつでも使える'/.test(MAIN), '⑤ 使えない理由が画面(ボタンと札)に無い');
}
if (ng) { console.log(`おまかせの能力ポイント・副タイプの杯・ライセンス: ${ng} 件の違い(${n} 件中)`); process.exit(1); }
console.log(`✓ おまかせの能力ポイント・副タイプの杯・ライセンス: ${n} 件すべて合格(副タイプのある ${subs} 種・くらべた大会 ${same}・途中で振った回数 ${ptTurns})`);
