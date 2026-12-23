// 起動の画面「円盤石の扉」の印を、新しいホームの印(HOME_REFRESH_PUBLIC_RELEASE)から読む(2026-12-23)。
//   index.html の BOOT_DOOR_RELEASE へ打つのは tools/stamp-version.js、食い違いを見張るのは tools/boot/boot-door-flag-check.js。
//   宣言は部品の間で移ることがある(12/23 に 21-home-refresh-nav.jsx → 17-release-changelog-login-missions.jsx)ので、ファイル名では探さない。
'use strict';
const fs = require('fs'), path = require('path');
const DECL = /^[ \t]*(?:const|let|var)\s+HOME_REFRESH_PUBLIC_RELEASE\s*=\s*([^;\n]+)/gm;
// sources = 部品の中身の並び。宣言がちょうど1つで、true か false と書いてある時だけ値を返す。ほかは組み立てを止める
function flagIn(sources) {
  const found = sources.flatMap((s) => [...s.matchAll(DECL)].map((m) => m[1].replace(/\/\/.*$/, '').trim()));
  if (found.length !== 1) throw new Error(`HOME_REFRESH_PUBLIC_RELEASE の宣言が ${found.length} か所です(1か所だけのはず)。起動の画面の印を決められません`);
  if (found[0] !== 'true' && found[0] !== 'false') throw new Error(`HOME_REFRESH_PUBLIC_RELEASE は true か false と書いてください(いま: ${found[0]})`);
  return found[0] === 'true';
}
function readFlag(root) {
  const dir = path.join(root, 'monster-hero', 'src', 'parts');
  return flagIn(fs.readdirSync(dir).filter((f) => f.endsWith('.jsx')).sort().map((f) => fs.readFileSync(path.join(dir, f), 'utf8')));
}
module.exports = { flagIn, readFlag };
