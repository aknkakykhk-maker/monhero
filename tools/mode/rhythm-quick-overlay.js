#!/usr/bin/env node
// 変えた部品と演奏コードだけを4秒ほどで変換し、撮影の道具へ渡す「重ね置き」のフォルダを作る(全部の組み立ては1〜2分かかる。2026-12-23)。
//
//   node tools/mode/rhythm-quick-overlay.js --out <フォルダ> [--parts 30-rhythm-play,30-rhythm-stage-canvas,77-screen-rhythm-multi] [--root <作業場所>]
//   node tools/mode/rhythm-view-shots.js … --overlay <フォルダ>
//
// ★変えた部品を全部入れる。1つでも忘れると、古い部品と混ざった絵になる(30-rhythm-stage-canvas を忘れて、押した光に無いはずの線が写った)。
// ★作業場所の data/rhythm-mode.js と data/rhythm-list.js(git に入らない生成物)も、いまの演奏コードで書き直す。配信物(game-system*.js・game/)は触らない。
//   検査・配信の前には、必ず node tools/build.js で全部を組み立て直す。
'use strict';
const fs = require('fs'), path = require('path');
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : d; };
const ROOT = path.resolve(arg('root', path.resolve(__dirname, '../..'))), OUT = arg('out') ? path.resolve(arg('out')) : '', PARTS = arg('parts', '30-rhythm-play,30-rhythm-stage-canvas,77-screen-rhythm-multi').split(',').filter(Boolean);
if (!OUT) { console.log('使い方: node tools/mode/rhythm-quick-overlay.js --out <フォルダ> [--parts 部品,…] [--root 作業場所]'); process.exit(1); }
const babel = require(path.join(ROOT, 'tools/node_modules/@babel/core')), preset = require.resolve(path.join(ROOT, 'tools/node_modules/@babel/preset-react')), t0 = Date.now(), G = path.join(OUT, 'monster-hero/game'), D = path.join(OUT, 'monster-hero/data');
fs.mkdirSync(G, { recursive: true }); fs.mkdirSync(D, { recursive: true });
// 小さい部品は、前の部品とまとめて1つの切れ端(game/◯◯.js)で配られる(tools/game-chunks.js)。変えた部品の入っている切れ端は、中の部品を全部変換し直す
const chunks = JSON.parse(fs.readFileSync(path.join(ROOT, 'monster-hero/index.html'), 'utf8').match(/^var GAME_CHUNKS = (.*);$/m)[1]).map(([f]) => path.basename(f, '.js'));
const names = require(path.join(ROOT, 'tools/harness')).readPartsManifest().map(n => n.replace(/\.jsx$/, '')), wrong = PARTS.filter(p => !names.includes(p)); if (wrong.length) { console.log(`✗ その名前の部品が無い: ${wrong.join('・')}`); process.exit(1); }
const compile = p => babel.transformSync(fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts', `${p}.jsx`), 'utf8'), { filename: `${p}.jsx`, presets: [[preset, { runtime: 'classic' }]], babelrc: false, configFile: false, compact: false, comments: false, generatorOpts: { jsescOption: { minimal: true } }, sourceType: 'script' }).code;
const text = chunks.map((c, i) => {
  const from = names.indexOf(c), to = i + 1 < chunks.length ? names.indexOf(chunks[i + 1]) : names.length, inside = names.slice(from, to), changed = inside.some(p => PARTS.includes(p));
  const code = changed ? inside.map(p => `${compile(p)}\n`).join('') : fs.readFileSync(path.join(ROOT, 'monster-hero/game', `${c}.js`), 'utf8');
  if (changed) fs.writeFileSync(path.join(G, `${c}.js`), code);
  return code;
});
fs.writeFileSync(path.join(D, 'rhythm-list.js'), require(path.join(ROOT, 'tools/mode/song-files/build.js')).run().list);
// サービスワーカーの無い所(撮影の道具)では、本体は1本のファイルで読まれるので、つないだ物も置く
fs.writeFileSync(path.join(OUT, 'monster-hero/game-system.compiled.js'), text.join(''));
console.log(`重ね置き ${OUT}(${PARTS.join('・')}・${((Date.now() - t0) / 1000).toFixed(1)}秒)`);
