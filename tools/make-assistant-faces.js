// ★いまの顔アイコンはこの道具で作らない(2026-12-24 r1223-432)。作るのは tools/assistant/face-icons-cut.py・切る場所は face-icons-crops.json。
//   ここを流すと前の切り方に戻る(tools/assistant/face-icons-cut-check.js が落とす)。前の切り方の記録として残す
// 助手(みゅあ・きき…)の表情画像から、吹き出し用の小さい顔アイコンを作る。
//
// monster-hero/images/assistant/<prefix>_*.PNG は 1536x1024 の全身絵で1枚1.5MBある。
// 吹き出しの顔は48〜72pxしかないので、そのまま読むと表情を変えるたびに1.5MBを
// 取りに行くことになり、モバイル回線では待たされる。そこで顔まわりだけを正方形に
// 切り出し、256pxへ縮めたものを images/assistant/face/ へ書き出しておく。
//
//   node tools/make-assistant-faces.js
//
// 表情画像を差し替えたり増やしたりしたら、このコマンドを流し直す。
// 切り出す位置は透明でない範囲(＝キャラの輪郭)から自動で決めるので、
// 立ち位置が多少違ってもそのまま使える。
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { createCanvas, loadImage } = require('canvas');
// 書き出しは減色(パレット)PNGにする。
// canvas の toBuffer は RGBA のままなので、同じ絵でも 3倍近く重くなる
// (実測: みゅあ normal で 43KB → 121KB)。吹き出しは 48〜72px でしか出さないので、
// 256色まで落としても見た目は変わらない。ここを通さないと、このツールを流すたびに
// 配信物が重くなっていく(2026-09-05に実際そうなっていた)
let sharp = null;
try { sharp = require('sharp'); } catch { /* 無ければ減色せずに書き出す */ }

const root = path.resolve(__dirname, '..');
// 引数に服の絵のフォルダ(例: monster-hero/images/assistant/halloween)を渡すと、そこの絵から
// <そのフォルダ>/face/ へ顔アイコンを作る(助手の着替え用。切り出し方は COSTUME_TUNE を使う)
const costumeArg = process.argv[2] ? path.resolve(root, process.argv[2]) : null;
const srcDir = costumeArg || path.join(root, 'monster-hero/images/assistant');
const outDir = path.join(srcDir, 'face');
const OUT_SIZE = 256;      // 書き出す顔アイコンの一辺(px)。表示は最大72pxなので余裕がある
const ALPHA_MIN = 24;      // これ以上の不透明度をキャラの一部とみなす
const HEAD_RATIO = 0.46;   // キャラ全体の高さに対する「顔まわり」の一辺の比率
// キャラの上端から、この比率だけ下げた位置を切り出しの上端にする。
// 負の値を書くと「キャラの上端より上」から切り出す(バストアップの絵で顔を枠の中央へ
// 下ろしたいときに使う)。枠が画像からはみ出す場合は下の clamp が画像の中へ収める。
// みゅあはうさ耳が高く伸びているため、上端から切ると耳が枠の真ん中に来て顔が下へ押し出され、
// 丸く切ったときに顔が中心から外れてしまう。少し下げて顔が真ん中に来るようにする
const HEAD_TOP_SKIP = 0.09;
// 助手ごとに切り出し方が違うとき(髪や耳の伸び方が違う)は、ここへ上書きを足す。
// 書かなければ上の既定値をそのまま使う
const PER_ASSISTANT_BASE = {
  // myua: { headRatio: 0.46, headTopSkip: 0.09 },
  // ききは頭上のリボンがみゅあのうさ耳よりさらに高く伸びているため、既定の
  // headTopSkip(0.09)のままだとリボンの分量に押し出されて顔が下へ寄り、
  // 丸く切ったときに顎が枠外へ出てしまう。skipを広げてリボンの先まで
  // 読み飛ばし、ratioも広げてみゅあと同じくらい引いた(=顔が枠に占める
  // 割合が近い)構図にした。数値はheadFill/headCx/headCyをみゅあの
  // 実測値(63%/45%/53%)と突き合わせて選んだ
  kiki: { headRatio: 0.60, headTopSkip: 0.14 },
  // ももすけは元絵が正方形(512x512)のバストアップで、みゅあ・ききの全身絵(1536x1024)とは
  // 構図がまったく違う。全身絵は「キャラの高さ＝ほぼ画像の高さ」なので ratio 0.46 で
  // 頭まわりだけが切り出せるが、ももすけはキャラの高さ(288px)の大半が既に頭なので、
  // 同じ感覚の ratio では顔だけの大写しになる。
  //
  // 2026-09-05に絵を差し替えたとき、この違いのせいで顔アイコンの占有が
  // 91〜93% になっていた(みゅあ63〜70% / きき61〜66%)。ももすけだけ顔が大きく、
  // 3人を並べたときにそろって見えない。
  // 頭の高さより広く切り出す(ratio>1)ことで、みゅあ・ききと同じくらいの
  // 「引き」にそろえる。skipを負にしているのは、キャラの上端より上まで枠を広げて
  // 顔を枠の中央へ下ろすため(そうしないと顔が上に寄る)。
  //
  // 数値は8表情ぶんを tools/assistant-face-check.js で実測して選んだ。
  //   ももすけ 占有66〜70% / 肌の縦55〜58%
  //   みゅあ   占有63〜70% / 肌の縦53〜55%
  //   きき     占有61〜66% / 肌の縦59〜61%
  // ratio を上げると引きが強くなって占有が下がり、skip を上げると顔が上へ寄る。
  momosuke: { headRatio: 0.80, headTopSkip: 0.00 },
  // ドラは元絵(384x384)が**頭だけ**の絵で、ももすけのバストアップよりさらに寄っている。
  // キャラの高さ＝ほぼ頭の高さなので、既定の ratio 0.46 だと目のあたりで切れて
  // 口が入らなかった(占有96%)。頭の高さより広く切り出して、みゅあ・きき・ももすけと
  // 同じくらいの「引き」にそろえる。skip を負にしているのは枠を上へ広げるため。
  dra: { headRatio: 1.02, headTopSkip: -0.05 },
  // あつ(2026-10-22)は 768x1024 の腰から上の絵で、頭の上に王冠がある。既定(0.46・0.09)だと寄りすぎて王冠が切れた(占有79〜91%)。
  // 2026-10-22 社長「顔アイコンをもっと近くにしたい」→ 0.40・0.05 へ寄せたら「寄せ過ぎ」→ 3案から社長が選んだ A(前の 0.62 と 0.40 の中間)の 0.51・0.0。
  //   王冠は全部見える
  //   髪が左へ広がるぶん、頭の形の真ん中より顔が右に出るので、枠を右へずらして顔を真ん中へ
  atsu: { headRatio: 0.51, headTopSkip: 0.0, headShiftX: 0.06 },
  // きゅうこ(2026-10-22)は 384x512 の胸から上の絵。社長が4案から選んだ B「頭ぜんぶ」(元絵の (45,20)〜(345,320) の正方形)に合わせた
  //   輪郭の高さ 505px(上端7)に対して一辺300 → ratio 0.594、上端20 → skip 0.026
  kyuko: { headRatio: 0.594, headTopSkip: 0.026 },
  // ソラシド(2026-10-27)は きゅうこと同じ 384x512 の胸から上の絵(髪の上端と絵の下端を枠いっぱいにそろえた)。
  //   社長が4案から C「頭と首」を選んだ(一辺 = 輪郭の高さ × 0.68)。社長「センター調整はして」
  //   首を傾けた絵が多く、頭の形の真ん中と顔の真ん中がずれるので、表情ごとに顔のまんなか(目と鼻のあいだ。絵の幅・高さに対する 0〜1)を
  //   faceCenters に書き、その点を丸のまんなかに置く(docs/rules/ASSETS.md「顔のまんなかは1か所で決める」の助手の形)
  //   社長「もうちょい下にしたい」→ 3段の見本から「2 中くらい」を選んだ(2026-10-27)。顔のまんなかを、丸のまんなかより丸の大きさの10%下に置く(faceOffsetY)
  sorashido: { headRatio: 0.68, faceOffsetY: 0.10, faceCenters: {
    normal: [0.509, 0.419], happy: [0.475, 0.414], troubled: [0.56, 0.44], excited: [0.563, 0.436],
    angry: [0.563, 0.405], surprise: [0.542, 0.406], wink: [0.568, 0.443], crying: [0.575, 0.345],
  } },
  // えるびん(2026-11-05)は きゅうこ・ソラシドと同じ 384x512 の胸から上の絵(髪が大きく広がる)。既定(0.46・0.09)だと寄りすぎで、
  //   枠が頭で埋まらなかった(占有50〜55%)。きゅうこと同じ「頭ぜんぶ」の切り方(0.594・0.026)にそろえた(占有63〜82%。ソラシドの「頭と首」0.68 と見比べて選んだ)
  erubin: { headRatio: 0.594, headTopSkip: 0.026 },
};

// 着替えの絵(2026-10-04 ハロウィン衣装)は構図が元の服と違う(みゅあは縦長の全身、ききとももすけは正方形のバストアップ)ので、別の切り出し方を使う
const COSTUME_TUNE = {
  myua: { headRatio: 0.50, headTopSkip: 0.12 },
  kiki: { headRatio: 0.62, headTopSkip: 0.06 },
  momosuke: { headRatio: 0.62, headTopSkip: 0.06 },
};
// 服の絵のフォルダごとの上書き(フォルダの名前で引く)。絵の構図が服ごとに違うとき
//   card-master … みゅあの MASTER の服(2026-10-27)。全身が画面いっぱいで羽も広いので、ハロウィンの値だと引きすぎて胸元まで入る
const COSTUME_DIR_TUNE = {
  'card-master': { myua: { headRatio: 0.42, headTopSkip: 0.05 } },
  // えるびんの衣装『石油王』(2026-11-05)。通常の絵と同じ 384x512 の胸から上の絵。通常の 0.594 だと頭の布(クーフィーヤ)の上が切れるので、
  //   布のぶんだけ引いた 0.66(顔の大きさは通常の顔とほぼ同じ。0.594・0.66・0.72 を並べて選んだ)
  sekiyuou: { erubin: { headRatio: 0.66, headTopSkip: 0.0 } },
  // きゅうこの冬服(2026-11-16)。元の絵が全身画(高さ約2900px)なので、顔まわりは全体の 0.22 ほど
  winter: { kyuko: { headRatio: 0.22, headTopSkip: 0.0, fullQuality: true } },
};
const PER_ASSISTANT = costumeArg ? { ...COSTUME_TUNE, ...(COSTUME_DIR_TUNE[path.basename(costumeArg)] || {}) } : PER_ASSISTANT_BASE;

// どの接頭辞を処理するかは data/assistants.js の ASSISTANTS から取る。
// 助手を増やしたとき、このツール側を書き換えなくても顔が作られるようにするため
const assistantPrefixes = () => {
  try {
    const src = fs.readFileSync(path.join(root, 'monster-hero/data/assistants.js'), 'utf8');
    const ctx = {};
    vm.createContext(ctx);
    vm.runInContext(`${src}\nglobalThis.__p = ASSISTANTS.map(a => a.imagePrefix).filter(Boolean);`, ctx);
    return [...new Set(ctx.__p)];
  } catch (e) {
    console.log(`data/assistants.js を読めませんでした(${e.message})。myua だけを処理します`);
    return ['myua'];
  }
};

// 透明でない画素の範囲(左右上下)を返す
const opaqueBounds = (ctx, w, h) => {
  const data = ctx.getImageData(0, 0, w, h).data;
  let left = w, right = -1, top = h, bottom = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] < ALPHA_MIN) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  return right < 0 ? null : { left, right, top, bottom };
};

// 顔の中心の横位置。切り出す枠のうち「顔がある高さ」だけを見て重心を取る。
// 頭のてっぺんだけを見ると、片側へ倒れた耳やアホ毛に引っ張られて中心がずれる
const headCenterX = (ctx, w, top, side) => {
  const y0 = Math.round(top + side * 0.30);
  const band = Math.max(1, Math.round(side * 0.50));
  const data = ctx.getImageData(0, y0, w, band).data;
  let sum = 0, count = 0;
  for (let y = 0; y < band; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] < ALPHA_MIN) continue;
      sum += x; count++;
    }
  }
  return count ? sum / count : w / 2;
};

// 接頭辞 → 全身画の名前(助手id)。違うのはみゅあだけ
const FULLBODY_ID = { myua: 'mua' };
const run = async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const prefixes = assistantPrefixes();
  const pattern = new RegExp(`^(${prefixes.join('|')})_.+\\.png$`, 'i');
  const files = fs.readdirSync(srcDir).filter(f => pattern.test(f)).sort();
  if (files.length === 0) { console.log('切り出す画像がありません'); return; }
  console.log(`対象の助手: ${prefixes.join(', ')}`);
  for (const file of files) {
    const prefix = prefixes.find(p => file.toLowerCase().startsWith(`${p.toLowerCase()}_`));
    // 全身画から顔アイコンを作っている表情は上書きしない(2026-11-23 r1119-153 社長「助手絵は最新の全身絵に切り替えて」。
    //   作り方は tools/assistant/life-stand-from-fullbody.py)。古い絵から作り直したいときだけ --force-old
    if (!process.argv.includes('--force-old')) {
      const ex = file.replace(/\.png$/i, '').slice(prefix.length + 1);
      const fbName = `${FULLBODY_ID[prefix] || prefix}${costumeArg ? `_${path.basename(costumeArg)}` : ''}`;
      if (fs.existsSync(path.join(__dirname, '..', 'monster-hero', 'images', 'assistant', 'fullbody', `${fbName}__${ex}.png`))) { console.log(`とばす: ${file}(全身画から作っている)`); continue; }
    }
    const tune = PER_ASSISTANT[prefix] || {};
    const headRatio = Number.isFinite(tune.headRatio) ? tune.headRatio : HEAD_RATIO;
    const headTopSkip = Number.isFinite(tune.headTopSkip) ? tune.headTopSkip : HEAD_TOP_SKIP;
    // headShiftX … 切り出す枠を横へずらす割合(枠の一辺に対して。正は右)。髪が片側へ大きく広がる絵で、頭の形の真ん中と顔の真ん中がずれるときに使う
    const headShiftX = Number.isFinite(tune.headShiftX) ? tune.headShiftX : 0;
    const img = await loadImage(path.join(srcDir, file));
    const src = createCanvas(img.width, img.height);
    const sctx = src.getContext('2d');
    sctx.drawImage(img, 0, 0);
    const bounds = opaqueBounds(sctx, img.width, img.height);
    if (!bounds) { console.log(`NG: ${file} は全部透明です`); continue; }
    const height = bounds.bottom - bounds.top + 1;
    const side = Math.round(height * headRatio);
    // faceCenters … 表情ごとの顔のまんなか(絵の幅・高さに対する 0〜1)。書いてあれば、その点を丸のまんなかに置く。
    // 枠が絵の外へはみ出しても顔をずらさない(はみ出た所は透明のまま)。
    // faceOffsetY … 顔のまんなかを、丸のまんなかから下へずらす割合(丸の大きさに対して。正は下)
    const expr = file.replace(/\.png$/i, '').slice(prefix.length + 1);
    const center = tune.faceCenters && tune.faceCenters[expr];
    if (center) {
      const scale = OUT_SIZE / side;
      const fx = center[0] * img.width, fy = center[1] * img.height;
      const out = createCanvas(OUT_SIZE, OUT_SIZE);
      const octx = out.getContext('2d');
      octx.imageSmoothingEnabled = true;
      octx.imageSmoothingQuality = 'high';
      const offsetY = Number.isFinite(tune.faceOffsetY) ? tune.faceOffsetY : 0;
      octx.drawImage(img, 0, 0, img.width, img.height, OUT_SIZE / 2 - fx * scale, OUT_SIZE * (0.5 + offsetY) - fy * scale, img.width * scale, img.height * scale);
      let buf = out.toBuffer('image/png', { compressionLevel: 9 });
      if (sharp) buf = await sharp(buf).png({ palette: true, colours: 256, effort: 7, compressionLevel: 9 }).toBuffer();
      const outPath = path.join(outDir, file.replace(/\.png$/i, '.PNG'));
      fs.writeFileSync(outPath, buf);
      console.log(`${file} → face/${path.basename(outPath)}  顔のまんなか (${center.join(',')}) を真ん中に・一辺 ${side}px  ${Math.round(buf.length / 1024)}KB`);
      continue;
    }
    let sy = Math.round(bounds.top + height * headTopSkip);
    const cx = headCenterX(sctx, img.width, sy, side);
    let sx = Math.round(cx - side / 2 + side * headShiftX);
    sx = Math.max(0, Math.min(img.width - side, sx));
    sy = Math.max(0, Math.min(img.height - side, sy));
    // fullQuality(2026-11-16 社長): 切り出しを元の大きさのまま・減色なしで出す。
    // ゲーム内に事前ダウンロードの仕組みがあるので容量は気にしなくてよく、
    // 画質を落とすとアップで表示したときに汚くなるため
    const outSide = tune.fullQuality ? side : OUT_SIZE;
    const out = createCanvas(outSide, outSide);
    const octx = out.getContext('2d');
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = 'high';
    octx.drawImage(img, sx, sy, side, side, 0, 0, outSide, outSide);
    let buf = out.toBuffer('image/png', { compressionLevel: 9 });
    if (sharp && !tune.fullQuality) {
      // 透明のふちを残したまま256色へ落とす(palette:true)。
      // effort を上げるほど小さくなるが時間がかかる。8枚×助手数なので 7 で十分速い
      buf = await sharp(buf).png({ palette: true, colours: 256, effort: 7, compressionLevel: 9 }).toBuffer();
    }
    const outPath = path.join(outDir, file.replace(/\.png$/i, '.PNG'));
    fs.writeFileSync(outPath, buf);
    const before = fs.statSync(path.join(srcDir, file)).size;
    console.log(`${file} → face/${path.basename(outPath)}  切り出し ${side}px (${sx},${sy})  ${(before/1024/1024).toFixed(2)}MB → ${(buf.length/1024).toFixed(0)}KB`);
  }
};

run().catch(e => { console.error(e); process.exit(1); });
