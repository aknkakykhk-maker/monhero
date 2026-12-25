// ==================== 敵モンスターの立ち絵 ====================
// 絵の実体は monster-hero/images/enemies/<名前>.png。ここにはそのパスだけを書く
// (monster-hero/index.html から見た相対パス)。
// 以前は base64 で直接埋め込んでいたが、2026年8月にPNGファイルへ移した
// (tools/extract-images.js)。パスの綴り間違い・置き忘れは
// tools/image-asset-check.js が拾う。

const DINO_IMG = "images/enemies/dino.png?v=75352243f211";

const GEL_IMG = "images/enemies/gel.png?v=d222e94eff5b";

const BLACKDINO_IMG = "images/enemies/blackdino.png?v=59ee42098b91";

const JAAKUSOU_IMG = "images/enemies/jaakusou.png?v=8f219a50db79";

const BLUEMOUNTAIN_IMG = "images/enemies/bluemountain.png?v=f8409f1401ca";

const GALI_IMG = "images/enemies/gali.png?v=4dae1c1c20e3";

const NAGA_IMG = "images/enemies/naga.png?v=318937e614cf";

const LILIM_IMG = "images/enemies/lilim.png?v=f44ed650b4b0";

const DURAHAN_IMG = "images/enemies/durahan.png?v=0e3efd4f697c";

const MOO_IMG_DATA = "images/enemies/moo.png?v=7a627d848865";

// ムーは立ち絵とフル表示で同じ絵を使うため、パスを2度書かず参照にしている。
// 同じ絵を使い回す場合は必ずこの書き方にすること(同じPNGを2枚置かないため)
const MOO_FULL = MOO_IMG_DATA;

// ==================== タクティクスバトル専用の敵 ====================
// クラシック・クイックの敵(上の10体)とは**別の並び**。絵の原本は
// tools/art-sources/enemies-tactics/ にあり、切り抜きは tools/image/cutout-enemy-art.js が行う。
const KAWAZUMO_IMG = "images/enemies/kawazumo.png?v=4f893714d854";
const METALNER_IMG = "images/enemies/metalner.png?v=96e00baf6eec";
const INARI_IMG = "images/enemies/inari.png?v=4a59c1d01010";
const KOINOBORI_IMG = "images/enemies/koinobori.png?v=3a244607e110";
const DELPIERO_IMG = "images/enemies/delpiero.png?v=b78580fe171f";
const DOKUDOKU_IMG = "images/enemies/dokudoku.png?v=4d6cc164e2c0";
const LAMIA_IMG = "images/enemies/lamia.png?v=b4d2dd181c40";
const NYARLATHOTEP_IMG = "images/enemies/nyarlathotep.png?v=d784704325b6";
const SPLATTER_IMG = "images/enemies/splatter.png?v=3989d6369ba2";
const AWAKENED_MOO_IMG = "images/enemies/awakened-moo.png?v=59ab671d8033";
// イベント・レイドボス「ジャック」(docs/spec/RAID_BOSS_JACK.md)。バトルの立ち絵2枚と、イベント中の顔アイコン
const JACK_IMG = "images/enemies/jack.png?v=9814dccba5a2";
const JACK_POSE_IMG = "images/enemies/jack-pose.png?v=b566f028caa6";
const JACK_ICON_IMG = "images/raid/jack-icon.png?v=03c637e855ac";
// 素のぱんぷきん(爵位を脱いだ小さな姿)の顔アイコン。ジャックの顔アイコンの目をやさしい丸い目に描き替えたもの(ストーリーの話し手 pumpkin)
const PUMPKIN_ICON_IMG = "images/raid/pumpkin-icon.png?v=f836641ae5ca";
// クリスマスのレイドのボス「覚醒サンタ」(黒・にらみ目の版。社長決定 #7610)。元の絵は tools/art-sources/raid-xmas-2026/received/santa_black_kakusei_glare.png(縁の赤いにじみだけ落とした・目元は触らない)
const RAID_XMAS_BOSS_IMG = "images/enemies/santa-black.png?v=79767188ad99";
// クリスマスのレイドで最後の段階を倒したあとに出る、正気に戻った普通の「サンタ」(赤・うさぎ耳。社長決定 r1126-024)。元の絵は tools/art-sources/raid-xmas-2026/received/santa_red.png(透明な余白を落としただけ)
const RAID_XMAS_SANTA_IMG = "images/enemies/santa-red.png?v=4e7a8ced1a5e";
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
// ビートクエストの物語の山場の敵の絵(2026-12-22・話の番号 → 絵)。元のモンスターの絵を染めて小物を足した物と、プログラムだけで描いた物(大ムカデ・歯車)。
// 作り直しは docs/progress/beat-quest-foe-look-2026-12-22/(foes/bake.js・solid/make.js)。FACE は顔の丸の切り抜き
const BEAT_QUEST_STORY_ART = Object.freeze({
  1: "images/monsters/bq-story/1.webp?v=cc18e3447e41",
  2: "images/monsters/bq-story/2.webp?v=53fea27f3dc5",
  3: "images/monsters/bq-story/3.webp?v=e5cbe79b1cf2",
  4: "images/monsters/bq-story/4.webp?v=b111e4b2cbb0",
  5: "images/monsters/bq-story/5.webp?v=dc11e5a01dc8",
  6: "images/monsters/bq-story/6.webp?v=01a52209f0f1",
  9: "images/monsters/bq-story/9.webp?v=030e1f4ec2f0",
  10: "images/monsters/bq-story/10.webp?v=9d067463daad",
  11: "images/monsters/bq-story/11.webp?v=50b68c87cfea",
  12: "images/monsters/bq-story/12.webp?v=dedbb04fbfb1",
  13: "images/monsters/bq-story/13.webp?v=8d1bf2aca67f",
  14: "images/monsters/bq-story/14.webp?v=f72994bf337b",
  15: "images/monsters/bq-story/15.webp?v=0e8fe4b28198",
  16: "images/monsters/bq-story/16.webp?v=38271ee82228",
  18: "images/monsters/bq-story/18.webp?v=9c4fbe2dbddf",
  20: "images/monsters/bq-story/20.webp?v=34aaaa600983",
  24: "images/monsters/bq-story/24.webp?v=c0a139dc3396",
  25: "images/monsters/bq-story/25.webp?v=8eeaa1bd15fe",
  29: "images/monsters/bq-story/29.webp?v=1edc70f49244",
  30: "images/monsters/bq-story/30.webp?v=76cb8fd27a76",
  31: "images/monsters/bq-story/31.webp?v=c1d423908d92",
  32: "images/monsters/bq-story/32.webp?v=337949d3d409",
  33: "images/monsters/bq-story/33.webp?v=5b43a28698ab",
  34: "images/monsters/bq-story/34.webp?v=d971f8031a31",
  35: "images/monsters/bq-story/35.webp?v=86906107c898",
  36: "images/monsters/bq-story/36.webp?v=a2618ad42559",
  37: "images/monsters/bq-story/37.webp?v=088b68dc7b49",
  39: "images/monsters/bq-story/39.webp?v=b99b24d8644a",
  40: "images/monsters/bq-story/40.webp?v=4dcf40e7304f",
  41: "images/monsters/bq-story/41.webp?v=23e065cb82d3",
  42: "images/monsters/bq-story/42.webp?v=a05515b97af5",
  43: "images/monsters/bq-story/43.webp?v=3df7457fde71",
  44: "images/monsters/bq-story/44.webp?v=eaa78a8c014f",
  45: "images/monsters/bq-story/45.webp?v=5d0bc9bfe814",
  46: "images/monsters/bq-story/46.webp?v=fc4320900b3d",
  47: "images/monsters/bq-story/47.webp?v=1cab7ff84e19",
  49: "images/monsters/bq-story/49.webp?v=14a308ab572b",
  50: "images/monsters/bq-story/50.webp?v=3091ee6bab8e",
  52: "images/monsters/bq-story/52.webp?v=c7dcb29a8942",
  53: "images/monsters/bq-story/53.webp?v=8cb53a6a4d11",
  54: "images/monsters/bq-story/54.webp?v=3770a50d78f2",
  55: "images/monsters/bq-story/55.webp?v=93143180b91e",
  57: "images/monsters/bq-story/57.webp?v=7e0f8b1c49a5",
  59: "images/monsters/bq-story/59.webp?v=242b67e5dcaf",
  60: "images/monsters/bq-story/60.webp?v=c6d15f72c81f",
  61: "images/monsters/bq-story/61.webp?v=c76b00c4adc2",
  62: "images/monsters/bq-story/62.webp?v=5b40663d3fd5",
  63: "images/monsters/bq-story/63.webp?v=de328b7a041c",
  64: "images/monsters/bq-story/64.webp?v=74aaed07a36d",
  65: "images/monsters/bq-story/65.webp?v=efc0149c8030",
  66: "images/monsters/bq-story/66.webp?v=dfd62097764b",
  67: "images/monsters/bq-story/67.webp?v=de042b4d2cd0",
  69: "images/monsters/bq-story/69.webp?v=e09105dd12d4",
  70: "images/monsters/bq-story/70.webp?v=546ad3488d5b",
  71: "images/monsters/bq-story/71.webp?v=ed0d7e77c50a",
  72: "images/monsters/bq-story/72.webp?v=be22461b9e94",
  73: "images/monsters/bq-story/73.webp?v=14bc17dea7b1",
  74: "images/monsters/bq-story/74.webp?v=c1bd5b407639",
  75: "images/monsters/bq-story/75.webp?v=4b2c2b732e8b",
  76: "images/monsters/bq-story/76.webp?v=2f31abad4404",
  77: "images/monsters/bq-story/77.webp?v=84195b181c95",
  79: "images/monsters/bq-story/79.webp?v=44844e2ede0f",
  80: "images/monsters/bq-story/80.webp?v=07d50f16d6e4",
  81: "images/monsters/bq-story/81.webp?v=fd6219848ee0",
  82: "images/monsters/bq-story/82.webp?v=842e23da9a4a",
  83: "images/monsters/bq-story/83.webp?v=7be1e6ecacf7",
  84: "images/monsters/bq-story/84.webp?v=a5ec9b1057f0",
  85: "images/monsters/bq-story/85.webp?v=259f9935fef6",
  86: "images/monsters/bq-story/86.webp?v=643fd52c9d2b",
  87: "images/monsters/bq-story/87.webp?v=d9ab2a9e09a3",
  89: "images/monsters/bq-story/89.webp?v=10dac2173673",
  90: "images/monsters/bq-story/90.webp?v=dde41ed5cc07",
  91: "images/monsters/bq-story/91.webp?v=a42da9094d0b",
  92: "images/monsters/bq-story/92.webp?v=1db7a19f2128",
  93: "images/monsters/bq-story/93.webp?v=47bca9222131",
  94: "images/monsters/bq-story/94.webp?v=6f58fa0fb6d5",
  96: "images/monsters/bq-story/96.webp?v=4a398ad301c0",
  97: "images/monsters/bq-story/97.webp?v=475a9d577600",
  99: "images/monsters/bq-story/99.webp?v=34f2b955d6f3",
  100: "images/monsters/bq-story/100.webp?v=9cef210ae0df",
  101: "images/monsters/bq-story/101.webp?v=dc39dc63c6a1",
  103: "images/monsters/bq-story/103.webp?v=e63b7e2b7959",
  104: "images/monsters/bq-story/104.webp?v=61a0a5dff28d",
  106: "images/monsters/bq-story/106.webp?v=dfd2de6e9244",
  107: "images/monsters/bq-story/107.webp?v=721c1e6e1843",
  109: "images/monsters/bq-story/109.webp?v=83bde7653afe",
  110: "images/monsters/bq-story/110.webp?v=abf039eeed1f",
  111: "images/monsters/bq-story/111.webp?v=db3b5a709a5d",
  112: "images/monsters/bq-story/112.webp?v=56845114beec",
  113: "images/monsters/bq-story/113.webp?v=78a052195b8e",
  114: "images/monsters/bq-story/114.webp?v=77f9a12b8335",
  115: "images/monsters/bq-story/115.webp?v=efd0f4363172",
  116: "images/monsters/bq-story/116.webp?v=84cdeb7e3d45",
});
const BEAT_QUEST_STORY_FACE = Object.freeze({
  1: "images/monsters/bq-story/face/1.webp?v=62e72720f4ed",
  2: "images/monsters/bq-story/face/2.webp?v=bd4b730234b8",
  3: "images/monsters/bq-story/face/3.webp?v=8c3c99a2aa07",
  4: "images/monsters/bq-story/face/4.webp?v=552e1b19b9b6",
  5: "images/monsters/bq-story/face/5.webp?v=a2ba09363c8d",
  6: "images/monsters/bq-story/face/6.webp?v=968c56e6be27",
  9: "images/monsters/bq-story/face/9.webp?v=363db385cc13",
  10: "images/monsters/bq-story/face/10.webp?v=75eaafa97267",
  11: "images/monsters/bq-story/face/11.webp?v=c6d210180584",
  12: "images/monsters/bq-story/face/12.webp?v=f1b105d1366f",
  13: "images/monsters/bq-story/face/13.webp?v=d72e328bdf6f",
  14: "images/monsters/bq-story/face/14.webp?v=7b64fda8a397",
  15: "images/monsters/bq-story/face/15.webp?v=110485f44246",
  16: "images/monsters/bq-story/face/16.webp?v=a2c6c0f61c6b",
  18: "images/monsters/bq-story/face/18.webp?v=c391dd0c6381",
  20: "images/monsters/bq-story/face/20.webp?v=f577d184a216",
  24: "images/monsters/bq-story/face/24.webp?v=d18877f32e99",
  25: "images/monsters/bq-story/face/25.webp?v=30f3f6f16973",
  29: "images/monsters/bq-story/face/29.webp?v=10f7e751fcb0",
  30: "images/monsters/bq-story/face/30.webp?v=606b549fb412",
  31: "images/monsters/bq-story/face/31.webp?v=84998b22f607",
  32: "images/monsters/bq-story/face/32.webp?v=ab81cd8bdabd",
  33: "images/monsters/bq-story/face/33.webp?v=b3075e9d3265",
  34: "images/monsters/bq-story/face/34.webp?v=e52ea2f2a78b",
  35: "images/monsters/bq-story/face/35.webp?v=dc3f06aca1b4",
  36: "images/monsters/bq-story/face/36.webp?v=74b499e757ad",
  37: "images/monsters/bq-story/face/37.webp?v=3f06e565e99d",
  39: "images/monsters/bq-story/face/39.webp?v=315951b0d3b7",
  40: "images/monsters/bq-story/face/40.webp?v=be239de8263f",
  41: "images/monsters/bq-story/face/41.webp?v=0fb2a79d9b80",
  42: "images/monsters/bq-story/face/42.webp?v=e9e4c7649799",
  43: "images/monsters/bq-story/face/43.webp?v=f319d0e3600b",
  44: "images/monsters/bq-story/face/44.webp?v=a71678d0a711",
  45: "images/monsters/bq-story/face/45.webp?v=4aa48b506158",
  46: "images/monsters/bq-story/face/46.webp?v=a239b4ddbcd4",
  47: "images/monsters/bq-story/face/47.webp?v=9e50cbcabf44",
  49: "images/monsters/bq-story/face/49.webp?v=066f779dd4d4",
  50: "images/monsters/bq-story/face/50.webp?v=80a77e4fb0b8",
  52: "images/monsters/bq-story/face/52.webp?v=87e021f06fcf",
  53: "images/monsters/bq-story/face/53.webp?v=179116fb307b",
  54: "images/monsters/bq-story/face/54.webp?v=84115529a067",
  55: "images/monsters/bq-story/face/55.webp?v=9e94f527833d",
  57: "images/monsters/bq-story/face/57.webp?v=3e4d7f8d9e0a",
  59: "images/monsters/bq-story/face/59.webp?v=6a9b8ecd877d",
  60: "images/monsters/bq-story/face/60.webp?v=d3aac2fbc25b",
  61: "images/monsters/bq-story/face/61.webp?v=cda5168738ea",
  62: "images/monsters/bq-story/face/62.webp?v=caecb5f6c5da",
  63: "images/monsters/bq-story/face/63.webp?v=cf70d5e5852d",
  64: "images/monsters/bq-story/face/64.webp?v=fbffa6d71620",
  65: "images/monsters/bq-story/face/65.webp?v=a4c0093b9be3",
  66: "images/monsters/bq-story/face/66.webp?v=bcfdc5a7f2a0",
  67: "images/monsters/bq-story/face/67.webp?v=4714b08b5b36",
  69: "images/monsters/bq-story/face/69.webp?v=cba6df3ca934",
  70: "images/monsters/bq-story/face/70.webp?v=893cc6c04aea",
  71: "images/monsters/bq-story/face/71.webp?v=ae42f566e552",
  72: "images/monsters/bq-story/face/72.webp?v=f440af9dfaff",
  73: "images/monsters/bq-story/face/73.webp?v=f0afa532c894",
  74: "images/monsters/bq-story/face/74.webp?v=f06a42b98e4d",
  75: "images/monsters/bq-story/face/75.webp?v=2fd0040aff9b",
  76: "images/monsters/bq-story/face/76.webp?v=005da9b22aab",
  77: "images/monsters/bq-story/face/77.webp?v=331d41320805",
  79: "images/monsters/bq-story/face/79.webp?v=f822fba827f7",
  80: "images/monsters/bq-story/face/80.webp?v=ebd17e0faab6",
  81: "images/monsters/bq-story/face/81.webp?v=4dcc2b9c94b9",
  82: "images/monsters/bq-story/face/82.webp?v=71a84056e351",
  83: "images/monsters/bq-story/face/83.webp?v=ec35547e727b",
  84: "images/monsters/bq-story/face/84.webp?v=9ece37a0e99c",
  85: "images/monsters/bq-story/face/85.webp?v=6267f2b7b573",
  86: "images/monsters/bq-story/face/86.webp?v=6fcb9f6a1130",
  87: "images/monsters/bq-story/face/87.webp?v=743385718311",
  89: "images/monsters/bq-story/face/89.webp?v=611873511107",
  90: "images/monsters/bq-story/face/90.webp?v=69a03c77fc1e",
  91: "images/monsters/bq-story/face/91.webp?v=de90318cb132",
  92: "images/monsters/bq-story/face/92.webp?v=fdc902e61636",
  93: "images/monsters/bq-story/face/93.webp?v=1697c8d41468",
  94: "images/monsters/bq-story/face/94.webp?v=aaede814826f",
  96: "images/monsters/bq-story/face/96.webp?v=416f7c50a3e9",
  97: "images/monsters/bq-story/face/97.webp?v=0cfeab135295",
  99: "images/monsters/bq-story/face/99.webp?v=a594a75f96ee",
  100: "images/monsters/bq-story/face/100.webp?v=305fba7fc610",
  101: "images/monsters/bq-story/face/101.webp?v=f44e8d5294a9",
  103: "images/monsters/bq-story/face/103.webp?v=331c0b03cedc",
  104: "images/monsters/bq-story/face/104.webp?v=74701bbd908b",
  106: "images/monsters/bq-story/face/106.webp?v=eb8e2ef4ec76",
  107: "images/monsters/bq-story/face/107.webp?v=583fdc10ebac",
  109: "images/monsters/bq-story/face/109.webp?v=ce381af2be2c",
  110: "images/monsters/bq-story/face/110.webp?v=04af11d0668f",
  111: "images/monsters/bq-story/face/111.webp?v=b7e5f2d82e66",
  112: "images/monsters/bq-story/face/112.webp?v=5399d96a9a53",
  113: "images/monsters/bq-story/face/113.webp?v=2348457fecbc",
  114: "images/monsters/bq-story/face/114.webp?v=0e011121e8db",
  115: "images/monsters/bq-story/face/115.webp?v=b09d2fbd837e",
  116: "images/monsters/bq-story/face/116.webp?v=4efc70285564",
});
// 山場の敵の、戦いの画面だけで使う姿(逆光・ひび・影を焼いた物)。作り直しは docs/progress/beat-quest-foe-look-2026-12-22/boss/
const BEAT_QUEST_STORY_BOSS_ART = Object.freeze({
  1: Object.freeze({ body: "images/monsters/bq-story/boss/1.webp?v=8ef034ef232e", glow: "images/monsters/bq-story/boss/1-glow.webp?v=b68de02e304a", shade: "images/monsters/bq-story/boss/1-shade.webp?v=c15e564b10e0" }),
  2: Object.freeze({ body: "images/monsters/bq-story/boss/2.webp?v=8b882ba01edd", glow: "images/monsters/bq-story/boss/2-glow.webp?v=7c4258581524", shade: "images/monsters/bq-story/boss/2-shade.webp?v=81a77c1773cc", maru: "images/monsters/bq-story/boss/2-maru.webp?v=574085306a59" }),
  3: Object.freeze({ body: "images/monsters/bq-story/boss/3.webp?v=1eee4028a09b", glow: "images/monsters/bq-story/boss/3-glow.webp?v=3e93d83a7c2a", shade: "images/monsters/bq-story/boss/3-shade.webp?v=15d6ec5d76d8" }),
  4: Object.freeze({ body: "images/monsters/bq-story/boss/4.webp?v=959595b46946", glow: "images/monsters/bq-story/boss/4-glow.webp?v=22ce3b119b12", shade: "images/monsters/bq-story/boss/4-shade.webp?v=10287978a39c", prop: "images/monsters/bq-story/boss/4-prop.webp?v=05b8bfe42245" }),
  5: Object.freeze({ body: "images/monsters/bq-story/boss/5.webp?v=c51158839eae", glow: "images/monsters/bq-story/boss/5-glow.webp?v=237fc92fe5a1", shade: "images/monsters/bq-story/boss/5-shade.webp?v=3b39a2dcb625" }),
  6: Object.freeze({ body: "images/monsters/bq-story/boss/6.webp?v=dd8b6b029613", glow: "images/monsters/bq-story/boss/6-glow.webp?v=345fb7b56031", shade: "images/monsters/bq-story/boss/6-shade.webp?v=7f06d034d95b" }),
  7: Object.freeze({ body: "images/monsters/bq-story/boss/7.webp?v=382feadfabfb", glow: "images/monsters/bq-story/boss/7-glow.webp?v=ceaf3ade644c", shade: "images/monsters/bq-story/boss/7-shade.webp?v=1f97f84e5101" }),
  8: Object.freeze({ body: "images/monsters/bq-story/boss/8.webp?v=819530c47bdc", glow: "images/monsters/bq-story/boss/8-glow.webp?v=2dbc05baa0e3", shade: "images/monsters/bq-story/boss/8-shade.webp?v=100601f3f611" }),
  9: Object.freeze({ body: "images/monsters/bq-story/boss/9.webp?v=42e39441b340", glow: "images/monsters/bq-story/boss/9-glow.webp?v=3a5a4e06014b", shade: "images/monsters/bq-story/boss/9-shade.webp?v=413a2e347f26" }),
  10: Object.freeze({ body: "images/monsters/bq-story/boss/10.webp?v=bd6d456b1aab", glow: "images/monsters/bq-story/boss/10-glow.webp?v=37df65996968", shade: "images/monsters/bq-story/boss/10-shade.webp?v=b90183fc6fd2", rage: "images/monsters/bq-story/boss/10-rage.webp?v=44e92d009c90" }),
});
