#!/usr/bin/env node
// 移動攻撃(2026-12-07 r1207-003 A)の見張り。
//   ① moveAttack を渡さない試合は手の候補に出ない・オートの結果も渡したときと別物にならない(フレンド対戦のサーバは渡さない)
//   ② 移動攻撃を選ぶと、その手番で1歩動き、移動の分＋技の分のガッツが減る。技は相手の次の手のあとに出る(why:'moveAtk')
//   ③ 相手が動いて間合いがずれても、選んだ技がそのまま出る。ずれた数(off)だけ命中が下がる(1つ ×0.75・2つ ×0.5。社長 2026-12-31 r1226-578)
//   ④ 手の列から同じ所まで見返せる(replay)
//   ⑤ CPU も使う(数の多い試合で1回以上)
'use strict';
const fs = require('fs');
const path = require('path');
const { load, makeUnit } = require('./load.js');
const { data, engine } = load();
const catalog = engine.buildCatalog(data);
const ids = Object.keys(catalog.species);
let ng = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${ok || info == null ? '' : ' — ' + JSON.stringify(info)}`); if (!ok) ng++; };

const mkInput = (seed, extra, rng) => {
  const a = makeUnit(engine, catalog, rng, { species: ids[Math.floor(rng() * ids.length)] });
  const b = makeUnit(engine, catalog, rng, { species: ids[Math.floor(rng() * ids.length)] });
  b.stats = { ...a.stats };
  return { seed, catalog, balance: 'A', statMax: 99999, judgeTie: 'B', antiStall: true, cpuFocus: true, ...extra,
    teamA: { assistantId: 'atsu', tactics: 50, members: [a] }, teamB: { assistantId: 'atsu', tactics: 50, members: [b] } };
};

// ①
{
  const rng = engine.makeRng('mac-1');
  const inp = mkInput('mac-1', {}, rng);
  const m = engine.createMatch({ ...inp, control: { A: 'human' } });
  const o = m.pending();
  check('① moveAttack を渡さない試合の手番には移動攻撃が出ない', o && o.kind === 'act' && o.moveAtk === undefined, o && Object.keys(o));
  const serve = fs.readFileSync(path.join(__dirname, '..', '..', 'supabase', 'functions', 'masmon-pvp', 'serve.js'), 'utf8')
    + fs.readFileSync(path.join(__dirname, '..', '..', 'supabase', 'functions', 'masmon-pvp', 'core.js'), 'utf8');
  check('① フレンド対戦のサーバは moveAttack・cpuFocus を渡さない', !/moveAttack|cpuFocus/.test(serve));
}

// ②③④
{
  let declared = 0, fired = 0, gutsOk = 0, distOk = 0, after = 0, replayOk = 0, tried = 0;
  for (let i = 0; i < 300 && declared < 40; i++) {
    const rng = engine.makeRng('mac-2-' + i);
    const inp = mkInput('mac-2-' + i, { moveAttack: true }, rng);
    const m = engine.createMatch({ ...inp, control: { A: 'human' } });
    let o, g = 0, picked = null;
    while ((o = m.pending()) && g++ < 400) {
      if (o.kind !== 'act') { m.choose(o.enter.find(x => x.ok)); continue; }
      const ma = !picked && o.moveAtk ? o.moveAtk.filter(x => x.ok)[0] : null;
      if (ma) {
        tried++;
        const before = { guts: o.guts, dist: o.dist, n: m.log.length };
        const r = m.choose({ type: 'moveAtk', step: ma.step, key: ma.key });
        if (!r || !r.ok) continue;
        declared++; picked = ma;
        const row = m.log.slice(before.n).find(e => e.ev === 'move' && e.side === 'A' && e.why === 'moveAtk');
        if (row && row.guts === Math.max(0, before.guts - ma.moveGuts - ma.techGuts)) gutsOk++;
        if (row && row.to === before.dist + ma.step) distOk++;
        // 技の行は、B の手の行より後
        const rest = m.log.slice(before.n);
        const ti = rest.findIndex(e => e.ev === 'tech' && e.side === 'A' && e.why === 'moveAtk');
        const bi = rest.findIndex(e => e.side === 'B' && ['tech', 'move', 'guard', 'charge', 'blow', 'swap'].includes(e.ev));
        // 撃つ側の次の手より前(ふつうは相手の手のあと。順番で自分の手番が続くときは、その手番の前)
        const ai = rest.findIndex((e, k) => k > 0 && e.side === 'A' && ['tech', 'move', 'guard', 'charge', 'blow', 'swap'].includes(e.ev) && !(e.ev === 'tech' && e.why === 'moveAtk'));
        if (ti >= 0) { fired++; if ((bi >= 0 && bi < ti) || ai < 0 || ti < ai) after++; }
        continue;
      }
      const ready = o.tech.filter(t => t.ok)[0];
      m.choose(ready || (o.charge.ok ? o.charge : o.guard));
    }
    if (picked) {
      const rp = engine.replay({ ...inp, control: { A: 'human' } }, m.choices());
      if (rp && rp.match && JSON.stringify(rp.match.log) === JSON.stringify(m.log)) replayOk++;
    }
  }
  check(`② 移動攻撃を選べる(${declared} 回)`, declared >= 20, { tried, declared });
  check('② その手番で1歩動き、移動の分＋技の分のガッツが減る', gutsOk === declared && distOk === declared, { declared, gutsOk, distOk });
  check('② 技は相手の次の手のあと(自分の手番が続くときはその前)に出る', fired > 0 && after === fired, { fired, after });

  check('④ 手の列から同じ記録に見返せる', replayOk === declared, { replayOk, declared });
}

// ③ 両方を人にして、移動攻撃のあと相手が1歩動く
{
  let off = 0, stay = 0, bad = 0, hitOff = 0; const sums = { 0: [0, 0], 1: [0, 0] };
  for (let i = 0; i < 900 && off < 60; i++) {
    const rng = engine.makeRng('mac-3-' + i);
    const inp = mkInput('mac-3-' + i, { moveAttack: true }, rng);
    inp.teamA.members[0].techs = inp.teamA.members[0].techs.slice(0, 2 + (i % 4));
    const m = engine.createMatch({ ...inp, control: { A: 'human', B: 'human' } });
    let o, g = 0, decl = null;
    while ((o = m.pending()) && g++ < 60) {
      if (o.kind !== 'act') { m.choose(o.enter.find(x => x.ok)); continue; }
      if (o.side === 'A' && !decl && o.moveAtk) {
        if (o.moveAtk.some(x => Math.abs(x.to - o.dist) !== 1) || o.moveAtkOff !== 0.25) bad++;   // 選べるのは隣の間合いだけ
        const ma = o.moveAtk.filter(x => x.ok)[0];
        if (ma && m.choose({ type: 'moveAtk', step: ma.step, key: ma.key }).ok) { decl = ma; continue; }
      }
      if (o.side === 'B' && decl) {
        const n0 = m.log.length;
        const mv = o.move.filter(x => x.ok)[i % 2] || o.move.find(x => x.ok);
        if (mv) m.choose(mv); else m.choose(o.charge.ok ? o.charge : o.guard);
        const t = m.log.slice(n0).find(e => e.ev === 'tech' && e.side === 'A' && e.why === 'moveAtk');
        if (t) {
          if (t.move !== decl.key || t.whiff || t.switched) bad++;
          const k = t.off || 0; if (k) { off++; if (t.hit) hitOff++; } else stay++;
          if (k <= 1) { sums[k][0] += t.p; sums[k][1] += decl.p; }
        }
        break;
      }
      const ready = o.tech.filter(t => t.ok)[0];
      m.choose(ready || (o.charge.ok ? o.charge : o.guard));
    }
  }
  const r0 = sums[0][0] / sums[0][1], r1 = sums[1][0] / sums[1][1];
  check(`③ 相手が動いても、選んだ技がそのまま出る(ずれ ${off} 回・そのまま ${stay} 回)`, off >= 20 && bad === 0, { off, stay, bad });
  check(`③ ずれても当たることがある(${hitOff} 回)`, hitOff >= 1, { hitOff });
  check(`③ 1つずれた命中は、選んだときの表示の約0.75倍(${r1.toFixed(2)} 倍)`, r1 > 0.68 && r1 < 0.82, { r0, r1 });
}

// ⑤
{
  let cpu = 0;
  for (let i = 0; i < 400 && !cpu; i++) {
    const rng = engine.makeRng('mac-5-' + i);
    const inp = mkInput('mac-5-' + i, { moveAttack: true }, rng);
    for (const t of [inp.teamA, inp.teamB]) t.members[0].techs = t.members[0].techs.slice(0, 2 + (i % 3));
    const r = engine.simulate(inp);
    cpu += r.log.filter(e => e.ev === 'tech' && e.why === 'moveAtk').length;
  }
  check('⑤ CPU も移動攻撃を使う', cpu > 0, { cpu });
}
console.log(ng ? `${ng} 件 NG` : 'すべて OK');
process.exit(ng ? 1 : 0);
