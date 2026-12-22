// ==================== 敵モンスターの立ち絵 ====================
// 絵の実体は monster-hero/images/enemies/<名前>.png。ここにはそのパスだけを書く
// (monster-hero/index.html から見た相対パス)。
// 以前は base64 で直接埋め込んでいたが、2026年8月にPNGファイルへ移した
// (tools/extract-images.js)。パスの綴り間違い・置き忘れは
// tools/image-asset-check.js が拾う。

const DINO_IMG = "images/enemies/dino.webp?v=e1a7f0b20849";

const GEL_IMG = "images/enemies/gel.webp?v=299848fc88c8";

const BLACKDINO_IMG = "images/enemies/blackdino.webp?v=e731ff93601e";

const JAAKUSOU_IMG = "images/enemies/jaakusou.webp?v=8c9655876871";

const BLUEMOUNTAIN_IMG = "images/enemies/bluemountain.webp?v=b4b2d5163e52";

const GALI_IMG = "images/enemies/gali.webp?v=7aa594053f58";

const NAGA_IMG = "images/enemies/naga.webp?v=9f3819cbf635";

const LILIM_IMG = "images/enemies/lilim.webp?v=beb1a74a4664";

const DURAHAN_IMG = "images/enemies/durahan.webp?v=ea1d5997139c";

const MOO_IMG_DATA = "images/enemies/moo.webp?v=f31c708e72c3";

// ムーは立ち絵とフル表示で同じ絵を使うため、パスを2度書かず参照にしている。
// 同じ絵を使い回す場合は必ずこの書き方にすること(同じPNGを2枚置かないため)
const MOO_FULL = MOO_IMG_DATA;

// ==================== タクティクスバトル専用の敵 ====================
// クラシック・クイックの敵(上の10体)とは**別の並び**。絵の原本は
// tools/art-sources/enemies-tactics/ にあり、切り抜きは tools/image/cutout-enemy-art.js が行う。
const KAWAZUMO_IMG = "images/enemies/kawazumo.webp?v=5244f8a26c3d";
const METALNER_IMG = "images/enemies/metalner.webp?v=f7fd88c0b023";
const INARI_IMG = "images/enemies/inari.webp?v=2b39a07c48a7";
const KOINOBORI_IMG = "images/enemies/koinobori.webp?v=5bfde77736ae";
const DELPIERO_IMG = "images/enemies/delpiero.webp?v=852f62784b19";
const DOKUDOKU_IMG = "images/enemies/dokudoku.webp?v=f54ebf6b2206";
const LAMIA_IMG = "images/enemies/lamia.webp?v=42d8ab8e2697";
const NYARLATHOTEP_IMG = "images/enemies/nyarlathotep.webp?v=efd816dd08c6";
const SPLATTER_IMG = "images/enemies/splatter.webp?v=a81f1d0f6387";
const AWAKENED_MOO_IMG = "images/enemies/awakened-moo.webp?v=f2a71a0fcbaa";
// イベント・レイドボス「ジャック」(docs/spec/RAID_BOSS_JACK.md)。バトルの立ち絵2枚と、イベント中の顔アイコン
const JACK_IMG = "images/enemies/jack.webp?v=f67b46d9339c";
const JACK_POSE_IMG = "images/enemies/jack-pose.webp?v=9faa44cdef0a";
const JACK_ICON_IMG = "images/raid/jack-icon.webp?v=5509551520d6";
// 素のぱんぷきん(爵位を脱いだ小さな姿)の顔アイコン。ジャックの顔アイコンの目をやさしい丸い目に描き替えたもの(ストーリーの話し手 pumpkin)
const PUMPKIN_ICON_IMG = "images/raid/pumpkin-icon.webp?v=cf85be1b3e1d";
// クリスマスのレイドのボス「覚醒サンタ」(黒・にらみ目の版。社長決定 #7610)。元の絵は tools/art-sources/raid-xmas-2026/received/santa_black_kakusei_glare.png(縁の赤いにじみだけ落とした・目元は触らない)
const RAID_XMAS_BOSS_IMG = "images/enemies/santa-black.webp?v=c9e5966ddb2a";
// クリスマスのレイドで最後の段階を倒したあとに出る、正気に戻った普通の「サンタ」(赤・うさぎ耳。社長決定 r1126-024)。元の絵は tools/art-sources/raid-xmas-2026/received/santa_red.png(透明な余白を落としただけ)
const RAID_XMAS_SANTA_IMG = "images/enemies/santa-red.webp?v=3b579c6f0ab4";
// レイドのお話の話し手(xmas_santa・xmas_kurosanta)の顔アイコン。上の2枚の全身の絵から顔を切り出しただけ(r1126-090 追記2・tools/battle/raid-xmas-santa-face-icons.py)
const RAID_XMAS_SANTA_FACE_ICON = "images/monster-icons/face/santa-red.png?v=53584cd9af4b";
const RAID_XMAS_BOSS_FACE_ICON = "images/monster-icons/face/santa-black.png?v=3ad422e65fff";
// ビートクエストの新しい敵(2026-12-12・チャッピー作・設計 docs/progress/beat-quest-design-2026-12-11/PLAN.md §E-3)。
// 全身の絵はマスモンと同じ置き方(images/monsters/・正方形・縮めない)。原本は tools/art-sources/beat-quest/received/enemies/、
// 作り直しは tools/image/prepare-bq-enemy-art.js(縁の掃除と余白)→ tools/image/make-bq-enemy-dye-mask.js(色替えの3部位の型)
const BQ_TSUKUMO_DRUM_IMG = "images/monsters/bq-tsukumo-drum.png?v=de26c90de920";
const BQ_TSUKUMO_DRUM_DYE_MASK = "images/monsters/bq-tsukumo-drum-dye-mask.PNG?v=90c80295ba32";
const BQ_TSUKUMO_HARP_IMG = "images/monsters/bq-tsukumo-harp.png?v=b74436dcf5c6";
const BQ_TSUKUMO_HARP_DYE_MASK = "images/monsters/bq-tsukumo-harp-dye-mask.PNG?v=01e7033992b9";
const BQ_TSUKUMO_TRUMPET_IMG = "images/monsters/bq-tsukumo-trumpet.png?v=9a74247abea1";
const BQ_TSUKUMO_TRUMPET_DYE_MASK = "images/monsters/bq-tsukumo-trumpet-dye-mask.PNG?v=8a6e6928d871";
const BQ_ORGAN_IMG = "images/monsters/bq-organ.png?v=4d76473aaa6b";
const BQ_ORGAN_DYE_MASK = "images/monsters/bq-organ-dye-mask.PNG?v=6045d1db1717";
const BQ_MIMIC_IMG = "images/monsters/bq-mimic.png?v=ef85592c814a";
const BQ_MIMIC_DYE_MASK = "images/monsters/bq-mimic-dye-mask.PNG?v=6aa61d3f8d07";
const BQ_NOISE_IMG = "images/monsters/bq-noise.png?v=08d9f45d6ada";
const BQ_NOISE_DYE_MASK = "images/monsters/bq-noise-dye-mask.PNG?v=d95451d9a1cb";
const BQ_BLACKBAND_MEMBER_IMG = "images/monsters/bq-blackband-member.png?v=3ee6496ef9cd";
const BQ_BLACKBAND_MEMBER_DYE_MASK = "images/monsters/bq-blackband-member-dye-mask.PNG?v=b1bdbde33aa8";
const BQ_BLACKBAND_CONDUCTOR_IMG = "images/monsters/bq-blackband-conductor.png?v=f61c53d2245f";
const BQ_BLACKBAND_CONDUCTOR_DYE_MASK = "images/monsters/bq-blackband-conductor-dye-mask.PNG?v=e87f38ff7d35";
const BQ_SCORE_AVATAR_IMG = "images/monsters/bq-score-avatar.png?v=19aa34a38685";
// 第3章「宝箱の島」の山場の敵の絵(2026-12-19 ぽっけ作・tools/image/prepare-bq-enemy-art.js)。種族は仮のまま、絵だけ(BEAT_QUEST_STORY_FOES の look)
const BQ3_SAND_CRAB_IMG = "images/monsters/bq3-sand-crab.png?v=53f65dc0b4a4";
const BQ3_NEST_BIRD_IMG = "images/monsters/bq3-nest-bird.png?v=44c8dfa7b3b0";
const BQ3_HERMIT_CRAB_IMG = "images/monsters/bq3-hermit-crab.png?v=ff170a024636";
const BQ3_TAG_SERPENT_IMG = "images/monsters/bq3-tag-serpent.png?v=906a2ffe4102";
// 第51話「砂棚の小ガニ」の絵(2026-12-20 ぽっけ作)。種族は仮のまま、絵だけ(BEAT_QUEST_STORY_FOES の look)
const BQ6_SAND_SHELF_CRAB_IMG = "images/monsters/bq6-sand-shelf-crab.png?v=b85490d4a0d0";
const BQ_SCORE_AVATAR_DYE_MASK = "images/monsters/bq-score-avatar-dye-mask.PNG?v=dd3ece325963";
// 色替え・闇落ちの変わり種用の部位の型(赤=① / 緑=② / 青=③・絵と同じ大きさ)。種族 id → 型。
// 変わり種を作るときに染色(15-dye-and-art.jsx の EXACT_DYE_MASKS と部位の定義・dye-precision-check.js の承認済みの一覧)へ移す。いまは置き場所だけ
const BEAT_QUEST_FOE_DYE_MASKS = Object.freeze({
  BqDrum: BQ_TSUKUMO_DRUM_DYE_MASK, BqHarp: BQ_TSUKUMO_HARP_DYE_MASK, BqTrumpet: BQ_TSUKUMO_TRUMPET_DYE_MASK, BqOrgan: BQ_ORGAN_DYE_MASK, BqMimic: BQ_MIMIC_DYE_MASK,
  BqNoise: BQ_NOISE_DYE_MASK, BqBandMember: BQ_BLACKBAND_MEMBER_DYE_MASK, BqConductor: BQ_BLACKBAND_CONDUCTOR_DYE_MASK, BqScore: BQ_SCORE_AVATAR_DYE_MASK,
});
