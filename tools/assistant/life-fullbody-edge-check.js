#!/usr/bin/env node
// 助手の全身画(monster-hero/images/assistant/fullbody/*.png)の、ふちの透過が2値(ギザギザ)に戻っていないかを見る検査(助手部ナカヨシ)。
//   経緯: 2026-11-12 社長「昨日言った助手の全身画の透過の荒さ直ってないね」。前の作りはふちのアルファを 0/255 近くへ寄せ、
//   256 色に減らすときも半透明の段が荒れていた(カードマスターの8表情は完全に 0/255)。暗い背景に置くと、髪・羽・服の外側がギザギザに見える。
//   見方: となり合う画素でアルファが変わる所のうち、一気に 200 より大きく跳ぶ所の割合(段の硬さ)。なめらかなふちは 0.04 以下、
//   2値のふちは 1.0、前の作りは 0.06〜0.17 だった。あわせて、ふちの画素に半透明が残っているか(中間値の割合)も見る。
//   直し方: tools/assistant/life-fullbody-art.py で作り直す(手で絵を直さない・基準をゆるめて済ませない)
//   あわせて、ふちの白マット(元絵の白い背景の残り)が戻っていないかも見る(2026-11-12 社長「あつもひどいしちゃんと全部確認して直して」)。
//   見方: ふち(透明から2画素以内)の画素のうち、白っぽく、かつすぐ内側(4画素以内)の体が白くない所(色のある体の外に白が乗っている)の割合。
//   羽・ドレスなど本当に白い物のふちは、内側も白いので数えない。ただしソラシドの着物のつや・みゅあの髪のふちのような描き込みの白も
//   数に入るので、1つの上限では分けられない。白い縁取りが付いたまま切り抜かれていた5人(MATTE_HALO)は直したあとの値のすぐ上を上限に、
//   ほかの子は 2026-11-12 に全部見て確かめた値(MATTE_BASE)から 0.01 より増えたら NG
//   PNG は自前で読む(canvas などの追加の部品が無くても回るように)。対応: 8bit のパレット(tRNS つき)・RGBA・RGB
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const DIR = path.join(__dirname, '..', '..', 'monster-hero', 'images', 'assistant', 'fullbody');
const MAX_HARD = 0.05; // 跳ぶ所の割合の上限
const MIN_MID = 0.5; // ふちの画素のうち、半透明(8〜247)の割合の下限
// 縁取りのあった5人: 直したあとの値 + 0.005(直す前は あつ 0.009・きき 0.041・ききハロウィン 0.005・キュウコ 0.067・ももすけ 0.035)
const MATTE_HALO = { atsu: 0.004, kiki: 0.011, kiki_halloween: 0.004, kyuko: 0.038, momosuke: 0.022 };
// 2026-11-12 の値(作り直したあと。全部見て、残る白は描き込みと確かめた)。名前はファイル名から .png を除いたもの。表情の絵は「__」の前の名前でまとめる
// 'kiki__' 'kiki_halloween__' … ききの8表情(縁取りの無い元絵。2026-11-12 に全部見た。数えられるのは肌のつや・靴の白いふち)
const MATTE_BASE = { 'kiki__': 0.040, 'kiki_halloween__': 0.020, erubin: 0.001, erubin_sekiyuou: 0.040, momosuke_halloween: 0.015, mua: 0.110, 'mua_card-master': 0.050, mua_halloween: 0.010, sorashido_hosei: 0.138 }; // sorashido_hosei=いままでのソラシド(2026-11-15 から服『補正』。新しい絵 sorashido は標準の上限)
const MATTE_MARGIN = 0.01;

// WebP(重い絵を WebP にした服・2026-11-28 r1126-095・tools/assistant/art_webp.py)は sharp で画素を読み出す
//   (前は Python の PIL。CI に PIL が無いので、tools に入っている sharp へ替えた・2026-12-08 r1207-012。tools/assistant/sharp-raw.js)
function readWebp(file) {
  const out = require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'sharp-raw.js'), 'read', file], { maxBuffer: 512 * 1024 * 1024 });
  const nl = out.indexOf(10), [w, h] = out.toString('ascii', 0, nl).split(' ').map(Number), px = out.subarray(nl + 1);
  const alpha = new Uint8Array(w * h), rgb = new Uint8Array(w * h * 3);
  for (let i = 0; i < w * h; i++) { alpha[i] = px[i * 4 + 3]; rgb[i * 3] = px[i * 4]; rgb[i * 3 + 1] = px[i * 4 + 1]; rgb[i * 3 + 2] = px[i * 4 + 2]; }
  return { w, h, alpha, rgb };
}
function readAlpha(file) {
  if (/\.webp$/i.test(file)) return readWebp(file);
  const buf = fs.readFileSync(file);
  let p = 8, w = 0, h = 0, depth = 0, type = 0, inter = 0, trns = null, plte = null;
  const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), kind = buf.toString('ascii', p + 4, p + 8), data = buf.subarray(p + 8, p + 8 + len);
    if (kind === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); depth = data[8]; type = data[9]; inter = data[12]; }
    else if (kind === 'tRNS') trns = data;
    else if (kind === 'PLTE') plte = data;
    else if (kind === 'IDAT') idat.push(data);
    else if (kind === 'IEND') break;
    p += 12 + len;
  }
  const bpp = { 3: 1, 6: 4, 2: 3 }[type];
  if (depth !== 8 || inter !== 0 || !bpp) throw new Error(`読めない形の PNG です(bit ${depth}・種類 ${type}・インターレース ${inter})`);
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * bpp, out = Buffer.alloc(stride * h), alpha = new Uint8Array(w * h), rgb = new Uint8Array(w * h * 3);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1, dst = y * stride;
    for (let i = 0; i < stride; i++) {
      const x = raw[src + i], a = i >= bpp ? out[dst + i - bpp] : 0, b = y ? out[dst - stride + i] : 0, c = (i >= bpp && y) ? out[dst - stride + i - bpp] : 0;
      let v;
      if (f === 0) v = x; else if (f === 1) v = x + a; else if (f === 2) v = x + b; else if (f === 3) v = x + ((a + b) >> 1);
      else { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v = x + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); }
      out[dst + i] = v & 255;
    }
  }
  for (let i = 0; i < w * h; i++) {
    if (type === 3) alpha[i] = trns && out[i] < trns.length ? trns[out[i]] : 255;
    else if (type === 6) alpha[i] = out[i * 4 + 3];
    else alpha[i] = 255;
    for (let c = 0; c < 3; c++) rgb[i * 3 + c] = type === 3 ? (plte ? plte[out[i] * 3 + c] : 0) : out[i * bpp + c];
  }
  return { w, h, alpha, rgb };
}

function measure({ w, h, alpha }) {
  let steps = 0, hard = 0, edge = 0, mid = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, a = alpha[i];
    for (const j of [x < w - 1 ? i + 1 : -1, y < h - 1 ? i + w : -1]) {
      if (j < 0) continue;
      const d = Math.abs(a - alpha[j]);
      if (d > 24) { steps++; if (d > 200) hard++; }
    }
    // ふちの画素: 128 を境に、上下左右のどれかと向こう側にある
    const op = a >= 128;
    if ((x > 0 && (alpha[i - 1] >= 128) !== op) || (x < w - 1 && (alpha[i + 1] >= 128) !== op)
      || (y > 0 && (alpha[i - w] >= 128) !== op) || (y < h - 1 && (alpha[i + w] >= 128) !== op)) {
      edge++; if (a > 8 && a < 247) mid++;
    }
  }
  return { hard: steps ? hard / steps : 0, mid: edge ? mid / edge : 1 };
}

// ふちの白マットの割合(上の説明の見方)
function matte({ w, h, alpha, rgb }) {
  const N = w * h, near = new Uint8Array(N), core = new Uint8Array(N);
  // 透明(<32)から2画素以内(8方向) / 不透明(>=200)の中で、ふちから3画素より内側
  const grow = (src, r, val) => {
    let cur = src;
    for (let k = 0; k < r; k++) {
      const nx = cur.slice();
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (cur[y * w + x] !== val) continue;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const yy = y + dy, xx = x + dx;
          if (yy >= 0 && yy < h && xx >= 0 && xx < w) nx[yy * w + xx] = val;
        }
      }
      cur = nx;
    }
    return cur;
  };
  for (let i = 0; i < N; i++) { near[i] = alpha[i] < 32 ? 1 : 0; core[i] = alpha[i] >= 200 ? 1 : 0; }
  const nearT = grow(near, 2, 1), coreE = grow(core, 3, 0);
  const white = (i) => { const r = rgb[i * 3], g = rgb[i * 3 + 1], b = rgb[i * 3 + 2], mn = Math.min(r, g, b), mx = Math.max(r, g, b); return mn >= 215 && mx - mn <= 25; };
  // 内側の白・白くない所の数を、4画素四方の合計で(積分画像)
  const W1 = w + 1, sw = new Int32Array(W1 * (h + 1)), sn = new Int32Array(W1 * (h + 1));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, cw = coreE[i] && white(i) ? 1 : 0, cn = coreE[i] && !white(i) ? 1 : 0, j = (y + 1) * W1 + x + 1;
    sw[j] = cw + sw[j - 1] + sw[j - W1] - sw[j - W1 - 1];
    sn[j] = cn + sn[j - 1] + sn[j - W1] - sn[j - W1 - 1];
  }
  const sum = (S, x0, y0, x1, y1) => S[y1 * W1 + x1] - S[y0 * W1 + x1] - S[y1 * W1 + x0] + S[y0 * W1 + x0];
  let edge = 0, bad = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (!nearT[i] || alpha[i] < 128) continue;
    edge++;
    if (!white(i)) continue;
    const x0 = Math.max(0, x - 4), y0 = Math.max(0, y - 4), x1 = Math.min(w, x + 5), y1 = Math.min(h, y + 5);
    if (sum(sn, x0, y0, x1, y1) >= 4 * Math.max(1, sum(sw, x0, y0, x1, y1))) bad++;
  }
  return edge ? bad / edge : 0;
}

module.exports = { readAlpha }; // 立ち絵の端の検査(life-stand-edge-check.js)も使う
if (require.main === module) {
let failed = 0, n = 0, worst = { hard: 0, name: '' };
// 縁を削らない口(tools/assistant/art_edge.py)で作った絵は、ここでは見ない(2026-11-28 r1126-095 追記2)。
//   この検査の「縁に半透明が5割」「縁の白は取る」は、縁をぼかす・内側の色で塗り直す方へ道具を押し、外の黒い線を消していた。
//   これらの絵は原本と比べる tools/assistant/art-edge-check.js が見張る(原本より白い縁取り・線の消え・ギザギザ・ぼやけが悪ければ落ちる)
// 2026-11-29 r1126-095 追記3: 汚れを取った写しから作り直した土台6枚(atsu・kiki・kiki_halloween・momosuke・momosuke_halloween・erubin_sekiyuou)と
//   ももすけの8表情も足した(えるびん石油王の縁の白は、原本に描かれた布・頭巾の白。前の作りは縁を内側の色で塗って消していた)
// 2026-12-14 社長 OK(窓口経由・案A): 社長が完成品を直接入れた全身3組(kyuko ふだん 11-22・kiki_twintail 11-25・sorashido_hosei)も足した。
//   正本が「ゲームで使っているファイルそのもの」(各キャラの CATALOG.md・art_source.refuse が作り直しを断る)なので、この検査の
//   「段の硬さ」「縁の半透明5割」「縁の白」に合わせるには縁をぼかす・削るしかなく、縁を原本のままにする決まりに反する。入った時から同じ値(WebP 化の前の PNG でも同じ)
const EDGE_KEEP = /^([a-z]+_(santa|winter)(__[a-z]+)?|atsu|kiki|kiki_halloween|momosuke|momosuke_halloween|erubin_sekiyuou|momosuke__[a-z]+|kyuko(__[a-z]+)?|kiki_twintail(__[a-z]+)?|sorashido_hosei(__[a-z]+)?)\.(png|webp)$/;
// 完成品3組は中身を sha256 で固定して見張る(2026-12-14 社長 OK・窓口経由)。正本が今のファイルそのもので、原本と比べる検査(art-edge-check)には
//   比べる相手が無いため。1枚でも中身が変わる・消える・同じ組に固定していない絵が増えると NG。
//   絵を変えるときは社長の OK を取ってから、ここの値も新しい sha256 に書き直す(値だけ直して通すのは禁止)
const COMPLETE = /^(kyuko|kiki_twintail|sorashido_hosei)(__[a-z]+)?\.(png|webp)$/;
//   2026-12-26 台帳 r1223-886 社長「この形で公開する」: kiki_twintail の10枚の髪のちぎれを直して替えた(前後 docs/progress/assistant-art/kiki-twintail-hair-2026-12-26/)
//   2026-12-26 台帳 r1223-915 社長「この形で公開する」: kyuko の9枚の縁の白い残り・穴・欠けを直して替えた(前後 docs/progress/assistant-art/kyuko-all-expressions-2026-12-26/)
const COMPLETE_SHA256 = {
  'kiki_twintail.webp': 'a5f3b8fff1de94fabc249c7a1be16233a24ce13006e74358b51b36d346fe0fa9',
  'kiki_twintail__angry.webp': '1167d583f63e575ce6ffffc747d1a80122e0d95940c8baae2b4155cf8081c7c7',
  'kiki_twintail__crying.webp': '146600b61d17539a17df0c7cf42ec776027cfc5c2cb74a5fa62b98e8ed7bdbf5',
  'kiki_twintail__excited.webp': '67c7a03ddd7e7b23b9e241cd8e2cd530cdd152a997d12bb55cbabba1d9fd4dad',
  'kiki_twintail__happy.webp': '9351e86051abe588caaa99df378113a2f0ec9575f121782e6a2b0fc257b390c1',
  'kiki_twintail__normal.webp': 'a5f3b8fff1de94fabc249c7a1be16233a24ce13006e74358b51b36d346fe0fa9',
  'kiki_twintail__sleep.webp': '0144d9f96340f58958a15253115374de12448e65f82c046d88ce09f799a65de6',
  'kiki_twintail__surprise.webp': 'cfa31210fa68d74297db4f054a96760b5c49a33d0f13460db9a5531be89eced0',
  'kiki_twintail__troubled.webp': '79b356cf8c8830b9cd1bb77e3f54543c4e4b4e463532fe964ecd4fda50351cb1',
  'kiki_twintail__wink.webp': '8f98ad1bf06c1a3d4e6b5649b47dc39c8ca64f5d9943aa4dc0d22910ce4937d3',
  'kyuko.webp': '8be5a83d6729b1f735c673cd118cfdc2b260101a796c409e4303459d483fe8e9',
  'kyuko__angry.webp': '83375d4f59390cc8c880feedc37262f77bff30045747798d116d9d46c5904692',
  'kyuko__crying.webp': '973fec7c4ed673402ca06bcc729c96324ecdee3a2c2da3c79e6971dfc3193d64',
  'kyuko__excited.webp': 'b25936c6a0118803126df33d17aecb4f27fb9e6d37435604a6b32ced055e1838',
  'kyuko__happy.webp': '8fe6613ce40570b5b505e6819aa42b47f8ee101acfc1f7c03a831e740ecb5ca2',
  'kyuko__normal.webp': '8be5a83d6729b1f735c673cd118cfdc2b260101a796c409e4303459d483fe8e9',
  'kyuko__surprise.webp': '418c81ffdb660bc70d7f0be3e1f3d12a72239945b44c2345864d3ac22f3dcbb3',
  'kyuko__troubled.webp': '10a1d979a8b50ccacff4f9336f7b9135ac2ec9dc3203545ef9f5949b7bb6fe0b',
  'kyuko__wink.webp': '9329973a0ac79a3d6caa0f243e164f9cde3fb792f71009aeabb3afc1b144903d',
  'sorashido_hosei.webp': 'eacfa6247e2cec5f05a28428f97d646c31ce480d895c9ffe40ec6b28696439f3',
  'sorashido_hosei__angry.webp': 'd856d1aa7f361564be2e9cec6b0c8e393b4f2abdbb0b2d88b870904bfcdb4a90',
  'sorashido_hosei__crying.webp': '06c4d0d30563cafda9c03dbf6b1e5558c2bd5b787770eef07e13e3236b3ea756',
  'sorashido_hosei__excited.webp': '5e5626648e9cde179c4b5bc060aeaf7f11a660efbc6b71d148dc9a7200c22e9e',
  'sorashido_hosei__happy.webp': 'e832f9a4be2b3c71bf59f09d26dab0a5ad28e8fc5a9ca017d7f86a67a3481cf2',
  'sorashido_hosei__normal.webp': 'e319059c7627798b3755084198c2b146f0509d5ece1df972d8fb278f9683617c',
  'sorashido_hosei__surprise.webp': 'a6ec0e0b963f82a8dcd460f24a19fa79d8605dbdfc401595a16e2eda5705fd1b',
  'sorashido_hosei__troubled.webp': '08bb78d106358840864effd87cc049d6671ab56667fe4c48c6805d8d2e858316',
  'sorashido_hosei__wink.webp': '5e599ecba44d6a809189eaead689ff17bdda815dc7f484a381c650b012c4575e',
};
{
  const crypto = require('crypto');
  const have = fs.readdirSync(DIR).filter((x) => COMPLETE.test(x));
  for (const f of have) {
    const want = COMPLETE_SHA256[f];
    if (!want) { failed++; console.log(`NG ${f}: 完成品の組に、固定していない絵が増えた。社長の OK を取ってから COMPLETE_SHA256 に足す`); continue; }
    const got = crypto.createHash('sha256').update(fs.readFileSync(path.join(DIR, f))).digest('hex');
    if (got !== want) { failed++; console.log(`NG ${f}: 完成品の絵の中身が変わった(sha256 ${got.slice(0, 12)}…・固定 ${want.slice(0, 12)}…)。社長の OK を取ってから COMPLETE_SHA256 を書き直す`); }
  }
  for (const f of Object.keys(COMPLETE_SHA256)) if (!have.includes(f)) { failed++; console.log(`NG ${f}: 固定した完成品の絵が無い`); }
}
let skipped = 0;
for (const f of fs.readdirSync(DIR).filter((x) => /\.(png|webp)$/i.test(x)).sort()) {
  if (EDGE_KEEP.test(f)) { skipped++; continue; }
  n++;
  const img = readAlpha(path.join(DIR, f));
  const m = measure(img);
  const key = f.replace(/\.(png|webp)$/i, ''), base = key.split('__')[0];
  const mt = matte(img);
  const exprKey = key.includes('__') ? `${base}__` : null; // 表情の絵だけの上限があればそれ
  const lim = exprKey && MATTE_BASE[exprKey] != null ? MATTE_BASE[exprKey] + MATTE_MARGIN
    : MATTE_HALO[base] != null ? MATTE_HALO[base] : MATTE_BASE[base] != null ? MATTE_BASE[base] + MATTE_MARGIN : 0.02 + MATTE_MARGIN;
  if (mt > lim) {
    failed++;
    console.log(`NG ${f}: ふちの白マット ${mt.toFixed(3)}(上限 ${lim.toFixed(3)}) — 元絵の白い背景が残っている。tools/assistant/life-fullbody-art.py の HALO・AUTO_POCKETS を見直して作り直す`);
  }
  if (m.hard > worst.hard) worst = { hard: m.hard, name: f };
  if (m.hard > MAX_HARD || m.mid < MIN_MID) {
    failed++;
    console.log(`NG ${f}: ふちの段の硬さ ${m.hard.toFixed(3)}(上限 ${MAX_HARD})・ふちの半透明 ${m.mid.toFixed(2)}(下限 ${MIN_MID}) — tools/assistant/life-fullbody-art.py で作り直す`);
  }
}
if (skipped) { const c = Object.keys(COMPLETE_SHA256).length; console.log(`縁を削らない口で作った ${skipped - c} 枚は art-edge-check.js が見る・完成品 ${c} 枚は中身を sha256 で固定して見る`); }
console.log(failed ? `全身画のふち: ${failed}件 NG(上の行)` : `全身画のふちの透過・白マット: OK(${n}枚・いちばん硬いのは ${worst.name} の ${worst.hard.toFixed(3)})`);
process.exitCode = failed ? 1 : 0;
}
