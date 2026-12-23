#!/usr/bin/env node
// 新しいホームの印(HOME_REFRESH_PUBLIC_RELEASE)と、起動の画面「円盤石の扉」の印(index.html の BOOT_DOOR_RELEASE)が同じ値かを確かめる(2026-12-23)。
//   食い違うと、公開の日に印を入れても、ホームだけ新しくなって起動は前の画面のままになる。宣言が別の部品へ移った時に、実際に起きかけた。
//   node tools/boot/boot-door-flag-check.js
'use strict';
const fs = require('fs'), path = require('path');
const { flagIn, readFlag } = require('./boot-door-flag');
const ROOT = path.resolve(__dirname, '..', '..');
let ng = 0; const ck = (name, ok, more = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${ok || !more ? '' : ` — ${more}`}`); if (!ok) ng += 1; };
const stops = (list) => { try { flagIn(list); return false; } catch { return true; } };
const on = 'const HOME_REFRESH_PUBLIC_RELEASE = true;', off = 'const HOME_REFRESH_PUBLIC_RELEASE = false; // 説明';
ck('印が true なら扉も入・false なら切(どの部品にあっても)', flagIn(['const A = 1;', on]) === true && flagIn([on, 'const A = 1;']) === true && flagIn([off]) === false);
ck('注釈や、名前を使うだけの行は、宣言と数えない', flagIn([`// ${on}\nif (HOME_REFRESH_PUBLIC_RELEASE === true) go();`, off]) === false);
ck('宣言が無い・2つある・true/false でない時は、組み立てを止める', stops(['const A = 1;']) && stops([on, off]) && stops(['const HOME_REFRESH_PUBLIC_RELEASE = isOpen();']));
const stamp = fs.readFileSync(path.join(ROOT, 'tools/stamp-version.js'), 'utf8');
ck('組み立て(stamp-version.js)が、この読み方を使っている', /require\('\.\/boot\/boot-door-flag'\)\.readFlag\(REPO_ROOT\)/.test(stamp));
const m = /^var BOOT_DOOR_RELEASE = (true|false);$/m.exec(fs.readFileSync(path.join(ROOT, 'monster-hero/index.html'), 'utf8'));
const want = readFlag(ROOT);
ck('組み立てた index.html の扉の印が、新しいホームの印と同じ', !!m && (m[1] === 'true') === want, `ホームの印 ${want}・扉の印 ${m ? m[1] : '行が無い'}`);
process.exit(ng ? 1 : 0);
