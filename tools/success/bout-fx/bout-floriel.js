// サクセスの試合に本当に出る、フロリエルの技の表。共通の技表(ASSISTANT_MASMON_TECHS)では、フロリエルの行はアークと同じ名前の17技。
// サクセスの芯(data/monhero-success.js の florielTechs)が、専用の名前の18技に替える。演出の検査と撮影は、替えた後の名前で見る
// (共通の表のまま見ていたので、フロリエルだけ専用の振り付けが無いのを検査が見逃していた。12/24)
'use strict'; const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.resolve(__dirname, '../../..');
const florielTechs = () => {
  const { load, depsFor, CORE } = require('../load'), { deps } = load(), c = { window: {}, console }; c.globalThis = c; vm.createContext(c);
  const src = fs.readFileSync(path.join(ROOT, 'monster-hero/data/ally-monsters.js'), 'utf8'), at = src.indexOf('HERO_ATK_NAMES'), from = src.lastIndexOf('\n', at) + 1, to = src.indexOf('\n};', at) + 3; // 名前の表だけを切り出す(絵のパスは要らない)
  vm.runInContext(`var FLORIEL_OPEN = true;${src.slice(from, to)};globalThis.N = HERO_ATK_NAMES;`, c);
  const L = JSON.parse(JSON.stringify(require(CORE).create(depsFor(deps, { atkNames: c.N })).techsOf('Floriel')));
  if (L.length !== 18 || L.some((t) => !/^Floriel-[nu][0-8]$/.test(t.motionId))) throw new Error(`フロリエルの専用の技の表が組めない(${L.length}技)`); return L;
};
// 撮影の画面の表を替える
const putFloriel = (pg) => pg.evaluate((L) => { ASSISTANT_MASMON_TECHS.species.Floriel = L; }, florielTechs());
module.exports = { florielTechs, putFloriel };
