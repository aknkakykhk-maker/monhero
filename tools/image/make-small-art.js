#!/usr/bin/env node
// 小さく出している大きな絵の「出す大きさに合わせた版」を作る(2026-12-10 r1210-027 社長の選択「絵＋事件簿の先読み」)。
//
//   node tools/image/make-small-art.js          … 足りない・古い版を作る
//   node tools/image/make-small-art.js --check  … 作らずに、すべてそろっているか・元の絵に合っているかだけ見る
//
// 【なぜ要るか】
// 画面に 90px ほどで出す絵を 985×1347 のまま読むと、ほどいた絵は1枚 5MB になる(出す大きさなら 0.4MB)。
// どの絵がそうかは node tools/run/repeat-memory-measure.js --flow nav --n 1 --img-dom --mark-each で調べた。
//
// 【決めごと】(make-song-art-thumbs.js と同じ考え方)
// ・元の絵は消さない・変えない。小さい版は images/small-art/<元の場所> に別に置く
// ・小さい版を使ってよいのは、下の表の「使う所」だけ(そこ以外は元の絵のまま)。どこで使うかは 10-core.jsx の MH_SMALL_ART
// ・大きさは、いちばん大きく出す場面(幅 448px の画面・画素3倍)で足りる大きさにする
// ・作り直すのは、元の絵の中身が変わったときだけ(tools/image/small-art.json に元の指紋を控える)
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const REPO = path.resolve(__dirname, '..', '..');
const GAME = path.join(REPO, 'monster-hero');
const STATE = path.join(__dirname, 'small-art.json');
const CHECK = process.argv.includes('--check');

// src … 元の絵(monster-hero/ から) / max … 長い辺の上限(px) / where … 使う所
const LIST = [
  // モンサクの編成の列・吹き出しの助手の顔(28〜34px で出す)
  ...fs.readdirSync(path.join(__dirname, '..', '..', 'monster-hero', 'images', 'assistant', 'face')).filter((f) => /\.(?:png|webp)$/i.test(f)).sort()
    .map((f) => ({ src: `images/assistant/face/${f}`, max: 120, lossless: true, where: 'モンサクの編成の列・吹き出しの助手の顔(28〜34px)' })),
  // モンサクの入口の部屋に立つみゅあ(高さ 170px ほどで出す)
  { src: 'images/assistant/fullbody-view/mua__happy.webp', max: 640, where: 'モンサクの入口の部屋に立つみゅあ(高さ 170px ほど)' },
  { src: 'images/enemies/santa-black.png', max: 480, where: 'HOME のレイドボスの札(約 90×120 で出す)' },
  // 店に並ぶアイコンのうち、原本が 1200px を超える2枚(2026-12-22 全画面の一新。店の棚で 62px で出す)
  ...['kiki', 'poltz'].map((n) => ({ src: `images/breeder-icons/${n}.PNG`, max: 384, where: 'マーケットのアイコンの札(新しい見た目)' })),
  { src: 'images/enemies/santa-red.png', max: 480, where: 'HOME のレイドボスの札(倒したあと)' },
  // 56px の枠 × 画素3倍 = 168px
  ...['kawazumo', 'metalner', 'inari', 'koinobori', 'delpiero', 'dokudoku', 'lamia', 'nyarlathotep', 'splatter']
    .map((n) => ({ src: `images/enemies/${n}.png`, max: 168, where: '全WAVE詳細の敵の一覧(56px で出す)と、戦闘中の小さい顔(14〜16px)' })),
  ...['monhero_plaza', 'monhero_plaza_evening', 'monhero_night', 'forest_morning', 'forest_deep', 'forest_evening', 'forest_night']
    .map((n) => ({ src: `images/story-bg/${n}.jpg`, max: 240, where: '助手ライフの家の部屋の窓(約 17×28 で出す)' })),
  ...['market-scene', 'temple-scene', 'management-scene', 'temple-altar']
    .map((n) => ({ src: `images/home/${n}.webp`, max: 1200, where: 'マーケット・神殿・M/B管理の上の場面の絵(幅 354〜448px で出す)' })),
  // ビートクエストの物語の地図(2026-12-13 r1213-005)。地図の地は幅 288〜520px ほどで暗く敷くだけなので 720px。修行の場の札の絵は 40〜88px なので 240px
  { src: 'images/story-bg/bq_field_gate.webp', max: 720, where: 'ビートクエストの物語の地図の地・地図の札・修行の場「城門の外の草原」' },
  ...['bq_windmill_hill.webp', 'bq_wheat_maze.webp', 'bq_whisper_cave.webp']
    .map((n) => ({ src: `images/story-bg/${n}`, max: 240, where: 'ビートクエストの地図の修行の場(40〜56px で出す)' })),
  // 第2章「港町ミナトーン」の地図と修行の場(2026-12-13・チャッピー作)。大きさは第1章と同じ
  { src: 'images/story-bg/bq2_map_harbor.jpg', max: 720, where: 'ビートクエスト第2章の物語の地図の地・クエストの画面の物語の札' },
  ...['bq2_spot_breakwater', 'bq2_spot_pier_back', 'bq2_spot_night_reef', 'bq2_spot_undersea_cave']
    .map((n) => ({ src: `images/story-bg/${n}.jpg`, max: 240, where: 'ビートクエスト第2章の地図の修行の場(40〜56px で出す)' })),
  // 第3章「宝箱の島」の地図(2026-12-19・ぽっけ作)。大きさは第2章と同じ
  { src: 'images/story-bg/bq3_map_island.jpg', max: 720, where: 'ビートクエスト第3章の物語の地図の地・クエストの画面の物語の札' },
  ...['bq3_spot_beach', 'bq3_spot_grove', 'bq3_spot_hill', 'bq3_spot_quay']
    .map((n) => ({ src: `images/story-bg/${n}.jpg`, max: 240, where: 'ビートクエスト第3章の地図の修行の場(40〜56px で出す)' })),
  // 事件簿の立ち絵とドラの顔(2026-12-12 r1210-002 追記5)。使うのは Android の軽い表示のときだけ(79-screen-xmas-novel.jsx の xmasNovelLiteSrc)。
  //   原寸 1622×2000 は1枚ほどくと 13MB。読む画面では高さ 420〜600px ほどで出すので、長い辺 1100px(画素の密度 2 で足りる)にする
  ...fs.readdirSync(path.join(GAME, 'images/assistant/stand-santa')).filter((f) => /\.webp$/.test(f)).sort()
    .map((f) => ({ src: `images/assistant/stand-santa/${f}`, max: 1100, where: '事件簿の立ち絵(Android の軽い表示だけ)' })),
  ...fs.readdirSync(path.join(GAME, 'images/assistant/santa')).filter((f) => /^dra_.*\.webp$/.test(f)).sort()
    .map((f) => ({ src: `images/assistant/santa/${f}`, max: 800, where: '事件簿のドラの顔(Android の軽い表示だけ)' })),
];
const outOf = (src) => path.join('images', 'small-art', src.replace(/^images\//, ''));
const hash = (file) => crypto.createHash('sha1').update(fs.readFileSync(file)).digest('hex').slice(0, 16);

(async () => {
  let sharp = null;
  if (!CHECK) { try { sharp = require(path.join(REPO, 'tools', 'node_modules', 'sharp')); } catch (e) { sharp = require('sharp'); } }
  const state = fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, 'utf8')) : {};
  let made = 0, ng = 0;
  for (const it of LIST) {
    const src = path.join(GAME, it.src), out = path.join(GAME, outOf(it.src));
    if (!fs.existsSync(src)) { console.log(`NG: 元の絵が無い ${it.src}`); ng += 1; continue; }
    const h = hash(src);
    const fresh = fs.existsSync(out) && state[it.src] && state[it.src].src === h;
    if (fresh) continue;
    if (CHECK) { console.log(`NG: 小さい版が無い・古い ${outOf(it.src)}(node tools/image/make-small-art.js で作る)`); ng += 1; continue; }
    fs.mkdirSync(path.dirname(out), { recursive: true });
    const ext = path.extname(it.src).toLowerCase();
    let img = sharp(src).resize({ width: it.max, height: it.max, fit: 'inside', withoutEnlargement: true });
    img = ext === '.png' ? img.png({ compressionLevel: 9 }) : ext === '.webp' ? img.webp(it.lossless ? { lossless: true, exact: true, effort: 6, quality: 90 } : { quality: 88 }) : img.jpeg({ quality: 86, mozjpeg: true });
    await img.toFile(out);
    const meta = await sharp(out).metadata();
    state[it.src] = { src: h, out: outOf(it.src), w: meta.width, h: meta.height, where: it.where };
    made += 1;
    console.log(`作った: ${outOf(it.src)} ${meta.width}×${meta.height}`);
  }
  if (!CHECK) fs.writeFileSync(STATE, JSON.stringify(state, null, 1) + '\n');
  console.log(ng ? `NG ${ng} 件` : `OK: 小さい版 ${LIST.length} 枚がそろっている${made ? `(今回 ${made} 枚作った)` : ''}`);
  process.exit(ng ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
