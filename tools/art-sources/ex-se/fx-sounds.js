// カットインと必殺技の映像の音の表。音を替える時は、このファイルだけを直す(映像の部品は、ここから読むだけ)
//   技ごとに [始まりからのミリ秒, 音の名前(audio/◯.mp3), 大きさ 0〜1]。1つの技で同じ時刻にいくつ重ねてもよい。技ごとに1本の音にまとめるなら [[0, '名前', 1]]
//   鳴る瞬間(絵の見せ場)の時刻は docs/progress/battle-fx-boost-20261222/SOUNDS.md
(() => {
  const EX = { // 味方のEXスキル(1600ms)
    Monol: [[0, 'se-ex-shield', 1]], // モノリス「みんなをかばう」
    Mocchi: [[0, 'se-ex-power', 1]], // モッチー「ガッツ全開っちー」
    Mitarashi: [[0, 'se-ex-dragon', 1]], // ミタラシ「ドラゴンだっちー」
    Eiki: [[0, 'se-ex-sakura', 1]], // エイキ「緋桜瞬歩」
    Zan: [[0, 'se-ex-dance', 1]], // ザン「血踊」
    Floriel: [[0, 'se-ex-wreath', 1]], // フロリエル「花結びの輪舞」
    Ark: [[0, 'se-ex-halo', 1]], // アーク「抗えぬ宿命を追え」
    Iblis: [[0, 'se-ex-brand', 1]], // イブリース「堕天の烙印」
    Pixie: [[0, 'se-ex-magic', 1]], // ピクシー「お気に入りの魔法」
    Mia: [[0, 'se-ex-stage', 1]], // ミーア「オン・ステージ！」
    Snegurochka: [[0, 'se-ex-present', 1]], // スネグーラチカ「クリスマスプレゼント」
    Undine: [[0, 'se-ex-spring', 1]], // ウンディーネ「生命の泉」
    Yaobikuni: [[0, 'se-ex-ring', 1]], // ヤオビクニ「悠久の刻」
    Pandora: [[0, 'se-ex-wings', 1]], // パンドラ「パンドラの箱」
    Tiger: [[0, 'se-ex-thunder', 1]], // ライガー「雷狼影」
    Plant: [[0, 'se-ex-leaves', 1]], // プラント「緑のめぐみ」
    Oboro: [[0, 'se-ex-moon', 1]], // オボロゲソウ「おぼろ返し」
    Suezo: [[0, 'se-ex-lock', 1]], // スエゾー「サイコロックオン」
    Ham: [[0, 'se-ex-punch', 1]], // ハム「ハムボクシング」
    Golem: [[0, 'se-ex-allin', 1]], // ゴーレム「捨て身」
    KenshiMocchi: [[0, 'se-ex-blade', 1]], // 剣士モッチー「ソード・コンバージョン」
    Yggdrasil: [[0, 'se-ex-tree', 1]], // ユグドラシル「世界樹の守り」
    MelWhip: [[0, 'se-ex-sweets', 1]], // メルホイップ「スイーツパラダイス」
    Ghost: [[0, 'se-ex-phase', 1]], // ゴースト「オフリィアボイド」
    Kyubi: [[0, 'se-ex-foxfire', 1]], // キュービ「九尾幻灯」
    Orihime: [[0, 'se-ex-river', 1]], // オリヒメ「星合の刻」
    OrihimeSupport: [[0, 'se-ex-longing', 1]], // オリヒメ(支え)「焦がれ待つ天ノ河」
    Spooky: [[0, 'se-ex-trick', 1]], // スプーキー「トリックコンフューズ」
    Melody: [[0, 'se-ex-cookies', 1]], // メロディー「おねがい♪メロディボックス」
    Kuromy: [[0, 'se-ex-nightmare', 1]], // クロミー「悪夢全開！メロディ・キー」
    Illumine: [[0, 'se-ex-wedge', 1]], // イルミネ「ジエンド」
    Dreamy: [[0, 'se-ex-clouds', 1]], // ドリーミィ「ミルフィーシールド」
  };
  const BOSS = { // ほかのボスの必殺技(映像の終わり 1520ms・当たり 1670ms。当たりの音は、戦いの側が別に鳴らす)
    Kawazumo: [[0, 'se-ms-cut-rise', 0.7], [470, 'se-bt-swing', 0.9], [690, 'se-bt-swing', 0.9], [910, 'se-bt-swing', 0.8], [1010, 'se-ms-strike-l', 1]], // カワズモー「大回転落とし」
    Metalner: [[0, 'se-ms-cut-rise', 0.7], [480, 'se-bt-jab', 1], [690, 'se-bt-punch', 1], [950, 'se-ms-strike-l', 1]], // メタルナー「宙ポン拳」
    Inari: [[0, 'se-ms-cut-rise', 0.7], [480, 'se-xmas-gust', 0.9], [750, 'se-xmas-wind-gust-long', 0.7], [1010, 'se-bt-plant-hit', 0.9]], // イナリ「にゃんぷうき」
    Koinobori: [[0, 'se-ms-cut-rise', 0.7], [480, 'se-ms-water', 0.9], [750, 'se-bt-water-hit', 0.9], [1030, 'se-ms-water', 1]], // コイノボリ「キングウェーブ」
    Delpiero: [[0, 'se-ms-cut-rise', 0.7], [480, 'se-ms-slash-l', 1], [690, 'se-bt-blade-3', 1], [1010, 'se-raid-slash', 1]], // デルピエロ「ブラッディクロス」
    Dokudoku: [[0, 'se-ms-cut-rise', 0.7], [480, 'se-xmas-love-shimmer', 0.8], [750, 'se-bt-magic-hit', 0.8], [1010, 'se-raid-dark', 0.8]], // ドクドク「めいどのみやげ」
    Lamia: [[0, 'se-ms-cut-rise', 0.7], [390, 'se-bt-elec-charge', 0.8], [670, 'se-bt-thunder', 0.8], [950, 'se-ms-thunder', 1]], // ラミア「帝釈崩天」
    Nyarlathotep: [[0, 'se-ms-cut-rise', 0.7], [480, 'se-raid-bell', 0.8], [750, 'se-ms-dark', 0.8], [1010, 'se-bt-magic-hit', 0.9]], // ニャルラトホテプ「無貌の讃歌」
    Splatter: [[0, 'se-ms-cut-rise', 0.7], [480, 'se-raid-charge', 0.8], [910, 'se-raid-slash', 1], [920, 'se-ms-big-boom', 0.7]], // スプラッター「エクスキューション」
    Jack: [[0, 'se-ms-cut-rise', 0.7], [470, 'se-ms-magic-s', 0.8], [710, 'se-xmas-novel-laugh', 0.7], [950, 'se-bt-magic-hit', 0.8]], // ジャック「めいどのトリート」
    Pumpkin: [[0, 'se-ms-cut-rise', 0.7], [470, 'se-ms-magic-s', 0.8], [710, 'se-xmas-novel-laugh', 0.7], [950, 'se-bt-magic-hit', 0.8]], // ぱんぷきん「めいどのトリート」
    Santa: [[0, 'se-ms-cut-rise', 0.7], [370, 'se-ms-slash-s', 0.8], [480, 'se-bt-blade-1', 0.8], [580, 'se-ms-slash-s', 0.8], [690, 'se-bt-blade-3', 0.9], [800, 'se-ms-slash-s', 0.8], [1050, 'se-ms-slash-l', 1]], // 覚醒サンタ「瞬黒撃」
    Moo: [[0, 'se-ms-cut-rise', 0.7], [480, 'se-ms-slash-l', 1], [690, 'se-bt-blade-3', 1], [1010, 'se-raid-slash', 1]], // ムー「ルインクロス」
  };
  const T = { EX, BOSS, list: (kind, id) => (T[kind][id] || []).map(([t, f, g]) => [t, `audio/${f}.mp3`, g]) };
  if (typeof module !== 'undefined' && module.exports) module.exports = T; else window.FXSounds = T;
})();
