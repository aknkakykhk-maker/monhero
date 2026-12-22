#!/usr/bin/env node
// 撮り比べの控え(visual-intended.json)が、緩くならないことを見張る(2026-12-22 窓口)。
//   ① 判定そのもの: まとめ書き・前方一致・上限超え・控えていない画面・main に残った控えが、通らないこと(わざと壊した入力で確かめる)
//   ② 今のファイルの書き方
//   ③ main に残った控え: main の上では空であること。枝でこのファイルを直すときは、残った分を消してから足すこと
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const V = require('./visual-intended');
const { SCENES, SIZES } = require('./compare-scenes');

const ROOT = path.resolve(__dirname, '..', '..');
const sceneIds = SCENES.map((s) => s.id), sizeTags = SIZES.map((z) => z.tag);
let ng = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${!ok && detail ? ` — ${detail}` : ''}`); if (!ok) ng += 1; };
const git = (args) => { try { return execFileSync('git', args, { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString(); } catch (e) { return null; } };

// ① わざと壊した入力
const good = { scene: sceneIds[0], size: sizeTags[0], maxRate: 5, reason: '見出しの色を変えた', ok: '#10513' };
check('正しい書き方は誤り0', V.problems([good], sceneIds, sizeTags).length === 0);
for (const [name, bad] of [
  ['全部を許す書き方', { ...good, scene: '*' }],
  ['前方一致の書き方', { ...good, scene: `${sceneIds[0].slice(0, 3)}*` }],
  ['大きさをまとめる書き方', { ...good, size: '*' }],
  ['知らない項目(all)', { ...good, all: true }],
  ['上限が無い', { ...good, maxRate: undefined }],
  ['上限が100%', { ...good, maxRate: 100 }],
  ['社長の OK の記録が無い', { ...good, ok: '' }],
  ['理由が無い', { ...good, reason: '' }],
]) check(`${name}は通らない`, V.problems([bad], sceneIds, sizeTags).length > 0);
check('同じ画面・大きさを2回は通らない', V.problems([good, { ...good, maxRate: 9 }], sceneIds, sizeTags).length > 0);
const diff = (extra = {}) => ({ id: good.scene, size: good.size, rate: 3, ...extra });
check('上限の内の違いは意図した違いになる', !!V.apply([diff()], [good])[0].intended);
check('上限を超えた違いは落ちる', !V.apply([diff({ rate: 5.1 })], [good])[0].intended);
check('絵の大きさが変わった違いは控えられない', !V.apply([diff({ sizeChanged: true })], [good])[0].intended);
check('控えていない画面の違いは落ちる', !V.apply([diff({ id: sceneIds[1] })], [good])[0].intended);
check('控えていない大きさの違いは落ちる', !V.apply([diff({ size: sizeTags[1] })], [good])[0].intended);
check('main に残った控え(同じ OK の番号)は、次の PR には効かない', V.effective([good], [good]).length === 0 && V.effective([{ ...good, maxRate: 90 }], [good]).length === 0);
check('この PR で足した控えは効く', V.effective([good], []).length === 1);

// ② 今のファイル
let entries = [];
try { entries = V.parse(fs.readFileSync(path.join(ROOT, V.FILE), 'utf8')); } catch (e) { check('控えのファイルが読める', false, e.message); }
const bad = V.problems(entries, sceneIds, sizeTags);
check('控えのファイルの書き方に誤りが無い', bad.length === 0, bad.slice(0, 4).join(' / '));

// ③ 残った控え
const onMain = git(['merge-base', '--is-ancestor', 'HEAD', 'origin/main']) !== null && git(['status', '--porcelain', '--', V.FILE]) === '';
if (onMain) check('main に控えが残っていない(前の PR の分は消す)', entries.length === 0, entries.map((e) => `${e.scene}/${e.size}(${e.ok})`).join(' '));
else {
  const base = (git(['merge-base', 'origin/main', 'HEAD']) || '').trim();
  let before = [];
  try { before = base ? V.parse(git(['show', `${base}:${V.FILE}`]) || '') : []; } catch (e) { before = []; }
  const left = V.leftovers(entries, before);
  const now = fs.existsSync(path.join(ROOT, V.FILE)) ? fs.readFileSync(path.join(ROOT, V.FILE), 'utf8') : '';
  const edited = base ? (git(['show', `${base}:${V.FILE}`]) || '') !== now : false;
  if (edited) check('控えを直すときは、main に残った分を消してから足している', left.length === 0, left.map((e) => `${e.scene}/${e.size}(${e.ok})`).join(' '));
  else if (left.length) console.log(`注意: main に残った控えが ${left.length} 件ある(この PR では効かない。消してよい): ${left.map((e) => `${e.scene}/${e.size}(${e.ok})`).join(' ')}`);
}
console.log(ng ? `${ng}件のNGがあります` : 'すべてOK');
process.exit(ng ? 1 : 0);
