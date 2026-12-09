// 手元の Tone.js(道具の依存に入れた、ゲームと同じ版)の場所を、環境変数 TONE_JS に入れる(2026-12-09 r1209-005)。
//
//   require('../repo/tone-path');   読むだけで効く。TONE_JS がもう入っていれば何もしない
//
// 【なぜ要るか】ゲームは Tone.js を cdnjs から読む。開発の箱は cdnjs に届かないので、画面で音を鳴らして測る検査
// (novel/xmas-novel-se-level-check.js の③・novel/xmas-novel-volume-check.js の④など)が「Tone.js が読めないので飛ばす」と出して
// 測らずに OK になっていた。CI は届くので測る。その差で、環境音 corridor が下限を割っているのに「手元は OK・CI だけ落ちる」になった(#9378)。
// 検査はもともと TONE_JS=<パス> を渡せば手元のファイルで代わりに応える作りなので、同じ版を依存に入れて、その場所をここで渡す。
// 版がゲーム(14-audio.jsx の cdnjs の URL)と違うときは渡さない(違う版で測って合否を出さない)。そのときは今までどおり外へ取りに行く。
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
function localToneJs() {
  try {
    const dir = path.join(ROOT, 'tools', 'node_modules', 'tone');
    const file = path.join(dir, 'build', 'Tone.js');
    if (!fs.existsSync(file)) return { file: null, why: 'tools/node_modules/tone が無い(cd tools && npm ci)' };
    const have = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')).version;
    const audio = fs.readFileSync(path.join(ROOT, 'monster-hero', 'src', 'parts', '14-audio.jsx'), 'utf8');
    const want = (audio.match(/cdnjs\.cloudflare\.com\/ajax\/libs\/tone\/([0-9.]+)\//) || [])[1] || '';
    if (want !== have) return { file: null, why: `ゲームの Tone.js は ${want || '不明'}・道具の依存は ${have}(tools/package.json の tone をゲームの版にそろえる)` };
    return { file, version: have };
  } catch (e) {
    return { file: null, why: String(e.message || e) };
  }
}
if (!process.env.TONE_JS) {
  const r = localToneJs();
  if (r.file) process.env.TONE_JS = r.file;
}
module.exports = { localToneJs };
