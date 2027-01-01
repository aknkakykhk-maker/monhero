#!/usr/bin/env node
// 港のボスの特徴(社長 2026-12-31 r1226-581〜583): シールド・割るほど強くなる・1回だけ時を巻きもどす・満ち潮で張り直す。計算だけ・保存なし
//   node tools/mode/beat-quest-port-trait-check.js
'use strict';
const { Q, seedOf, begin, advance } = require('./beat-quest-port-run'), { fixed } = require('./beat-quest-port-teams');
let ng = 0; const ok = (n, v, more = '') => { if (!v) ng++; console.log(`${v ? 'OK' : 'NG'} ${n}${more ? ` (${more})` : ''}`); };
const boss = (no) => { const team = fixed(no, 3, 0); let b = begin(team, { no, seed: seedOf(0, no) }); for (let s = 0; s < 2; s++) b = advance(team, { ...b, over: 'win', run: { ...b.run, settled: s } }); b.members.forEach((m) => { m.hp = m.hpMax = 1e6; }); return b; };
const HIT = { rate: 0.8, crit: false, marv: 0.6, just: 0.18, mJ: 12, nJ: 20, done: true };
const attackOf = (b) => { const m = b.members[Q.beatQuestTurnNow(b).i]; m.guts = 99; return m.techs.find((id) => { const t = Q.beatQuestTechById(m.sp, id, m); return t && !t.help && t.power > 0; }); };
// 味方の攻撃を1回。set … 直前に状態を変える
const strike = (b, set) => { for (let g = 0; g < 12 && !(Q.beatQuestTurnNow(b).who === 'ally' && attackOf(b)); g++) b = Q.beatQuestTurnApply(b, { ...HIT, rate: 1 }, Q.beatQuestTurnNow(b).who === 'ally' ? Q.BEAT_QUEST_REST_ID : null); if (set) set(b.foe); const hp = b.foe.hp, next = Q.beatQuestTurnApply(b, HIT, attackOf(b)); return { b: next, lost: hp - next.foe.hp, log: next.log.filter((l) => l.k === 'ally').at(-1) }; };
{
  const a = boss(11); ok('第11話: シールドを1枚まとって始まり、札に出る', a.foe.port.sh > 0 && a.foe.port.layers === 1 && Q.beatQuestPortTraitMarks(a).some((x) => x.t === 'シールド'));
  const h = strike(a); ok('シールドがある間は、ライフが減らない', h.lost === 0 && h.log.shield === 'hold' && h.b.foe.port.sh < h.b.foe.port.shMax, JSON.stringify(h.log.shield));
  const k = strike(boss(11), (f) => { f.port.sh = 1; }); ok('割った一撃の余りは、ライフへ通らない', k.lost === 0 && k.log.shield === 'break' && !k.b.foe.port.layers);
  const n = strike(k.b); ok('割れた後は、ふつうにライフが減る', n.lost > 0 && !n.log.shield);
}
{
  const r = strike(boss(12), (f) => { f.hp = 1; }); ok('第12話: 倒した瞬間に、時を巻きもどして半分のライフで立ち上がる', !r.b.over && r.b.foe.hp === Math.round(r.b.foe.hpMax * 0.5) && r.log.revive === r.b.foe.hp && r.b.foe.port.rage > 0);
  const s = strike(r.b, (f) => { f.hp = 1; }); ok('巻きもどすのは1回だけ', s.b.over === 'win' && !(s.b.foe.hp > 0));
}
{
  let b = boss(13), rage = []; ok('第13話: シールドは3枚', Q.beatQuestPortTraitMarks(b).some((x) => x.t === 'シールド 3枚'));
  for (let i = 0; i < 3; i++) { b = strike(b, (f) => { f.port.sh = 1; }).b; rage.push(b.foe.port.rage); }
  ok('1枚割るごとに攻撃が上がり、3枚で無くなる', !(b.foe.port.sh > 0) && rage.every((v, i) => Math.abs(v - Q.BEAT_QUEST_PORT_TRAIT[13].rage * (i + 1)) < 1e-9), rage.join('/'));
}
{
  let b = boss(18); const up = []; b.foe.port.sh = 0; b.foe.port.layers = 0;
  for (let g = 0, at = b.round; g < 60 && b.round <= 6 && !b.over; g++) { b = Q.beatQuestTurnApply(b, { ...HIT, rate: 1 }, Q.beatQuestTurnNow(b).who === 'ally' ? Q.BEAT_QUEST_REST_ID : null); if (b.round !== at) { at = b.round; up.push([b.foe.el, b.foe.port.sh > 0]); b.foe.port.sh = 0; } }
  ok('第18話: 満ち潮(水)になるたびに張り直し、引き潮では張らない', up.length >= 4 && up.every(([el, on]) => on === (el === 'water')), JSON.stringify(up));
}
ok('第11〜20話のほかのボスは、シールドを持たない', [12, 14, 15, 16, 17, 19, 20].every((no) => !(boss(no).foe.port.sh > 0)));
ok('倒した後と、特徴の無いボスには札を出さない', !Q.beatQuestPortTraitMarks({ ...boss(11), over: 'win' }).length && !Q.beatQuestPortTraitMarks(boss(19)).length);
console.log(ng ? `\nNG ${ng}件` : '\nすべて OK'); process.exit(ng ? 1 : 0);
