#!/usr/bin/env node
// 専用武器は元の役割を保つ。島の効果だけを1つずつ確認。通信・端末の記録なし。
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const src = ['turn', 'weapon', 'arm', 'island-arm'].map((name) => fs.readFileSync(path.resolve(__dirname, '../../monster-hero/src/parts/39-beat-quest-' + name + '.jsx'), 'utf8'));
const ctx = { visible: false, beatQuestIslandTryOn: () => ctx.visible };
const { table, recipes, of, role, apply, played, after, end, pierce, echo, fx, power, rows } = vm.runInNewContext(src.join('\n;\n') + '\n(' + [
  '{ table: BEAT_QUEST_ISLAND_UNIQUES, recipes: beatQuestIslandRecipes, of: beatQuestIslandUniqueOf, role: beatQuestArmRoleOf,',
  'apply:beatQuestIslandArmApply, played:beatQuestIslandPlayed, after:beatQuestIslandGearAfterFoe, end:beatQuestIslandGearRoundEnd,',
  'pierce:beatQuestIslandPierce, echo:beatQuestIslandEcho, fx:beatQuestGravityFx, power:beatQuestIslandPower, rows:beatQuestGravityRows }',
].join('') + ')', ctx);
const chapters = (hi) => ({ cleared: Array.from({ length: hi }, (_, j) => j + 1) });
const want = [[2, 25, 24], [1, 13, 12], [1, 12, 18], [2, 8, 28], [3, 27, 34], [1, 14, 12], [2, 16, 18], [3, 30, 42], [1, 12, 10], [1, 8, 18]];
assert.equal(recipes(chapters(30)).length, 0); ctx.visible = true;
assert.equal(recipes(chapters(20)).length, 0);
assert.equal(Object.keys(table).length, 10); assert.equal(of({ rarity: 'R', uniq: 'constructor' }), null);
for (const [uniq, u] of Object.entries(table)) {
  assert.equal(recipes(chapters(u.ep)).length, u.ep - 20);
  assert.equal(recipes(chapters(u.ep)).at(-1), uniq);
  const w = { uniq, form: u.form, rarity: 'R' };
  assert.equal(of(w), u); assert.equal(of({ ...w, rarity: 'L' }), null); assert.equal(of({ ...w, form: 'spear' }), null);
  const r = role(u.form);
  assert.deepEqual([r.rank, r.power, r.guts], want[u.ep - 21]);
}
const battle = () => ({ islandGear: {}, round: 1, members: [80, 20, 45].map((hp) => ({ hp, hpMax: 100, guts: 50, ab: {} })), foe: { hp: 800, stag: 0, ad: {} } });
const blow = (b, i, id, h = 100) => played(b, i, { islandUq: id, form: 'claw', from: 'arm' }, { k: 'ally', v: h }, {});
const use = (b, id, weak = 0) => apply(b, 0, { islandUq: id }, 0.8, weak, []);
const t = { legend: 30, power: 18.5, fxUp: 1.14 };
for (const [p, follow, weaken, rise] of [[0.59, 25, 0.342, 0.1425], [0.60, 40, 0.5472, 0.228], [0.80, 50, 0.684, 0.285], [0.95, 63, 0.85, 0.35625]]) {
  const b = battle(), [m, a, down] = b.members; down.hp = 0;
  const near = (x, y) => assert(Math.abs(x - y) < 1e-9, x + ' != ' + y);
  for (let k = 0; k < 2; k++) {
    assert.equal(power(b, m, t, { rate: p }), 18.5 + follow);
    apply(b, 0, t, p, 0, []); assert.equal(b.foe.stag, 0);
    assert.equal(power(b, m, t, p), 18.5); apply(b, 0, t, p, 0, []); near(b.foe.stag, weaken);
    b.foe.stag = 0;
    assert.equal(power(b, m, t, p), 18.5); apply(b, 0, t, p, 0, []);
    near(m.ab.atkUp.v, rise); near(a.ab.atkUp.v, rise); assert.equal(m.ab.atkUp.t, 2); assert.equal(down.ab.atkUp, undefined);
  }
  assert.equal(rows(m, t).length, 3);
}
assert.deepEqual(Array.from(fx({ ...t, fxUp: 1.34 }, 1)).slice(1), [0.85, 0.4]);
{
  const b = battle(), hit = { form: 'claw', from: 'arm' }, aid = { form: 'bell', from: 'arm' };
  blow(b, 0, 21);
  assert.equal(pierce(b, 0, hit), 0); assert.equal(pierce(b, 1, aid), 0); assert.equal(pierce(b, 1, hit), 0.2);
  assert.equal(echo(b, 1, { islandUq: 22 }), 15); assert.equal(echo(b, 0, { islandUq: 22 }), 0);
  blow(b, 1, 27); assert.equal(pierce(b, 2, hit), 0); blow(b, 2, 0); blow(b, 2, 0); assert.equal(b.members[2].guts, 58);
}
{
  const b = battle(); b.members[1].hp = 0; b.members[0].ab.defUp = { v: 0.3, t: 2 }; use(b, 23);
  const defend = () => after(b, { target: 'all', q: 60, vs: [1, 0, 1] });
  after(b, { target: 'one', q: 90, vs: [1, 0, 0] }); defend(); defend(); assert.deepEqual(b.members.map((m) => m.guts), [55, 50, 55]);
  b.members[0].ab.atkUp = { v: 0.1, t: 3 }; use(b, 24); assert.equal(b.members[0].ab.atkUp.t, 3);
  b.round = 4; use(b, 24); assert.equal(b.members[0].ab.atkUp.t, 4); assert.equal(b.members[0].ab.defUp.t, 2);
  use(b, 25, 3); assert.equal(b.members[2].hp, 60);
  use(b, 26); b.members[0].nextShell = true; defend(); assert(b.members[0].shell); defend(); assert(!b.members[0].shell);
  use(b, 28); assert.equal(b.foe.stag, 0); b.foe.ad.defDown = { t: 1, v: 0.1 }; use(b, 28); assert.equal(b.foe.stag, 0.2);
  b.members[2].guts = 12; use(b, 29); assert.equal(b.members[2].guts, 12); b.members[1].hp = 10; use(b, 29); assert.equal(b.members[2].guts, 20);
}
{
  const b = battle();
  b.members[0].ab.regen = { t: 3, v: 0.1 }; use(b, 30);
  played(b, 0, {}, { k: 'ally', v: 1 }, { auto: true });
  for (let j = 0; j < 7; j++) blow(b, j % 3, 0);
  assert.equal(b.islandGear.notes, 7); assert.equal(b.members[1].hp, 20);
  end(b); end(b); end(b); blow(b, 2, 0); assert.equal(b.members[1].hp, 20);
  use(b, 30); blow(b, 0, 0); assert.equal(b.members[1].hp, 30);
  use(b, 30); for (let j = 0; j < 12; j++) blow(b, 0, 0); assert.equal(b.members[1].hp, 30);
}
console.log('OK 島の専用10本の役割、解放順、効果と伝説の槍の3手×2巡、成績4段階・上限');
