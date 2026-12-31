// ビートクエストの道具の絵。パスだけを定義し、ここでは画像を読み込まない。
const BEAT_QUEST_ITEM_ART = Object.freeze({
  // 回復
  oily: 'images/beat-quest/items/oily.webp', // オイリーオイル
  natsumi: 'images/beat-quest/items/natsumi.webp', // 夏美草
  fuyumi: 'images/beat-quest/items/fuyumi.webp', // 冬美草
  peach_g: 'images/beat-quest/items/peach_g.webp', // 黄金モモ
  peach_s: 'images/beat-quest/items/peach_s.webp', // 白銀モモ
  banana: 'images/beat-quest/items/banana.webp', // ソンナ・バナナ
  prune: 'images/beat-quest/items/prune.webp', // スタープルーン
  gummy: 'images/beat-quest/items/gummy.webp', // フルーツグミ
  hokkai: 'images/beat-quest/items/hokkai.webp', // ホッカイイラブ
  torokachin: 'images/beat-quest/items/torokachin.webp', // トロカチン
  torokachin_ex: 'images/beat-quest/items/torokachin_ex.webp', // トロカチンEX
  rarox: 'images/beat-quest/items/rarox.webp', // ラロックス
  tororon: 'images/beat-quest/items/tororon.webp', // トロロン
  paradoxin: 'images/beat-quest/items/paradoxin.webp', // パラドクシン
  // 食べ物
  nikumodoki: 'images/beat-quest/items/nikumodoki.webp', // ニクもどき
  sakana: 'images/beat-quest/items/sakana.webp', // サカナもどき
  jaga: 'images/beat-quest/items/jaga.webp', // ジャガもどき
  jelly: 'images/beat-quest/items/jelly.webp', // ゼリーもどき
  vitamin: 'images/beat-quest/items/vitamin.webp', // ビタミンもどき
  garoe: 'images/beat-quest/items/garoe.webp', // ガロエの実
  senbei: 'images/beat-quest/items/senbei.webp', // ガロエせんべい
  niku_big: 'images/beat-quest/items/niku_big.webp', // ニクてんこもり
  candy_rock: 'images/beat-quest/items/candy_rock.webp', // 岩石アメ
  mango: 'images/beat-quest/items/mango.webp', // カララギマンゴー
  alta_cake: 'images/beat-quest/items/alta_cake.webp', // アルタケーキ
  colt_cake: 'images/beat-quest/items/colt_cake.webp', // コルトのケーキ
  // 道具
  jug_twin: 'images/beat-quest/items/jug_twin.webp', // ふたごの水さし
  artemis: 'images/beat-quest/items/artemis.webp', // アルテミス像
  danro: 'images/beat-quest/items/danro.webp', // だんろ石
  hikari: 'images/beat-quest/items/hikari.webp', // ひかり石
  ice: 'images/beat-quest/items/ice.webp', // 氷のかたまり
  hero_badge: 'images/beat-quest/items/hero_badge.webp', // ヒーローバッチ
  heal_badge: 'images/beat-quest/items/heal_badge.webp', // ヒールバッチ
  dino: 'images/beat-quest/items/dino.webp', // ディノのしっぽ
  kaze_fue: 'images/beat-quest/items/kaze_fue.webp', // 風ブエ
  kaze_taiko: 'images/beat-quest/items/kaze_taiko.webp', // 風ダイコ
  // 合体のカギ
  disc_piece: 'images/beat-quest/items/disc_piece.webp', // 円盤石のかけら
  dragon_fang: 'images/beat-quest/items/dragon_fang.webp', // ドラゴンの牙
  old_mirror: 'images/beat-quest/items/old_mirror.webp', // 古代の鏡
  magic_pot: 'images/beat-quest/items/magic_pot.webp', // 魔法の壺
  flame_feather: 'images/beat-quest/items/flame_feather.webp', // ほのおの羽根
  water_tablet: 'images/beat-quest/items/water_tablet.webp', // 水神の石版
  gods_tablet: 'images/beat-quest/items/gods_tablet.webp', // 神々の石版
  double_sword: 'images/beat-quest/items/double_sword.webp', // もろはの剣
  old_sheath: 'images/beat-quest/items/old_sheath.webp', // 古びたサヤ
  crab_claw: 'images/beat-quest/items/crab_claw.webp', // カニのはさみ
  gaa_doll: 'images/beat-quest/items/gaa_doll.webp', // ガァー人形
  nyan_doll: 'images/beat-quest/items/nyan_doll.webp', // ニャーニャー人形
  glue: 'images/beat-quest/items/glue.webp', // 万能のり
  big_boots: 'images/beat-quest/items/big_boots.webp', // 大きな長グツ
  fushigi: 'images/beat-quest/items/fushigi.webp', // 不思議だね
  crystal: 'images/beat-quest/items/crystal.webp', // クリスタル
  // 集める物
  kedama: 'images/beat-quest/items/kedama.webp', // 七色毛玉
  kagayaki: 'images/beat-quest/items/kagayaki.webp', // かがやき石
  papas: 'images/beat-quest/items/papas.webp', // パパス杉の丸太
  gold: 'images/beat-quest/items/gold.webp', // 金のかたまり
  silver: 'images/beat-quest/items/silver.webp', // 銀のかたまり
  diamond: 'images/beat-quest/items/diamond.webp', // ダイヤモンド
  emerald: 'images/beat-quest/items/emerald.webp', // エメラルド
  orgel: 'images/beat-quest/items/orgel.webp', // オルゴール
  chikuonki: 'images/beat-quest/items/chikuonki.webp', // ちくおんき
  // 育てる物
  kakusei: 'images/beat-quest/items/kakusei.webp', // 覚醒の実
  uketsugi: 'images/beat-quest/items/uketsugi.webp', // うけつぎ草
  guide: 'images/beat-quest/items/guide.webp', // 博士の導き書
  loupe: 'images/beat-quest/items/loupe.webp', // 博士のルーペ
  hachimaki: 'images/beat-quest/items/hachimaki.webp', // 修行のハチマキ
  misanga: 'images/beat-quest/items/misanga.webp', // 出会いのミサンガ
  omamori: 'images/beat-quest/items/omamori.webp', // 縁結びのお守り
  dango: 'images/beat-quest/items/dango.webp', // モモのキビダンゴ
  juice: 'images/beat-quest/items/juice.webp', // ガロエ印の野菜ジュース
  intelringo: 'images/beat-quest/items/intelringo.webp', // インテリンゴ
  powerfruit: 'images/beat-quest/items/powerfruit.webp', // パワフルーツ
  mindjam: 'images/beat-quest/items/mindjam.webp', // マインドジャム
});
