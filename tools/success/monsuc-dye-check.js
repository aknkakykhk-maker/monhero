// モンヒロサクセスのアシスト染色: 編成の子が持つ染色(colors)が、芯の memberOf・newRun・restore を通っても
//   そのまま残ることを確かめる。部分染色(部位ごとの null)・未染色・ベースモン・同種の別個体・古いセーブ互換
'use strict';
const { load } = require('./load.js');
const { SUC } = load();

let ng = 0;
const ok = (cond, msg) => { if (!cond) { ng += 1; console.log('NG:', msg); } };
const ST = { life: 500, pow: 500, wise: 500, hit: 500, eva: 500, tough: 500 };

// 部分染色(部位ごとに null = 未染色)がそのまま残る
const m1 = SUC.memberOf({ kind: 'raised', species: 'Mocchi', stats: ST, colors: ['#ff0000', null, '#00ff00'] });
ok(m1.colors[0] === '#ff0000' && m1.colors[1] === null && m1.colors[2] === '#00ff00', `部分染色が保持される: ${JSON.stringify(m1.colors)}`);
// 未染色(colors 無し)は空
const m2 = SUC.memberOf({ kind: 'raised', species: 'Mocchi', stats: ST });
ok(Array.isArray(m2.colors) && m2.colors.length === 0, 'colors 無しは空配列');
// ベースモンは染色を持たない
const m3 = SUC.memberOf({ kind: 'base', species: 'Mocchi', colors: ['#ff0000'] });
ok(m3.colors.length === 0, 'ベースモンは colors を持たない');
// 同種の別個体で色が混ざらない
const m4 = SUC.memberOf({ kind: 'raised', species: 'Mocchi', stats: ST, colors: ['#0000ff'] });
ok(m1.colors[0] === '#ff0000' && m4.colors[0] === '#0000ff', '同種の別個体で色が混ざらない');
// 育成の team に残り、保存→再開(restore)でも残る
const run = SUC.newRun({ id: 'dye1', species: 'Pixie', aid: 'mua', team: [{ kind: 'raised', species: 'Mocchi', stats: ST, colors: ['#ff0000', null, '#00ff00'] }] });
ok(run.team[0].colors && run.team[0].colors[0] === '#ff0000' && run.team[0].colors[1] === null && run.team[0].colors[2] === '#00ff00', 'newRun の team に染色が残る');
const re = SUC.restore(JSON.parse(JSON.stringify(run)));
ok(re.team[0].colors && re.team[0].colors[0] === '#ff0000' && re.team[0].colors[2] === '#00ff00', 'restore 後も染色が残る');
// 古いセーブ(team に colors が無い)も読める
const old = JSON.parse(JSON.stringify(run)); old.team.forEach((t) => delete t.colors);
const reOld = SUC.restore(old);
ok(!!reOld && Array.isArray(reOld.team), '古いセーブも読める');

// 変身前がある子(フロリエル)は、変身後と変身前を1つの配列(6つまで・1つ40字まで)に入れて、元どおり取り出せる(社長 2026-12-31 r1226-576)
{
  const fs = require('fs'); const path = require('path'); const vm = require('vm');
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'monster-hero', 'src', 'parts', '15-dye-and-art.jsx'), 'utf8');
  const cut = src.slice(src.indexOf("const FORM_COLOR_SEP"), src.indexOf('// 絵に合う色を選ぶ。変身前の絵なら'));
  const F = vm.runInNewContext(`const MONSTER_BEFORE_REGION_COUNT = { Floriel: 5 }; const monsterHasBeforeForm = (x) => x === 'Floriel'; const normalizeMasuColorsBefore = (v) => (Array.isArray(v) ? v : []);\n${cut}\n({ packFormColors, unpackFormColors })`);
  const long = 'custom:360:100:100@95'; const J = JSON.stringify;
  const a = [long, null, 'red', 'keep', null, 'blue@50', long]; const b = [long, 'green', null, null, 'pink@10'];
  const p = JSON.parse(J(F.packFormColors('Floriel', a, b))); const u = F.unpackFormColors('Floriel', p);
  ok(p.length <= 6 && p.every((c) => c === null || c.length <= 40), `長さが決まりを超える: ${J(p)}`);
  ok(J(u.after) === J(a) && J(u.before) === J(b), `元どおりにならない: ${J(u)}`);
  const only = F.packFormColors('Floriel', [], [null, 'red']); ok(only.some(Boolean) && F.unpackFormColors('Floriel', only).before[1] === 'red', '変身前だけの染めが残らない');
  ok(J(F.unpackFormColors('Floriel', ['red', null]).after) === J(['red', null]), '前からの染めの読みが変わった');
  ok(J(F.packFormColors('Mocchi', ['red', null, 'blue'], [])) === J(['red', null, 'blue']), 'ほかの種族の形が変わった');
}

if (ng) { console.log(`monsuc-dye-check: NG ${ng}件`); process.exit(1); }
console.log('monsuc-dye-check: OK');
