#!/usr/bin/env node
// 必殺技の映像(アポカリプス)を、見本(枝 claude/battle-fx-boost-proto の tools/battle/fx-boost/apoc.js と apoc/)から本体へ取り込む。見本が変わったら、もう一度回すだけ
//   node tools/battle/battle-fx-boost-movie-sync.js <見本の fx-boost を取り出したフォルダ>
//   出す物: monster-hero/src/parts/24-battle-fx-boost-apoc.jsx・絵 images/fx/battle/apoc/・音 audio/se-awakened-moo-apocalypse-2.mp3(元の動画と音は触らない)
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '../..'), DIR = process.argv[2], GAME = path.join(ROOT, 'monster-hero'), IMG = path.join(GAME, 'images/fx/battle/apoc');
const need = (ok, why) => { if (!ok) { console.error('NG:', why); process.exit(1); } };
need(DIR && fs.existsSync(path.join(DIR, 'apoc.js')), '見本のフォルダを渡してください');
let s = fs.readFileSync(path.join(DIR, 'apoc.js'), 'utf8');
const swap = (a, b, what) => { need(s.split(a).length === 2, `apoc.js の ${what} が見つかりません`); s = s.replace(a, () => b); };
const pics = fs.readdirSync(path.join(DIR, 'apoc')).filter((f) => /\.(webp|png)$/.test(f)).sort(), h = crypto.createHash('md5');
fs.rmSync(IMG, { recursive: true, force: true }); fs.mkdirSync(IMG, { recursive: true });
for (const f of pics) { const b = fs.readFileSync(path.join(DIR, 'apoc', f)); h.update(b); fs.writeFileSync(path.join(IMG, f), b); }
fs.copyFileSync(path.join(DIR, 'apoc/se-apocalypse.mp3'), path.join(GAME, 'audio/se-awakened-moo-apocalypse-2.mp3'));
swap('(() => {\n', 'const BattleFxBoostApoc = (() => {\n', '始まり');
swap('FXApoc.T = T; window.FXApoc = FXApoc;', 'FXApoc.T = T; FXApoc.drop = () => { RES = null; }; return FXApoc;', '終わり');
const ver = h.digest('hex').slice(0, 12);
swap('i.src = u; await', 'i.src = BATTLE_FX_BOOST_APOC_PICS[u] || u; await', '絵の読み込み');
need(!/window\./.test(s), '見本の置き場所(window.)に頼る行が残っています');
fs.writeFileSync(path.join(GAME, 'src/parts/24-battle-fx-boost-apoc.jsx'), `// ★手で直さない(見本から取り込む: node tools/battle/battle-fx-boost-movie-sync.js <見本のフォルダ>)。直すのは見本の側(バトル部 エンシュツくん)
//   台帳 r1222-007。社長 2026-12-22「この形で入れる」。流す側は 24-battle-fx-boost-movie.jsx
const BATTLE_FX_BOOST_APOC_PICS = Object.freeze({
${pics.map((f) => `  '${f}': 'images/fx/battle/apoc/${f}?v=${ver}',`).join('\n')}
});
${s}`);
console.log(`絵 ${pics.length} 枚・${pics.map((f) => fs.statSync(path.join(IMG, f)).size).reduce((a, b) => a + b, 0) >> 10}KB`);
