#!/usr/bin/env node
// 助手の全身画(monster-hero/images/assistant/fullbody/*.png)に、「囲まれた背景の残り」が無いかを見る検査(助手部ナカヨシ)。
//   経緯: 2026-11-12 社長「あつは、コートの内側・両足のあいだに白い背景が抜けずに残っている」。外から切り抜くだけでは、
//   腕と頭・両足のあいだのように輪郭に囲まれた背景は抜けない。濃い背景に置くと白く浮く。
//   見方: 白に近い・不透明な画素のつながりのうち、透明な所に一度も触れていない塊の最大の大きさを、絵ごとの許す大きさと比べる。
//   服の白(靴・ソックス・ドレス)は残してよいので、絵ごとに「いまの白の最大」を許す大きさとして持つ。
//   直し方: tools/assistant/life-fullbody-art.py の POCKETS に、その背景の座標(元の絵の上)を足して回す。許す大きさを上げて済ませない
const fs = require('fs');
const path = require('path');
const { createCanvas, Image } = require('canvas');

const DIR = path.join(__dirname, '..', '..', 'monster-hero', 'images', 'assistant', 'fullbody');
const DEFAULT_MAX = 300; // 表に無い絵(新しく足した絵)は、これを超える白の塊があれば止める
// 絵ごとの許す大きさ(画素)。いまの服の白の最大に、ゆとりを付けたもの
const ALLOWED = {
  // 2026-12-08 夜の全検査(run 47939029235)で、次の4枚の白い塊が前の値を超えた。目で見て4枚とも服の白で、背景の残りではないことを確かめた(中心はいまの絵の上)
  'kiki': 2100, // 2026-12-08: 中心 515,2260 は右足の白いハイソックス(服の白・いまの最大 25016画素 / 高さ2880)
  'sorashido': 700, // ソラシド 700: 2026-11-23 全身画の作り直し(#7292・高さ2560)で白い靴底が 6815画素(背景の残りではない)
  'kiki_halloween': 1000, 'kyuko': 2500, 'momosuke': 1500,
  'mua_halloween': 1000, 'mua_card-master': 1400,
  // 2026-11-15 r1115-143: 減色をやめたら、服の白(ももすけハロウィンの耳の白い毛・ソラシド補正の白い着物)がまだらに分かれず1つの塊になった。目で見て背景の残りではないことを確かめた
  'momosuke_halloween': 400, 'sorashido_hosei': 600,
  // 2026-11-12 ふちをなめらかにして、みゅあのストッキング(服の白)が透明に触れなくなった(いまの最大 3030)
  'mua': 5000, // 2026-12-08: 中心 606,1631 は白いストッキングの脚(服の白・いまの最大 34957画素 / 高さ2191)
  // 2026-11-20 ツインテール: 囲まれた白の最大は白い靴下と上履き(服の白)。目で見て背景の残りではないことを確かめた(中心 524,2343 は右足の靴下)
  'kiki_twintail': 3000,
  // 2026-11-25 みゅあのサンタ: 囲まれた白の最大はスカートのすその白いファー(服の白)。目で見て背景の残りではないことを確かめた(中心 446,1050)
  'mua_santa': 5000,
  // ききのサンタ: 囲まれた白の最大はサンタ帽の白いファーの帯(服の白・中心 325,189)。目で見て背景の残りではないことを確かめた
  'kiki_santa': 2000,
  // ももすけのサンタ: 囲まれた白の最大はサンタ帽の白いファーの帯(服の白・中心 342,96)。目で見て背景の残りではないことを確かめた
  'momosuke_santa': 2800, // 2026-12-08: 中心 251,466 はサンタ帽の白いうさ耳(服の白・いまの最大 43193画素 / 高さ3276)
  // ソラシドのクリスマス(探偵): 囲まれた白の最大は白いハイソックス(服の白・中心 228,1694)。目で見て背景の残りではないことを確かめた
  'sorashido_santa': 2400,
  // きゅうこのサンタ: 囲まれた白の最大はケープの白いファーの襟(服の白・中心 352,360)。目で見て背景の残りではないことを確かめた
  'kyuko_santa': 3200, // 2026-12-08: 中心 1010,2231 は白いタイツの脚(服の白・いまの最大 41385画素 / 高さ2975)
};

const nearWhite = (d, i) => d[i + 3] >= 250 && Math.min(d[i], d[i + 1], d[i + 2]) >= 225
  && Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) <= 22;

const worstEnclosedWhite = (file) => {
  // node-canvas は WebP を読めないので、WebP は sharp で RGBA の画素を読む(tools/assistant/sharp-raw.js)。
  //   前は Python(PIL)で PNG に直して渡していた(2026-11-28 r1126-095)が、CI の機械に PIL が無く止まっていた(2026-12-14。
  //   ふちの検査 life-fullbody-edge-check.js が 2026-12-08 r1207-012 で sharp へ替えたのと同じ口)
  let w, h, d;
  if (/\.webp$/i.test(file)) {
    const out = require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'sharp-raw.js'), 'read', file], { maxBuffer: 512 * 1024 * 1024 });
    const nl = out.indexOf(10);
    [w, h] = out.toString('ascii', 0, nl).split(' ').map(Number);
    d = out.subarray(nl + 1);
  } else {
    const img = new Image();
    img.src = fs.readFileSync(file);
    w = img.width; h = img.height;
    const cv = createCanvas(w, h);
    const ctx = cv.getContext('2d');
    ctx.drawImage(img, 0, 0);
    d = ctx.getImageData(0, 0, w, h).data;
  }
  // 透明に近い所(アルファ128未満)から3画素以内か。2026-11-12 ふちを半透明でなめらかにしたので、半透明の帯の分だけ広く見る(前は40未満から2画素)
  const near = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) if (d[p * 4 + 3] < 128) near[p] = 1;
  for (let r = 0; r < 3; r++) {
    const prev = near.slice();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const p = y * w + x;
      if (!prev[p] && ((x > 0 && prev[p - 1]) || (x < w - 1 && prev[p + 1]) || (y > 0 && prev[p - w]) || (y < h - 1 && prev[p + w]))) near[p] = 1;
    }
  }
  const seen = new Uint8Array(w * h);
  let worst = 0, at = null;
  for (let s = 0; s < w * h; s++) {
    if (seen[s] || !nearWhite(d, s * 4)) continue;
    const stack = [s]; seen[s] = 1;
    let n = 0, touch = false, sx = 0, sy = 0;
    while (stack.length) {
      const p = stack.pop(); n++; sx += p % w; sy += (p / w) | 0;
      if (near[p]) touch = true;
      const x = p % w, y = (p / w) | 0;
      for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1]) {
        if (q >= 0 && !seen[q] && nearWhite(d, q * 4)) { seen[q] = 1; stack.push(q); }
      }
    }
    if (!touch && n > worst) { worst = n; at = [Math.round(sx / n), Math.round(sy / n)]; }
  }
  return { worst, at, h };
};

let failed = 0;
for (const f of fs.readdirSync(DIR).filter((n) => /\.(png|webp)$/.test(n)).sort()) { // WebP の服あり(2026-11-28 r1126-095)
  const name = f.replace(/\.(png|webp)$/, '');
  if (name.includes('__')) continue; // 表情の絵は、元の絵(表情なし)と同じ作り方
  const { worst, at, h } = worstEnclosedWhite(path.join(DIR, f));
  // 許す大きさは、高さ 768 の絵で測った画素。元の大きさで作り直した絵(高さ約1530・2026-11-15 r1115-143)は、面積の比で読みかえる(同じ服の白が4倍の画素になる)
  const max = Math.round((ALLOWED[name] ?? DEFAULT_MAX) * Math.max(1, (h / 768) ** 2));
  if (worst > max) {
    failed++;
    console.log(`NG ${f}: 囲まれた白い塊 ${worst}画素(許す ${max})。中心 ${at[0]},${at[1]} — 背景の残りなら life-fullbody-art.py の POCKETS に座標を足して回す`);
  }
}
console.log(failed ? `全身画の囲まれた背景: ${failed}枚で残りあり` : '全身画の囲まれた背景: OK');
process.exitCode = failed ? 1 : 0;
