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
// 絵は圧縮したまま持ち、次の場面の分だけ広げる(13枚を全部広げると 36MB になる)。とばした先の絵だけは、初めから広げておく
swap("...IDS.map((n) => img(`${base}${String(n).padStart(3, '0')}.webp`))]);", "...IDS.map((n) => pic(`${base}${String(n).padStart(3, '0')}.webp`))]); await Promise.all([190, 9, 24, 134].map((n) => im[IDS.indexOf(n)].want()));", '絵13枚の読み込み');
swap('  let RES = null;', `  const pic = async (u) => { const q = await fetch(BATTLE_FX_BOOST_APOC_PICS[u] || u); if (!q.ok) throw new Error('apoc'); const blob = await q.blob(), o = { bmp: null, wait: null, want() { return o.bmp ? o : (o.wait = o.wait || createImageBitmap(blob).then((b) => { o.wait = null; o.bmp = b; return o; })); }, drop() { if (o.bmp) o.bmp.close(); o.bmp = null; } }; return o; };
  let RES = null;`, '絵の入れ物');
swap('tex(n) { return this.tx[n] || (this.tx[n] = this.up(RES.im[IDS.indexOf(n)])); }', 'tex(n) { if (this.tx[n]) return (this.old = this.tx[n]); const p = RES.im[IDS.indexOf(n)]; if (!p.bmp) { p.want(); return this.old; } const t = this.old = this.tx[n] = this.up(p.bmp); if (n !== 134) p.drop(); return t; }', '絵を送る所');
swap('const nx = CUTS[i + 1], keep =', 'for (const c of [CUTS[i + 1], CUTS[i + 2]]) if (c) for (const n of [c[1], c[2]]) if (n && !this.tx[n]) RES.im[IDS.indexOf(n)].want(); const nx = CUTS[i + 1], keep =', '次の場面の用意');
swap('FXApoc.drop = () => { RES = null; };', 'FXApoc.drop = () => { if (RES) RES.im.forEach((p) => p.drop()); RES = null; };', '手放す所');
s = s.replace(/createImageBitmap\(/g, 'window.createImageBitmap(');
need(!/window\.(?!createImageBitmap)/.test(s), '見本の置き場所(window.)に頼る行が残っています');
fs.writeFileSync(path.join(GAME, 'src/parts/24-battle-fx-boost-apoc.jsx'), `// ★手で直さない(見本から取り込む: node tools/battle/battle-fx-boost-movie-sync.js <見本のフォルダ>)。直すのは見本の側(バトル部 エンシュツくん)
//   台帳 r1222-007。社長 2026-12-22「この形で入れる」。流す側は 24-battle-fx-boost-movie.jsx
const BATTLE_FX_BOOST_APOC_PICS = Object.freeze({
${pics.map((f) => `  '${f}': 'images/fx/battle/apoc/${f}?v=${ver}',`).join('\n')}
});
${s}`);
console.log(`絵 ${pics.length} 枚・${pics.map((f) => fs.statSync(path.join(IMG, f)).size).reduce((a, b) => a + b, 0) >> 10}KB`);
