// モンサクの技の絵(資料の技アイコン)を、使う技の分だけ配信用に作る(2026-11-15 社長 r1115-003)。
//   元: docs/reference/line-mf/monster-skill-data/skill-icons/sk-####.png(832枚・ファイル名が技ID・資料のまま。そのまま配信しない)
//   使う技: data/assistant-masmon-techs.js の技のうち、id が資料の skillId と同じもの(名前も同じことを確かめる)
//   出力: monster-hero/images/success/skill/sk-####.png(96×96・減色PNG) と、56-monhero-success-start.jsx の「技の絵のある id」の一覧(印の間だけ書き換える)
//   82×82 の元は右下に消費ガッツの数字が焼き込まれている(うちの数字と食い違う)。置いてある絵からは消してある(2026-12-25)。新しく足した時は panel.py の DIG・OPS に足して消す
//   資料に無い技(オリジナルモンスター)の絵は tools/success/skill-icons-original/make.py が <技id>.png で作る(2026-11-15 r1115-046)。
//     ここでは消さずに一覧へ足すだけ(作り方の表 recipe.json に載っている技で、絵が置いてある物)
//   もう置いてある絵は作り直さない: 左下の色の玉を消して手で直してある(2026-12-25 r1223-800・tools/success/skill-icon-orb/clean.py)。元から作り直すと玉が戻る
//   パネル(背景)は全部同じうすい灰色の1枚: tools/success/skill-icon-panel/panel.py(2026-12-25 r1223-807)。--check が、ふちの画素が panel.png と同じかを見る
//   使い方: node tools/success/build-skill-icons.js   (--check で、一覧と置いてある絵が合っているかだけ見る)
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const sharp = require(path.join(ROOT, 'tools', 'node_modules', 'sharp'));
const SRC = path.join(ROOT, 'docs', 'reference', 'line-mf', 'monster-skill-data');
const OUT = path.join(ROOT, 'monster-hero', 'images', 'success', 'skill');
const JSX = path.join(ROOT, 'monster-hero', 'src', 'parts', '56-monhero-success-start.jsx');
const SIZE = 96;
const { ASSISTANT_MASMON_TECHS: T } = require(path.join(ROOT, 'monster-hero', 'data', 'assistant-masmon-techs.js'));
const ref = {};
for (const f of fs.readdirSync(path.join(SRC, 'monster-skills-by-blood'))) {
  const j = JSON.parse(fs.readFileSync(path.join(SRC, 'monster-skills-by-blood', f), 'utf8'));
  for (const s of j.skills) ref[s.skillId] = s;
}
const ids = new Set(); let none = 0; let mismatch = 0;
for (const list of Object.values(T.species)) for (const t of list) {
  const r = ref[t.id];
  if (!r) { none++; continue; }
  if (r.name !== t.name) { mismatch++; continue; }
  if (fs.existsSync(path.join(SRC, 'skill-icons', `${t.id}.png`))) ids.add(t.id);
}
const ORIG = Object.keys(JSON.parse(fs.readFileSync(path.join(__dirname, 'skill-icons-original', 'recipe.json'), 'utf8'))).filter((k) => !k.startsWith('_'));
const orig = ORIG.filter((id) => fs.existsSync(path.join(OUT, `${id}.png`)));
const list = [...ids].sort().concat(orig.slice().sort());
// 画像の検査(image-asset-check ④)が「使われている」と数えられるよう、完全なパスで書く
const pathsOf = () => list.map((i) => `images/success/skill/${i}.png`);
const block = () => `/* skill-icons:begin(tools/success/build-skill-icons.js が書く) */\nconst MSX_SKILL_ICONS = new Set([\n${pathsOf().map((x) => `'${x}'`).join(',')}]);\n/* skill-icons:end */`;
(async () => {
  const check = process.argv.includes('--check');
  if (!check) {
    fs.mkdirSync(OUT, { recursive: true });
    const keep = new Set(list.map((i) => `${i}.png`));
    for (const f of fs.readdirSync(OUT)) if (!keep.has(f)) fs.unlinkSync(path.join(OUT, f));
    for (const id of ids) {
      if (fs.existsSync(path.join(OUT, `${id}.png`))) continue; // 玉を消した絵を上書きしない
      await sharp(path.join(SRC, 'skill-icons', `${id}.png`)).resize(SIZE, SIZE, { fit: 'fill' }).png({ palette: true, quality: 85, effort: 10, colours: 96 }).toFile(path.join(OUT, `${id}.png`));
    }
    let s = fs.readFileSync(JSX, 'utf8');
    const a = s.indexOf('/* skill-icons:begin'); const b = s.indexOf('/* skill-icons:end */');
    if (a < 0 || b < 0) throw new Error('56-monhero-success-start.jsx に skill-icons の印が無い');
    s = s.slice(0, a) + block() + s.slice(b + '/* skill-icons:end */'.length);
    fs.writeFileSync(JSX, s);
  }
  const have = fs.existsSync(OUT) ? fs.readdirSync(OUT).filter((f) => f.endsWith('.png')).length : 0;
  const jsx = fs.readFileSync(JSX, 'utf8'); const inJsx = jsx.includes(block());
  // 左下の色の玉が残っていないか: 玉の後ろの三角の色と、同じ高さの右のふちの色の差(玉のある絵は 1枚(sk-0785)を除いて 100 から。消した絵・玉のない絵は 82 まで)
  const orb = []; const panelNg = [];
  const P = await sharp(path.join(__dirname, 'skill-icon-panel', 'panel.png')).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (const f of have ? fs.readdirSync(OUT).filter((x) => x.endsWith('.png')) : []) {
    const { data: d, info } = await sharp(path.join(OUT, f)).removeAlpha().raw().toBuffer({ resolveWithObject: true }); if (info.width !== SIZE || info.height !== SIZE) { panelNg.push(f); continue; }
    // パネルのふち(上4・下9・左右3画素)は、絵が入らないので panel.png とぴったり同じはず
    let off = 0; for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { if (y >= 4 && y <= 86 && x >= 3 && x <= 92) continue; for (let c = 0; c < 3; c++) if (d[(y * SIZE + x) * info.channels + c] !== P.data[(y * SIZE + x) * P.info.channels + c]) { off++; break; } }
    if (off) panelNg.push(f);
    const m = (x0) => [0, 1, 2].map((c) => { let t = 0; for (let y = 62; y < 66; y++) for (let x = x0; x < x0 + 3; x++) t += d[(y * SIZE + x) * info.channels + c]; return t / 12; }), a = m(2), b = m(91);
    if (a.reduce((t, v, c) => t + Math.abs(v - b[c]), 0) > 95) orb.push(f);
  }
  if (panelNg.length) { console.log(`NG: パネルが共通の灰色の1枚(tools/success/skill-icon-panel/panel.png)と違う絵 ${panelNg.length}枚(${panelNg.slice(0, 6).join(' ')}): tools/success/skill-icon-panel/panel.py でそろえてください`); process.exit(1); }
  if (orb.length) { console.log(`NG: 左下に色の玉が残っている絵 ${orb.length}枚(${orb.slice(0, 6).join(' ')}): tools/success/skill-icon-orb/clean.py で消してください`); process.exit(1); }
  const bytes = fs.existsSync(OUT) ? fs.readdirSync(OUT).reduce((n, f) => n + fs.statSync(path.join(OUT, f)).size, 0) : 0;
  console.log(`技の絵: 資料の絵あり ${ids.size}種 / オリジナルの技 ${orig.length}/${ORIG.length}種 / 資料に無い技 ${none}技 / 名前が食い違う ${mismatch}技 / 置いてある絵 ${have}枚(${Math.round(bytes / 1024)}KB) / 一覧が合っている ${inJsx}`);
  if (have !== list.length || !inJsx || mismatch || orig.length !== ORIG.length) { console.log('NG: 絵か一覧がずれています。node tools/success/build-skill-icons.js で作り直してください'); process.exit(1); }
})();
