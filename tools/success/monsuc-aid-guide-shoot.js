#!/usr/bin/env node
// モンサクの助手の「特別な力の使い方」の絵(助手を選ぶ画面の詳細ページ・ヘルプ「助手ごとの特別な力」の両方で使う)を、
// 今のゲームの画面で撮り直す。助手ごとに「使う画面」と「カットイン」の2枚(2026-12-06 クラフト・台帳 r1206-027)
//   みゅあ … トレーニングを選ぶ画面の下(声援の判子の札) / キラキラ声援のカットイン
//   きき   … トレーニングを選ぶ画面の下(入魂の判子の札) / 一撃入魂のカットイン
//   あつ   … あつ流アレンジの能力を選ぶ窓 / あつ流アレンジのカットイン(MsxAxCutin の atsu)
// 絵は2つの検査(monsuc-ax3-browser-check.js・monsuc-atsu-arrange-browser-check.js)に止め絵を撮らせ、幅390の見た目(2倍の細かさ)から切り出す。
// 検査は決まった手の育成を作るので、画面が変わらなければ毎回同じ絵になる。助手の見た目の試し(aidlook)は切った絵(公開中の見た目)を使う。
//
// 使い方(先に node tools/build.js):
//   node tools/success/monsuc-aid-guide-shoot.js            … 撮り直して images/guide/monsuc-aid-<助手>-<use|cut>-v<N+1>.jpg に書き、
//                                                              56-monhero-success-start.jsx と data/help.js の参照を新しい名前へ替え、古い絵を消す
//                                                              (ヘルプの絵はキャッシュキーが付かないので、撮り直すたびに名前を変える)
//   node tools/success/monsuc-aid-guide-shoot.js --check    … 撮って今の絵と見比べるだけ(書かない)。大きく違えば「撮り直しどき」と出して 1 で終わる
//   MSX_B4=1 node tools/success/monsuc-aid-guide-shoot.js --dir <フォルダ> --check … 印 monsucBeta4 を入れる前の試し(印を入れた写しで撮る)。印を入れたあとは MSX_B4 なしで β4 の形になる
//   node tools/success/monsuc-aid-guide-shoot.js --new        … 新しい助手3人の絵だけを、今の番号のまま撮り直す(印が切でも撮れる。3人の絵は印が入るまで画面に出ない)
//   node tools/success/monsuc-aid-guide-shoot.js --dir <フォルダ> … 撮った絵をそのフォルダにも置く(確かめる用)
// 撮ったときの部品の指紋を tools/success/monsuc-aid-guide-shots.json に残す。help-guide-check.js が、撮ったあとに部品が変わったら知らせる
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFile } = require('child_process');
const { B4 } = require('./beta4-copy');
const ROOT = path.resolve(__dirname, '..', '..');
const GUIDE = path.join(ROOT, 'monster-hero', 'images', 'guide');
const REFS = ['monster-hero/src/parts/56-monhero-success-start.jsx', 'monster-hero/data/help.js'];
const MANIFEST = path.join(__dirname, 'monsuc-aid-guide-shots.json');
// 写る部品(ここが変わったら絵が古くなるかもしれない)。help-guide-check.js もこの一覧を読む
const PARTS_OLD = ['monster-hero/src/parts/56-monsuc-aidx.jsx', 'monster-hero/src/parts/56-monsuc-atsuarr.jsx', 'monster-hero/src/parts/56-monsuc-aidlook.jsx'];
const PARTS = B4 ? [...PARTS_OLD, 'monster-hero/src/parts/56-monsuc-aid2.jsx', 'monster-hero/src/parts/56-monsuc-aidinfo.jsx'] : PARTS_OLD;
const NAME_RE = /images\/guide\/monsuc-aid-(mua|kiki|atsu|sorashido|kyuko|erubin)-(use|cut)-v(\d+)\.jpg/g;
// [助手, 種類, 止め絵, 上端, 下端, 知らせる線](y は見た目の座標・幅390×高さ844)
//   知らせる線 … --check で今の絵との違い(0〜255)がこれを超えたら撮り直しどき。撮るたびの揺れは みゅあのカットインだけ 10 前後(光の粒が動く)・ほかは 0〜1。
//   12/5〜12/6 の見た目の直しの前の絵との違いは 12〜29 だった
const CUTS_B3 = [
  ['mua', 'use', 'ax3-mua-02-select.png', 568, 844, 6],
  ['mua', 'cut', 'ax3-mua-03-cutin.png', 176, 656, 15],
  ['kiki', 'use', 'ax3-kiki-02-select.png', 568, 844, 6],
  ['kiki', 'cut', 'ax3-kiki-03-cutin.png', 176, 656, 6],
  ['atsu', 'use', 'sheet-390.png', 477, 844, 6],
  ['atsu', 'cut', 'cut-390.png', 190, 656, 6],
];
// β4 の木の画面(印 monsucBeta4 が入。または MSX_B4=1 の試し)。新しい助手3人の絵は、この形でだけ撮れる(monsuc-aid2-browser-check.js の止め絵)
const CUTS_NEW = [
  ['sorashido', 'use', 'sorashido-new-3-picked-tate.png', 112, 734, 6],
  ['sorashido', 'cut', 'sorashido-due-5-cut-tate.png', 296, 520, 6],
  ['kyuko', 'use', 'kyuko-new-3-board-tate.png', 146, 698, 6],
  ['kyuko', 'cut', 'kyuko-due-5-cut-tate.png', 296, 520, 6],
  ['erubin', 'use', 'erubin-new-2-sheet-tate.png', 218, 624, 6],
  ['erubin', 'cut', 'erubin-due-5-cut-tate.png', 296, 520, 6],
];
const CUTS_B4 = [
  ['mua', 'use', 'ax3-mua-look-02-select.png', 464, 844, 6],
  ['mua', 'cut', 'ax3-mua-look-03-cutin.png', 180, 632, 15],
  ['kiki', 'use', 'ax3-kiki-look-02-select.png', 464, 844, 6],
  ['kiki', 'cut', 'ax3-kiki-look-03-cutin.png', 180, 632, 6],
  ['atsu', 'use', 'sheet-390.png', 198, 646, 6],
  ['atsu', 'cut', 'cut-390.png', 180, 632, 6],
  ...CUTS_NEW,
];
const CUTS = process.argv.includes('--new') ? CUTS_NEW : B4 ? CUTS_B4 : CUTS_B3;
const CHECK = process.argv.includes('--check');
const di = process.argv.indexOf('--dir');
const DIR = di > 0 ? path.resolve(process.argv[di + 1] || '') : '';
let sharp;
try { sharp = require('sharp'); } catch (e) { sharp = require(path.join(ROOT, 'tools', 'node_modules', 'sharp')); }

const partsPrint = () => Object.fromEntries(PARTS.map((p) => [p, crypto.createHash('sha1').update(fs.readFileSync(path.join(ROOT, p))).digest('hex').slice(0, 12)]));
const curVer = () => { let v = 0; for (const f of REFS) for (const m of fs.readFileSync(path.join(ROOT, f), 'utf8').matchAll(NAME_RE)) v = Math.max(v, Number(m[3])); return v; };
// 2枚の絵の違い(0〜255): 小さく縮めた白黒の画素の差の平均
const diff = async (a, b) => {
  const g = (x) => sharp(x).resize(96, 96, { fit: 'fill' }).grayscale().raw().toBuffer();
  const [p, q] = await Promise.all([g(a), g(b)]);
  let s = 0; for (let i = 0; i < p.length; i++) s += Math.abs(p[i] - q[i]);
  return s / p.length;
};

(async () => {
  const ver = curVer();
  if (!ver) { console.log('NG: 参照の中に monsuc-aid-*-v<N>.jpg が見つからない'); process.exit(1); }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'monsuc-aid-guide-'));
  const env = { ...process.env, SHOT_DIR: tmp, SHOT_BREEDER: 'ブリーダー', SHOT_CALLNAME: 'ブリーダーさん', SHOT_DPR: '2' };
  const NEW_ONLY = CUTS === CUTS_NEW;
  if (!NEW_ONLY && !B4 && !CHECK) { console.log('NG: 印 monsucBeta4 が切のまま全部を撮り直すと、新しい助手3人の絵が撮れず番号がそろわない。--new か、印を入れてから'); process.exit(1); }
  const tests = [...(NEW_ONLY ? [] : ['monsuc-ax3-browser-check.js', 'monsuc-atsu-arrange-browser-check.js']), ...(NEW_ONLY || B4 ? ['monsuc-aid2-browser-check.js'] : [])];
  // 2つまでは同時に回す(3つ重ねると、カットインを撮る瞬間がずれやすい)
  const shoot = (t) => new Promise((done) => execFile(process.execPath, [path.join(__dirname, t)], { env, timeout: 600000, maxBuffer: 1 << 26 }, (e) => { if (e) console.log(`注意: ${t} にNGがある(止め絵は撮れているかもしれない)`); done(); }));
  await Promise.all(tests.slice(0, 2).map(shoot)); for (const t of tests.slice(2)) await shoot(t);
  const shots = [];
  for (const [aid, kind, file, y0, y1, line] of CUTS) {
    const src = path.join(tmp, file);
    if (!fs.existsSync(src)) { console.log(`NG: ${aid}-${kind} が撮れない(${file} が無い)`); process.exitCode = 1; continue; }
    const m = await sharp(src).metadata(); const k = m.width / 390;
    const top = Math.round(y0 * k); const h = Math.min(m.height, Math.round(y1 * k)) - top;
    const buf = await sharp(src).extract({ left: 0, top, width: m.width, height: h }).jpeg({ quality: 80, mozjpeg: true }).toBuffer();
    shots.push({ aid, kind, buf, line });
    if (DIR) { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(path.join(DIR, `monsuc-aid-${aid}-${kind}.jpg`), buf); }
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  if (process.exitCode) process.exit(1);

  if (CHECK) {
    let stale = 0;
    for (const { aid, kind, buf, line } of shots) {
      const cur = path.join(GUIDE, `monsuc-aid-${aid}-${kind}-v${ver}.jpg`);
      if (!fs.existsSync(cur)) { console.log(`NG: ${path.relative(ROOT, cur)} が無い`); stale++; continue; }
      const d = await diff(cur, buf);
      const big = d > line; if (big) stale++;
      console.log(`${big ? '撮り直しどき' : 'OK'}: ${aid}-${kind} 今の画面との違い ${d.toFixed(1)}(線 ${line})`);
    }
    if (stale) { console.log(`\n${stale}枚が今の画面と大きく違います → node tools/success/monsuc-aid-guide-shoot.js で撮り直す`); process.exit(1); }
    console.log('\n紹介の絵は今の画面とそろっています'); return;
  }

  const next = NEW_ONLY ? ver : ver + 1;
  for (const { aid, kind, buf } of shots) {
    const out = path.join(GUIDE, `monsuc-aid-${aid}-${kind}-v${next}.jpg`);
    fs.writeFileSync(out, buf);
    console.log(`書いた: ${path.relative(ROOT, out)} (${Math.round(buf.length / 1024)}KB)`);
  }
  for (const f of REFS) {
    const p = path.join(ROOT, f); const s = fs.readFileSync(p, 'utf8');
    const t = s.replace(NAME_RE, (_, aid, kind) => `images/guide/monsuc-aid-${aid}-${kind}-v${next}.jpg`);
    if (t !== s) { fs.writeFileSync(p, t); console.log(`参照を v${next} へ: ${f}`); }
  }
  for (const f of fs.readdirSync(GUIDE)) {
    const m = /^monsuc-aid-(?:mua|kiki|atsu|sorashido|kyuko|erubin)-(?:use|cut)-v(\d+)\.jpg$/.exec(f);
    if (m && Number(m[1]) !== next) { fs.rmSync(path.join(GUIDE, f)); console.log(`消した: images/guide/${f}`); }
  }
  if (!NEW_ONLY) fs.writeFileSync(MANIFEST, `${JSON.stringify({ ver: next, parts: partsPrint() }, null, 2)}\n`);
  console.log(`\n指紋: ${path.relative(ROOT, MANIFEST)}\nこのあと node tools/build.js → node tools/image-asset-check.js`);
})().catch((e) => { console.error(e); process.exit(1); });
