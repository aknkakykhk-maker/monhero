'use strict';
// 手札に出る名前を、データから全部集める。card-name-fit-browser-check.js(クラシックの札)と tactics-mobile-layout-check.js(タクティクスの札)で使う
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', '..', '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

// 手札に出る名前(card-art-check.js ⑥ と同じ集め方)
const collectNames = () => {
  const ally = read('monster-hero/data/ally-monsters.js'), skills = read('monster-hero/data/skills.js'), breederSrc = read('monster-hero/data/breeder.js');
  const strs = (t) => [...t.matchAll(/"([^"]+)"|'([^']+)'/g)].map((m) => m[1] || m[2]);
  const names = new Set();
  const atkSrc = ally.slice(0, ally.indexOf('};', ally.indexOf('const HERO_ATK_NAMES')));
  for (const m of atkSrc.matchAll(/\[([^\]]*)\]/g)) strs(m[1]).forEach((x) => names.add(x));
  for (const m of ally.matchAll(/names:\s*\[([^\]]*)\]/g)) strs(m[1]).forEach((x) => names.add(x));
  const ge = skills.slice(skills.indexOf('const GUARD_EVOLUTION'), skills.indexOf('const RANGE_EVOLUTION'));
  for (const m of ge.matchAll(/name:"([^"]+)"/g)) names.add(m[1]);
  const re = skills.slice(skills.indexOf('const RANGE_EVOLUTION'), skills.indexOf('const TYPE_COLORS'));
  for (const m of re.matchAll(/name:"([^"]+)"/g)) ['零', '近', '中', '遠'].forEach((l) => names.add(l + m[1]));
  const be = breederSrc.slice(breederSrc.indexOf('const BREEDER_EVO_NAMES'), breederSrc.indexOf('};', breederSrc.indexOf('const BREEDER_EVO_NAMES')));
  for (const m of be.matchAll(/"([^"]+)"/g)) names.add(m[1]);
  return [...names];
};
module.exports = { collectNames };
