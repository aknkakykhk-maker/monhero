#!/usr/bin/env node
// 突き合わせ(compare-prev.js)に渡す groups.json を作る(読むだけ)。
//   node prep-groups.js beat <今回の api-findings.json> <出力.json>          前回 = api-total-2026-11/2/README.md の V 表
//   node prep-groups.js monsuc <今回の api-findings.json> <出力.json>        前回 = api-total-2026-11/1/findings-*.md(まとまりの列で分ける)
//   node prep-groups.js all <今回の api-findings.json> <出力.json> <visual-shoot の results.json>  前回 = api-total-2026-11/3/screens-*.md(場面の id でまとまりへ寄せる)
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..');
const PREV = path.join(ROOT, 'docs/progress/kensa/api-total-2026-11');
const [MODE, CUR, OUT, RES] = process.argv.slice(2);
const areaOf = RES ? Object.fromEntries(JSON.parse(fs.readFileSync(RES, 'utf8')).scenes.map((x) => [x.id, x.area])) : {};
const idArea = (scene, fb) => { const ids = [...String(scene).matchAll(/〔([^〕]+)〕/g)].flatMap((m) => m[1].split(/[ /・,]+/)); for (const i of ids) if (areaOf[i]) return areaOf[i]; return fb; };
const cells = (l) => l.split('|').slice(1, -1).map((x) => x.trim());
const cur = JSON.parse(fs.readFileSync(CUR, 'utf8')).findings.filter((f) => f.priority !== '低')
  .map((f, i) => ({ id: `N${String(i + 1).padStart(3, '0')}`, priority: f.priority, scene: f.scene, size: (f.sizes || []).join(','), what: f.what, area: f.area, owner: f.owner_hint }));
let groups = [];
if (MODE === 'beat') {
  const prev = fs.readFileSync(path.join(PREV, '2/README.md'), 'utf8').split('\n').filter((l) => /^\| V\d+ \|/.test(l)).map(cells)
    .filter((c) => c[1] !== '低').map((c) => ({ id: c[0], priority: c[1], scene: c[2], size: c[3], what: c[4], mark: /済/.test(c[5]) ? '済' : '' }));
  groups = [{ name: 'モンヒロビートの見た目', scenes: [...new Set(cur.map((c) => c.scene))], prev, cur }];
} else {
  const files = MODE === 'monsuc' ? fs.readdirSync(path.join(PREV, '1')).filter((f) => /^findings-/.test(f)).map((f) => path.join(PREV, '1', f))
    : fs.readdirSync(path.join(PREV, '3')).filter((f) => /^screens-\d+\.md$/.test(f)).map((f) => path.join(PREV, '3', f));
  const prev = [];
  for (const f of files) {
    const tag = path.basename(f, '.md');
    const rows = fs.readFileSync(f, 'utf8').split('\n').filter((l) => /^\| (高|中) \|/.test(l)).map(cells);
    rows.forEach((c, i) => prev.push(MODE === 'monsuc'
      ? { id: `${tag.replace('findings-', '')}-${i + 1}`, priority: c[0], area: c[1], scene: c[2], size: c[3], what: c[4], mark: /済/.test(c[5] || '') ? '済' : '' }
      : { id: `${tag}-${i + 1}`, priority: c[0], area: idArea(c[1], tag), scene: c[1], size: c[2], what: c[3], mark: /済/.test(c.slice(4).join('')) ? '済' : '' }));
  }
  console.log('前回の表の列の例:', JSON.stringify(prev[0]).slice(0, 300));
  const key = (x) => x.area;
  if (MODE === 'all') cur.forEach((c) => { c.area = c.area && !areaOf[c.area] && !Object.values(areaOf).includes(c.area) ? c.area : idArea(c.scene, c.area); });
  const names = [...new Set([...prev.map(key), ...cur.map((c) => c.area)])];
  groups = names.map((n) => ({ name: n, scenes: [...new Set(cur.filter((c) => c.area === n).map((c) => c.scene))],
    prev: prev.filter((p) => key(p) === n), cur: cur.filter((c) => c.area === n) }));
}
fs.writeFileSync(OUT, JSON.stringify(groups, null, 1));
console.log(groups.map((g) => `${g.name}: 前回 ${g.prev.length}・今回 ${g.cur.length}`).join('\n'));
