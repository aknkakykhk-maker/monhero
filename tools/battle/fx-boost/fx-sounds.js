// カットインと必殺技の映像の音の表。音を替える時は、このファイルだけを直す(映像の部品は、ここから読むだけ)
//   技ごとに [始まりからのミリ秒, 音の名前(audio/◯.mp3), 大きさ 0〜1]。1つの技で同じ時刻にいくつ重ねてもよい。技ごとに1本の音にまとめるなら [[0, '名前', 1]]
//   鳴る瞬間(絵の見せ場)の時刻は docs/progress/battle-fx-boost-20261222/SOUNDS.md
(() => {
  const EX = { // 味方のEXスキル(1600ms)
    Monol: [[0, 'se-ms-cut-rise', 0.7], [420, 'se-bt-guard', 1], [640, 'se-bt-guard', 1], [860, 'se-raid-gong', 0.7], [1440, 'se-bt-magic-cast', 0.5]], // モノリス「みんなをかばう」
    Mocchi: [[0, 'se-ms-cut-rise', 0.7], [380, 'se-ms-kiki-hit', 0.8], [600, 'se-ms-kiki-hit', 0.9], [820, 'se-ms-big-boom', 0.8], [1440, 'se-bt-magic-cast', 0.5]], // モッチー「ガッツ全開っちー」
    Mitarashi: [[0, 'se-ms-cut-rise', 0.7], [400, 'se-bt-fire-cast', 0.9], [640, 'se-ms-fire', 0.8], [900, 'se-bt-fire-big', 1], [1440, 'se-bt-magic-cast', 0.5]], // ミタラシ「ドラゴンだっちー」
    Eiki: [[0, 'se-ms-cut-rise', 0.7], [370, 'se-bt-swing', 0.9], [550, 'se-bt-blade-1', 1], [1180, 'se-ms-slash-l', 1], [1440, 'se-bt-magic-cast', 0.5]], // エイキ「緋桜瞬歩」
    Zan: [[0, 'se-ms-cut-rise', 0.7], [320, 'se-ms-slash-s', 0.8], [430, 'se-bt-blade-1', 0.8], [530, 'se-ms-slash-s', 0.8], [640, 'se-bt-blade-3', 0.9], [750, 'se-ms-slash-s', 0.8], [1000, 'se-ms-slash-l', 1], [1440, 'se-bt-magic-cast', 0.5]], // ザン「血踊」
    Floriel: [[0, 'se-ms-cut-rise', 0.7], [420, 'se-ms-magic-s', 0.8], [700, 'se-bt-plant-hit', 0.7], [960, 'se-ms-magic-l', 0.8], [1440, 'se-bt-magic-cast', 0.5]], // フロリエル「花結びの輪舞」
    Ark: [[0, 'se-ms-cut-rise', 0.7], [360, 'se-raid-bell', 0.6], [620, 'se-bt-holy-hit', 0.8], [900, 'se-bt-holy-hit', 1], [1440, 'se-bt-magic-cast', 0.5]], // アーク「抗えぬ宿命を追え」
    Iblis: [[0, 'se-ms-cut-rise', 0.7], [420, 'se-bt-fire-cast', 0.8], [700, 'se-ms-dark', 0.8], [960, 'se-bt-fire-hit', 1], [1440, 'se-bt-magic-cast', 0.5]], // イブリース「堕天の烙印」
    Pixie: [[0, 'se-ms-cut-rise', 0.7], [400, 'se-ms-magic-s', 0.8], [640, 'se-ms-magic-l', 0.8], [900, 'se-bt-magic-hit', 0.9], [1440, 'se-bt-magic-cast', 0.5]], // ピクシー「お気に入りの魔法」
    Mia: [[0, 'se-ms-cut-rise', 0.7], [380, 'se-ms-cheer', 0.9], [660, 'se-flower-story-cheer-claps', 0.7], [940, 'se-ms-fanfare', 0.6], [1440, 'se-bt-magic-cast', 0.5]], // ミーア「オン・ステージ！」
    Snegurochka: [[0, 'se-ms-cut-rise', 0.7], [380, 'se-bt-card-pick', 0.9], [640, 'se-bt-card-pick', 0.9], [900, 'se-ms-fanfare', 0.6], [1440, 'se-bt-magic-cast', 0.5]], // スネグーラチカ「クリスマスプレゼント」
    Undine: [[0, 'se-ms-cut-rise', 0.7], [400, 'se-bt-water-hit', 0.8], [660, 'se-ms-water', 0.9], [940, 'se-bt-holy-hit', 0.6], [1440, 'se-bt-magic-cast', 0.5]], // ウンディーネ「生命の泉」
    Yaobikuni: [[0, 'se-ms-cut-rise', 0.7], [200, 'se-xmas-clock-tick', 1], [420, 'se-xmas-clock-tock', 1], [670, 'se-xmas-clock-strike', 0.9], [1040, 'se-ms-magic-s', 0.8], [1440, 'se-bt-magic-cast', 0.5]], // ヤオビクニ「悠久の刻」
    Pandora: [[0, 'se-ms-cut-rise', 0.7], [420, 'se-bt-holy-hit', 0.8], [700, 'se-ms-dark', 0.8], [960, 'se-ms-magic-l', 0.8], [1440, 'se-bt-magic-cast', 0.5]], // パンドラ「パンドラの箱」
    Tiger: [[0, 'se-ms-cut-rise', 0.7], [340, 'se-bt-elec-charge', 0.8], [620, 'se-bt-thunder', 0.8], [900, 'se-ms-thunder', 1], [1440, 'se-bt-magic-cast', 0.5]], // ライガー「雷狼影」
    Plant: [[0, 'se-ms-cut-rise', 0.7], [420, 'se-bt-plant-hit', 0.8], [700, 'se-xmas-gust', 0.7], [960, 'se-bt-holy-hit', 0.6], [1440, 'se-bt-magic-cast', 0.5]], // プラント「緑のめぐみ」
    Oboro: [[0, 'se-ms-cut-rise', 0.7], [420, 'se-raid-bell', 0.7], [700, 'se-ms-magic-l', 0.7], [1000, 'se-bt-magic-hit', 0.7], [1440, 'se-bt-magic-cast', 0.5]], // オボロゲソウ「おぼろ返し」
    Suezo: [[0, 'se-ms-cut-rise', 0.7], [430, 'se-bt-magic-cast', 0.7], [640, 'se-ms-magic-s', 0.8], [900, 'se-bt-magic-hit', 1], [1440, 'se-bt-magic-cast', 0.5]], // スエゾー「サイコロックオン」
    Ham: [[0, 'se-ms-cut-rise', 0.7], [430, 'se-bt-jab', 1], [640, 'se-bt-punch', 1], [900, 'se-ms-strike-l', 1], [1440, 'se-bt-magic-cast', 0.5]], // ハム「ハムボクシング」
    Golem: [[0, 'se-ms-cut-rise', 0.7], [150, 'se-bt-fire-cast', 0.7], [600, 'se-bt-fire-big', 1], [1440, 'se-bt-magic-cast', 0.5]], // ゴーレム「捨て身」
    KenshiMocchi: [[0, 'se-ms-cut-rise', 0.7], [290, 'se-bt-blade-1', 1], [420, 'se-bt-blade-3', 1], [1200, 'se-bt-blade-2', 1], [1440, 'se-bt-magic-cast', 0.5]], // 剣士モッチー「ソード・コンバージョン」
    Yggdrasil: [[0, 'se-ms-cut-rise', 0.7], [430, 'se-bt-plant-hit', 0.8], [700, 'se-ms-magic-l', 0.8], [960, 'se-bt-holy-hit', 0.7], [1440, 'se-bt-magic-cast', 0.5]], // ユグドラシル「世界樹の守り」
    MelWhip: [[0, 'se-ms-cut-rise', 0.7], [380, 'se-bt-card-pick', 0.9], [620, 'se-bt-card-pick', 0.9], [860, 'se-ms-kiki-hit', 0.7], [1440, 'se-bt-magic-cast', 0.5]], // メルホイップ「スイーツパラダイス」
    Ghost: [[0, 'se-ms-cut-rise', 0.7], [430, 'se-raid-whoosh', 0.8], [660, 'se-raid-whoosh', 0.8], [900, 'se-ms-dark', 0.7], [1440, 'se-bt-magic-cast', 0.5]], // ゴースト「オフリィアボイド」
    Kyubi: [[0, 'se-ms-cut-rise', 0.7], [340, 'se-bt-fire-cast', 0.6], [620, 'se-bt-fire-cast', 0.7], [900, 'se-ms-fire', 0.8], [1440, 'se-bt-magic-cast', 0.5]], // キュービ「九尾幻灯」
    Orihime: [[0, 'se-ms-cut-rise', 0.7], [420, 'se-xmas-love-shimmer', 0.9], [860, 'se-bt-holy-hit', 0.9], [1440, 'se-bt-magic-cast', 0.5]], // オリヒメ「星合の刻」
    OrihimeSupport: [[0, 'se-ms-cut-rise', 0.7], [420, 'se-xmas-love-shimmer', 0.9], [700, 'se-ms-magic-l', 0.7], [980, 'se-xmas-love-afterglow', 0.8], [1440, 'se-bt-magic-cast', 0.5]], // オリヒメ(支え)「焦がれ待つ天ノ河」
    Spooky: [[0, 'se-ms-cut-rise', 0.7], [420, 'se-ms-magic-s', 0.8], [660, 'se-xmas-novel-laugh', 0.7], [900, 'se-bt-magic-hit', 0.8], [1440, 'se-bt-magic-cast', 0.5]], // スプーキー「トリックコンフューズ」
    Melody: [[0, 'se-ms-cut-rise', 0.7], [400, 'se-xmas-love-shimmer', 0.8], [640, 'se-bt-card-pick', 0.9], [900, 'se-ms-kiki-hit', 0.6], [1440, 'se-bt-magic-cast', 0.5]], // メロディー「おねがい♪メロディボックス」
    Kuromy: [[0, 'se-ms-cut-rise', 0.7], [420, 'se-ms-dark', 0.9], [700, 'se-raid-dark', 0.9], [1180, 'se-ms-slash-l', 1], [1440, 'se-bt-magic-cast', 0.5]], // クロミー「悪夢全開！メロディ・キー」
    Illumine: [[0, 'se-ms-cut-rise', 0.7], [400, 'se-raid-slash', 0.8], [640, 'se-raid-slash', 0.9], [880, 'se-raid-dark', 1], [1440, 'se-bt-magic-cast', 0.5]], // イルミネ「ジエンド」
    Dreamy: [[0, 'se-ms-cut-rise', 0.7], [360, 'se-xmas-love-shimmer', 0.8], [580, 'se-ms-magic-s', 0.7], [800, 'se-bt-holy-hit', 0.8], [1440, 'se-bt-magic-cast', 0.5]], // ドリーミィ「ミルフィーシールド」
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
    Pumpkin: [[0, 'se-ms-cut-rise', 0.7], [480, 'se-bt-swing', 0.8], [730, 'se-bt-jab', 0.9], [1030, 'se-ms-strike-l', 1], [1030, 'se-bt-fire-big', 0.9]], // ぱんぷきん「めいどのトリート」
    Santa: [[0, 'se-ms-cut-rise', 0.7], [370, 'se-ms-slash-s', 0.8], [480, 'se-bt-blade-1', 0.8], [580, 'se-ms-slash-s', 0.8], [690, 'se-bt-blade-3', 0.9], [800, 'se-ms-slash-s', 0.8], [1050, 'se-ms-slash-l', 1]], // 覚醒サンタ「瞬黒撃」
    Moo: [[0, 'se-ms-cut-rise', 0.7], [480, 'se-ms-slash-l', 1], [690, 'se-bt-blade-3', 1], [1010, 'se-raid-slash', 1]], // ムー「ルインクロス」
  };
  // ボスの山場(映像の時刻 ms)。戦いの速さが ×2 以上の時は、1本の音(se-boss-◯)のかわりに、山場の一撃だけの短い音(se-boss-◯-s)を「山場 ÷ 映像の速さ」で鳴らす
  const PEAK = { Kawazumo: 1010, Metalner: 950, Inari: 1010, Koinobori: 1030, Delpiero: 1010, Dokudoku: 1010, Lamia: 950, Nyarlathotep: 1010, Splatter: 910, Jack: 950, Pumpkin: 1030, Santa: 1050, Moo: 1010 };
  // ボスの音を [本当の時刻ms, ファイル, 大きさ] で返す。rate = FXExCut.rate(戦いの速さ)
  const boss = (id, rate = 1) => rate > 1 && /^se-boss-/.test(((BOSS[id] || [])[0] || [])[1] || '') ? [[PEAK[id] / rate, `audio/${BOSS[id][0][1]}-s.mp3`, BOSS[id][0][2]]] : T.list('BOSS', id).map(([t, f, g]) => [t / rate, f, g]);
  const T = { EX, BOSS, PEAK, boss, list: (kind, id) => (T[kind][id] || []).map(([t, f, g]) => [t, `audio/${f}.mp3`, g]) };
  if (typeof module !== 'undefined' && module.exports) module.exports = T; else window.FXSounds = T;
})();
