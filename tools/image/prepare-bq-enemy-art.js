#!/usr/bin/env node
// ビートクエストの新しい敵の全身の絵(チャッピー作・透過済み 1254 四方)を、マスモンの全身の絵
// (monster-hero/images/monsters/)と同じ形へそろえる道具。原本(tools/art-sources/beat-quest/received/enemies/)は触らない。
//
//   node tools/image/prepare-bq-enemy-art.js            9体を全部作り直す
//   node tools/image/prepare-bq-enemy-art.js drum harp  名前の一部で絞る
//
// 【すること】(縮めない・色数を減らさない r1115-143。形だけそろえる)
//   1. 消し残りのもや … 本体(アルファ 64 以上)から 3px より離れた、薄い(64 未満の)画素を消す
//   2. 切れ端        … 本体から離れた小さな島(いちばん大きい塊の 0.05% 未満)を消す。音符・金貨のような大きな島は残す
//   3. 色残り        … 縁の薄い画素(アルファ 6〜127)の色を、2px 以内の本体の色の平均に置き換える(背景の色のにじみを消す)
//   4. 余白          … 本体の外枠で切り抜き、正方形のまん中・下寄りに置く(左右・上 6%・下 5%)。マスモンの全身の絵と同じ置き方
// 本体のアルファ(250〜254)はそのまま。出力は 32bit の PNG。
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const sharp = require(path.join(ROOT, 'tools/node_modules/sharp'));

const SRC = path.join(ROOT, 'tools/art-sources/beat-quest/received/enemies');
const OUT = path.join(ROOT, 'monster-hero/images/monsters');
// 原本の名前 → 配信の名前(bq- を頭に付けて、マスモンの絵と混ざらないようにする)
const LIST = [
  ['tsukumo_drum', 'bq-tsukumo-drum'],
  ['tsukumo_harp', 'bq-tsukumo-harp'],
  ['tsukumo_trumpet', 'bq-tsukumo-trumpet'],
  ['monster_organ', 'bq-organ'],
  ['monster_mimic', 'bq-mimic'],
  ['monster_noise', 'bq-noise'],
  ['blackband_member', 'bq-blackband-member'],
  ['blackband_conductor', 'bq-blackband-conductor'],
  ['score_avatar', 'bq-score-avatar'],
  // 第3章「宝箱の島」の山場の敵(2026-12-19 ぽっけ作)。種族は仮のまま、絵だけを替える(BEAT_QUEST_STORY_FOES の look)
  ['bq3_sand_crab', 'bq3-sand-crab'],
  ['bq3_nest_bird', 'bq3-nest-bird'],
  ['bq3_hermit_crab', 'bq3-hermit-crab'],
  // 荷札の大蛇は 2027-01-01 に描き直した絵へ入れ替えた(tools/art-sources/art-add-0101/1-serpent/・形はそろえ済み)。ここでは作らない
  // 第51話「砂棚の小ガニ」(2026-12-20 ぽっけ作・第51話だけ。第56話のカニは bq3-sand-crab のまま)。原本は 1000 四方の透過 webp を PNG にした物
  ['bq6_sand_shelf_crab', 'bq6-sand-shelf-crab'],
];
const SOLID = 64, NEAR = 3, CORE = 200, CLEAR_AT = 5, CHIP = 0.0005;
const MARGIN = 0.06, MARGIN_BOTTOM = 0.05;

const clean = (data, W, H) => {
  const N = W * H, a = (i) => data[i * 4 + 3];
  // 1. 本体から NEAR px 以内か(本体の距離をざっくり広げる)
  let near = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (a(i) >= SOLID) near[i] = 1;
  for (let k = 0; k < NEAR; k++) {
    const nx = near.slice();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (near[i]) continue;
      if ((x > 0 && near[i - 1]) || (x < W - 1 && near[i + 1]) || (y > 0 && near[i - W]) || (y < H - 1 && near[i + W])) nx[i] = 1;
    }
    near = nx;
  }
  let haze = 0;
  for (let i = 0; i < N; i++) {
    const v = a(i);
    if (v > 0 && ((v < SOLID && !near[i]) || v <= CLEAR_AT)) { data[i * 4 + 3] = 0; haze++; }
  }
  // 2. 島
  const lab = new Int32Array(N); const sizes = [0];
  for (let i = 0; i < N; i++) {
    if (lab[i] || a(i) === 0) continue;
    const id = sizes.length; let s = 0; const st = [i]; lab[i] = id;
    while (st.length) {
      const p = st.pop(); s++; const x = p % W;
      if (x > 0 && !lab[p - 1] && a(p - 1)) { lab[p - 1] = id; st.push(p - 1); }
      if (x < W - 1 && !lab[p + 1] && a(p + 1)) { lab[p + 1] = id; st.push(p + 1); }
      if (p >= W && !lab[p - W] && a(p - W)) { lab[p - W] = id; st.push(p - W); }
      if (p < N - W && !lab[p + W] && a(p + W)) { lab[p + W] = id; st.push(p + W); }
    }
    sizes.push(s);
  }
  const big = Math.max(...sizes); let chips = 0;
  for (let i = 0; i < N; i++) if (lab[i] && sizes[lab[i]] < big * CHIP) { data[i * 4 + 3] = 0; chips++; }
  // 3. 色残り
  let tinted = 0; const src = Buffer.from(data);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, v = src[i * 4 + 3];
    if (v === 0 || v >= 128) continue;
    let r = 0, g = 0, b = 0, n = 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
      const j = (yy * W + xx) * 4; if (src[j + 3] < CORE) continue;
      r += src[j]; g += src[j + 1]; b += src[j + 2]; n++;
    }
    if (!n) continue;
    data[i * 4] = Math.round(r / n); data[i * 4 + 1] = Math.round(g / n); data[i * 4 + 2] = Math.round(b / n); tinted++;
  }
  return { haze, chips, tinted };
};

const run = async ([src, dst]) => {
  const { data, info } = await sharp(path.join(SRC, `${src}.png`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  const st = clean(data, W, H);
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (data[(y * W + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  const side = Math.ceil(Math.max(bw / (1 - 2 * MARGIN), bh / (1 - MARGIN - MARGIN_BOTTOM)));
  const left = Math.round((side - bw) / 2), top = side - Math.round(side * MARGIN_BOTTOM) - bh;
  const body = await sharp(data, { raw: { width: W, height: H, channels: 4 } }).extract({ left: x0, top: y0, width: bw, height: bh }).png().toBuffer();
  const file = path.join(OUT, `${dst}.png`);
  await sharp({ create: { width: side, height: side, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: body, left, top }]).png({ compressionLevel: 9, adaptiveFiltering: true }).toFile(file);
  const kb = Math.round(require('fs').statSync(file).size / 1024);
  console.log(`${dst}.png ${side}×${side} ${kb}KB  もや ${st.haze} / 切れ端 ${st.chips} / 縁の色 ${st.tinted} 画素`);
};

if (require.main === module) (async () => {
  const want = process.argv.slice(2);
  for (const e of LIST) if (!want.length || want.some((w) => e[0].includes(w) || e[1].includes(w))) await run(e);
})().catch((e) => { console.error(e); process.exit(1); });

module.exports = { LIST };
