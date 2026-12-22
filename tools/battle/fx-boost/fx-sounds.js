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
    Kawazumo: [[0, 'se-boss-kawazu', 1]], // カワズモー「大回転落とし」
    Metalner: [[0, 'se-boss-metal', 1]], // メタルナー「宙ポン拳」
    Inari: [[0, 'se-boss-inari', 1]], // イナリ「にゃんぷうき」
    Koinobori: [[0, 'se-boss-koi', 1]], // コイノボリ「キングウェーブ」
    Delpiero: [[0, 'se-boss-cross', 1]], // デルピエロ「ブラッディクロス」
    Dokudoku: [[0, 'se-boss-doku', 1]], // ドクドク「めいどのみやげ」
    Lamia: [[0, 'se-boss-lamia', 1]], // ラミア「帝釈崩天」
    Nyarlathotep: [[0, 'se-boss-nyar', 1]], // ニャルラトホテプ「無貌の讃歌」
    Splatter: [[0, 'se-boss-axe', 1]], // スプラッター「エクスキューション」
    Jack: [[0, 'se-boss-jack', 1]], // ジャック「めいどのトリート」
    Pumpkin: [[0, 'se-boss-pump', 1]], // ぱんぷきん「めいどのトリート」
    Santa: [[0, 'se-boss-santa', 1]], // 覚醒サンタ「瞬黒撃」
    Moo: [[0, 'se-ms-cut-rise', 0.7], [470, 'se-bt-magic-cast', 0.9], [950, 'se-bt-dark-hit', 1], [950, 'se-ms-fire', 0.9]], // ムー「ルインクロス」(仮。黒いブレスの音をオンガクくんが作り直す)
  };
  // ボスの山場(映像の時刻 ms)。戦いの速さが ×2 以上の時は、1本の音(se-boss-◯)のかわりに、山場の一撃だけの短い音(se-boss-◯-s)を「山場 ÷ 映像の速さ」で鳴らす
  const PEAK = { Kawazumo: 1010, Metalner: 950, Inari: 1010, Koinobori: 1030, Delpiero: 1010, Dokudoku: 1010, Lamia: 950, Nyarlathotep: 1010, Splatter: 910, Jack: 950, Pumpkin: 1030, Santa: 1050, Moo: 950 };
  // ボスの音を [本当の時刻ms, ファイル, 大きさ] で返す。rate = FXExCut.rate(戦いの速さ)
  const boss = (id, rate = 1) => rate > 1 && /^se-boss-/.test(((BOSS[id] || [])[0] || [])[1] || '') ? [[PEAK[id] / rate, `audio/${BOSS[id][0][1]}-s.mp3`, BOSS[id][0][2]]] : T.list('BOSS', id).map(([t, f, g]) => [t / rate, f, g]);
  const T = { EX, BOSS, PEAK, boss, list: (kind, id) => (T[kind][id] || []).map(([t, f, g]) => [t, `audio/${f}.mp3`, g]) };
  if (typeof module !== 'undefined' && module.exports) module.exports = T; else window.FXSounds = T;
})();
