// モンサクの公開の印 monsucBeta4 を入れた写しで、検査と撮影を回すための小さい部品(2026-12-23 ソダテ)。
//   B4   … β4 の形で確かめるか。印が入っていれば自動で真。切のうちは MSX_B4=1 で真(本番の物は変えない・配る時にだけ書き替える)
//   body … そのファイルに印があれば、入れた形の中身。無ければ null(ふつうに配る)
'use strict';
const fs = require('fs'); const path = require('path');
const SRC = path.resolve(__dirname, '..', '..', 'monster-hero', 'src', 'parts', '17-release-changelog-login-missions.jsx');
const OFF = /monsucBeta4: ?(false|!1)/;
const live = /^\s*monsucBeta4:\s*true/m.test(fs.readFileSync(SRC, 'utf8'));
const B4 = live || process.env.MSX_B4 === '1';
const body = (file) => {
  if (!B4 || live || !/release-changelog-login-missions\.js$|compiled\.js$/.test(file)) return null;
  const t = fs.readFileSync(file, 'utf8'); return OFF.test(t) ? t.replace(OFF, 'monsucBeta4: true') : null;
};
module.exports = { B4, live, body };
