// モンスターの顔の小さい写しを作る(画面で42px以下の枠・染色なしの時だけ使う)。
// 本体は全身の絵から MONSTER_FACE_CROP の範囲を切り取って顔を出すので、28px の顔でも全身の原本(約130KB)を読んでいた。
// 同じ範囲を先に切り取った 128px の写しを images/monster-face-s/ に置く。原本は触らない。
// あわせて、一覧や編成の札に出す全身の小さい写し(長い辺 480px)を images/monster-body-s/ に置く(使うのは msxBodyS だけ)。
//   node tools/image/make-monster-face-small.js [--check]
const fs = require('fs'); const path = require('path'); const vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..'); const G = path.join(ROOT, 'monster-hero'); const sharp = require(path.join(ROOT, 'tools', 'node_modules', 'sharp'));
const crypto = require('crypto'); const CHECK = process.argv.includes('--check'); const OUT = path.join(G, 'images', 'monster-face-s'); const BODY = path.join(G, 'images', 'monster-body-s'); const STATE = path.join(ROOT, 'tools', 'image', 'monster-face-small.json');
const src = fs.readFileSync(path.join(G, 'src', 'parts', '15-dye-and-art.jsx'), 'utf8'); const i = src.indexOf('const MONSTER_FACE_CROP = {'); const crop = vm.runInNewContext(`(${src.slice(src.indexOf('{', i), src.indexOf('\n};', i) + 2)})`);
(async () => {
  let ng = 0; const old = fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, 'utf8')) : {}; const st = {}; fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(BODY, { recursive: true });
  const urls = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'image', 'monster-face-src.json'), 'utf8'));
  for (const [id, c] of Object.entries(crop)) {
    const rel = urls[id]; if (!rel) { console.log(`飛ばす: ${id}(元の絵の道筋が分からない)`); continue; }
    const f = path.join(G, rel); const h = crypto.createHash('sha256').update(fs.readFileSync(f)).update(JSON.stringify(c)).digest('hex').slice(0, 12); const out = path.join(OUT, `${id}.webp`); st[id] = h;
    if (old[id] === h && fs.existsSync(out) && fs.existsSync(path.join(BODY, `${id}.webp`))) continue;
    if (CHECK) { console.log(`NG: ${id} の写しが古い・無い(node tools/image/make-monster-face-small.js で作り直す)`); ng += 1; continue; }
    const m = await sharp(f).metadata(); const left = Math.round(c[0] * m.width); const top = Math.round(c[1] * m.height);
    await sharp(f).extract({ left, top, width: Math.min(m.width - left, Math.round((c[2] - c[0]) * m.width)), height: Math.min(m.height - top, Math.round((c[3] - c[1]) * m.height)) }).resize(128, 128, { fit: 'fill' }).webp({ quality: 90, alphaQuality: 100, effort: 6 }).toFile(out);
    await sharp(f).resize({ width: 480, height: 480, fit: 'inside', withoutEnlargement: true }).webp({ quality: 86, alphaQuality: 92 }).toFile(path.join(BODY, `${id}.webp`));
  }
  if (!CHECK) fs.writeFileSync(STATE, JSON.stringify(st, null, 1) + '\n');
  console.log(ng ? `NG ${ng}件` : `OK: モンスターの顔の小さい写し ${Object.keys(st).length}枚がそろっている`); process.exit(ng ? 1 : 0);
})();
