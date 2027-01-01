// ==================== 全身アイコン・立ち絵 (imgUrl / iconUrl) ====================
// imgUrl: バトル画面の立ち絵。iconUrl: ロースター一覧等で使う全身アイコン。
// 新モンスター追加時は、このセクションに imgUrl/iconUrl を必ず追加すること。
//
// 【画像の置き場所】絵の実体は monster-hero/images/ 以下のPNGファイルで、ここには
// そのパスだけを書く(monster-hero/index.html から見た相対パス)。
//   立ち絵     images/monsters/<名前>.png
//   全身アイコン images/monster-icons/<名前>.png
//   顔アイコン   images/monster-icons/face/<名前>.png
// 以前はここへ base64 で直接埋め込んでいたが、実データより約33%大きくなるうえ、
// 1枚差し替えるだけでこのファイル(4.3MB)を丸ごと落とし直すことになっていたため、
// 2026年8月にPNGファイルへ移した(tools/extract-images.js)。
//
// 【重要】同じ絵を使い回す場合はパスを2回書かず、先に定義した変数を参照すること
// (例: const SUEZO_ICON = SUEZO_IMG;)。同じ絵のファイルを2枚置かないための決まりで、
// 崩れていないかは tools/image-report.js で確認できる。
// パスの綴り間違い・置き忘れは tools/image-asset-check.js が拾う。
const MOCCHI_IMG = "images/monsters/mocchi.png?v=6313d2c2226d";
// 起動の画面で足踏みするモッチー(4コマを横に並べた1枚・index.html の .mhb-walk)。2026-12-06 社長の歩く絵
const MOCCHI_WALK_SHEET = "images/ui/boot-mocchi-walk.webp?v=eed6b8765eab";
const MOCCHI_DYE_MASK = "images/monsters/mocchi-dye-mask.PNG?v=2e735893ce54";
const HAM_IMG = "images/monsters/ham.png?v=106321d09a72";
const TIGER_ROLLBACK_IMG = "images/monsters/tiger.png?v=38f7f50cd68b";
const TIGER_ROLLBACK_ICON = "images/monster-icons/tiger.png?v=4519062c1312";
const TIGER_IMG = "images/monsters/tiger.PNG?v=774d21917ef1";
const TIGER_DYE_MASK = "images/monsters/tiger-dye-mask.PNG?v=ac56746b5791";
const PIXIE_IMG = "images/monsters/pixie.png?v=ecd7433b3190";
const PIXIE_DYE_MASK = "images/monsters/pixie-dye-mask.PNG?v=d96c4ae56d1c";
const MIA_IMG = "images/monsters/mia.PNG?v=a2b1a26f451c";
// ミーアの待機アニメ(翼の羽ばたき)用の切り抜きマスク。本体画像と同じ比率(2:3)で、白い所が見える所。
// 左翼・右翼は境目の継ぎ目が出ないよう少し太らせてあり、本体側は翼を除いた残り
const MIA_WING_LEFT_MASK = "images/monsters/mia-wing-left.png?v=691e69ca7c0c";
const MIA_WING_RIGHT_MASK = "images/monsters/mia-wing-right.png?v=8c9771e0c3f6";
const MIA_WING_BODY_MASK = "images/monsters/mia-wing-body.png?v=478633cf794b";
// ==== 待機アニメのマスク(tools/monster/idle-rig-build.js が書く。手で直さない) ====
const IDLE_GOLEM_ARM_L_MASK = "images/monsters/idle/golem-arm-l.png?v=638331d61615";
const IDLE_GOLEM_ARM_R_MASK = "images/monsters/idle/golem-arm-r.png?v=35881a33b040";
const IDLE_GOLEM_BODY_MASK = "images/monsters/idle/golem-body.png?v=989b36ba8cb5";
const IDLE_TIGER_TAIL_MASK = "images/monsters/idle/tiger-tail.png?v=6dc019bea847";
const IDLE_TIGER_BODY_MASK = "images/monsters/idle/tiger-body.png?v=f13ab91f7985";
const IDLE_HAM_EAR_L_MASK = "images/monsters/idle/ham-ear-l.png?v=e824cbd162de";
const IDLE_HAM_EAR_R_MASK = "images/monsters/idle/ham-ear-r.png?v=b1b0a61c6c94";
const IDLE_HAM_BODY_MASK = "images/monsters/idle/ham-body.png?v=9456a5a70416";
const IDLE_PIXIE_WING_L_MASK = "images/monsters/idle/pixie-wing-l.png?v=825733a32e5b";
const IDLE_PIXIE_WING_R_MASK = "images/monsters/idle/pixie-wing-r.png?v=696a08b674da";
const IDLE_PIXIE_TAIL_MASK = "images/monsters/idle/pixie-tail.png?v=97d36fc218b5";
const IDLE_PIXIE_BODY_MASK = "images/monsters/idle/pixie-body.png?v=0fa45b2a7912";
const IDLE_MIA_WING_L_MASK = "images/monsters/idle/mia-wing-l.png?v=f2465c6a341b";
const IDLE_MIA_WING_R_MASK = "images/monsters/idle/mia-wing-r.png?v=0c92def0fd61";
const IDLE_MIA_BODY_MASK = "images/monsters/idle/mia-body.png?v=b0a31496c22d";
const IDLE_PANDORA_WING_L_MASK = "images/monsters/idle/pandora-wing-l.png?v=0ab419eb6d6c";
const IDLE_PANDORA_WING_R_MASK = "images/monsters/idle/pandora-wing-r.png?v=991ebd8130cf";
const IDLE_PANDORA_TAIL_L_MASK = "images/monsters/idle/pandora-tail-l.png?v=8bcabe9075e7";
const IDLE_PANDORA_TAIL_R_MASK = "images/monsters/idle/pandora-tail-r.png?v=26eba902c248";
const IDLE_PANDORA_BODY_MASK = "images/monsters/idle/pandora-body.png?v=5b2440d7fe51";
const IDLE_OBORO_FLOWER_T_MASK = "images/monsters/idle/oboro-flower-t.png?v=56abad0ca1cc";
const IDLE_OBORO_FLOWER_L_MASK = "images/monsters/idle/oboro-flower-l.png?v=1eeac7b05dbd";
const IDLE_OBORO_FLOWER_R_MASK = "images/monsters/idle/oboro-flower-r.png?v=fb48a6c02d4c";
const IDLE_OBORO_BODY_MASK = "images/monsters/idle/oboro-body.png?v=b223480121b7";
const IDLE_PLANT_FLOWER_T_MASK = "images/monsters/idle/plant-flower-t.png?v=6ad1fcb8b2cc";
const IDLE_PLANT_FLOWER_L_MASK = "images/monsters/idle/plant-flower-l.png?v=96ab23f2bc4e";
const IDLE_PLANT_FLOWER_R_MASK = "images/monsters/idle/plant-flower-r.png?v=4e6daa14b567";
const IDLE_PLANT_BODY_MASK = "images/monsters/idle/plant-body.png?v=0add8bfa9a7b";
const IDLE_ZAN_BLADE_L_MASK = "images/monsters/idle/zan-blade-l.png?v=d988979ee3f3";
const IDLE_ZAN_BLADE_R_MASK = "images/monsters/idle/zan-blade-r.png?v=211c111c42d3";
const IDLE_ZAN_BODY_MASK = "images/monsters/idle/zan-body.png?v=1975513b862d";
const IDLE_MITARASHI_WING_L_MASK = "images/monsters/idle/mitarashi-wing-l.png?v=aaa9f00601e7";
const IDLE_MITARASHI_WING_R_MASK = "images/monsters/idle/mitarashi-wing-r.png?v=56a7346f4d00";
const IDLE_MITARASHI_BODY_MASK = "images/monsters/idle/mitarashi-body.png?v=9f4b15d818c7";
const IDLE_ARK_CROWN_MASK = "images/monsters/idle/ark-crown.png?v=145d71b2169c";
const IDLE_ARK_HALO_MASK = "images/monsters/idle/ark-halo.png?v=7bf9d3ffb71a";
const IDLE_ARK_BODY_MASK = "images/monsters/idle/ark-body.png?v=9fcf6f2e737f";
const IDLE_IBLIS_WING_L_MASK = "images/monsters/idle/iblis-wing-l.png?v=7365c45b6415";
const IDLE_IBLIS_WING_R_MASK = "images/monsters/idle/iblis-wing-r.png?v=5e0c16118a9b";
const IDLE_IBLIS_ORB_MASK = "images/monsters/idle/iblis-orb.png?v=d8a65e3e5bc8";
const IDLE_IBLIS_BODY_MASK = "images/monsters/idle/iblis-body.png?v=ac60a979e7a3";
const IDLE_SNEGUROCHKA_FIN_MASK = "images/monsters/idle/snegurochka-fin.png?v=2afccd8c6480";
const IDLE_SNEGUROCHKA_BODY_MASK = "images/monsters/idle/snegurochka-body.png?v=d0e512471f7b";
const IDLE_UNDINE_FIN_MASK = "images/monsters/idle/undine-fin.png?v=2c6e12c3af55";
const IDLE_UNDINE_BODY_MASK = "images/monsters/idle/undine-body.png?v=3cc4dcdf1aa5";
const IDLE_YAOBIKUNI_FIN_MASK = "images/monsters/idle/yaobikuni-fin.png?v=6cbb59116f5e";
const IDLE_YAOBIKUNI_BODY_MASK = "images/monsters/idle/yaobikuni-body.png?v=9b2bd587b918";
const IDLE_KENSHI_MOCCHI_SWORD_L_MASK = "images/monsters/idle/kenshi-mocchi-sword-l.png?v=f8c00ae74cb6";
const IDLE_KENSHI_MOCCHI_SWORD_R_MASK = "images/monsters/idle/kenshi-mocchi-sword-r.png?v=12c5dc690c0f";
const IDLE_KENSHI_MOCCHI_BODY_MASK = "images/monsters/idle/kenshi-mocchi-body.png?v=a0b84fe94ad6";
const IDLE_YGGDRASIL_LEAF_TOP_MASK = "images/monsters/idle/yggdrasil-leaf-top.png?v=c467be4a9cca";
const IDLE_YGGDRASIL_LEAF_SIDE_MASK = "images/monsters/idle/yggdrasil-leaf-side.png?v=4aa91a581ac5";
const IDLE_YGGDRASIL_BODY_MASK = "images/monsters/idle/yggdrasil-body.png?v=af0d075f168e";
const IDLE_MEL_WHIP_UMBRELLA_MASK = "images/monsters/idle/mel-whip-umbrella.png?v=591894879058";
const IDLE_MEL_WHIP_BODY_MASK = "images/monsters/idle/mel-whip-body.png?v=819b121a5e2d";
const IDLE_GHOST_TAIL_MASK = "images/monsters/idle/ghost-tail.png?v=f9686155b6d3";
const IDLE_GHOST_BODY_MASK = "images/monsters/idle/ghost-body.png?v=a9a4123c0caf";
const IDLE_SPOOKY_TAIL_MASK = "images/monsters/idle/spooky-tail.png?v=9589d97affb5";
const IDLE_SPOOKY_HAT_TIP_MASK = "images/monsters/idle/spooky-hat-tip.png?v=f02d9a623af0";
const IDLE_SPOOKY_BODY_MASK = "images/monsters/idle/spooky-body.png?v=c3cb8ed1d676";
const IDLE_MELODY_TAIL_MASK = "images/monsters/idle/melody-tail.png?v=579615044fc8";
const IDLE_MELODY_BODY_MASK = "images/monsters/idle/melody-body.png?v=3869ff0db58d";
const IDLE_KUROMY_TAIL_MASK = "images/monsters/idle/kuromy-tail.png?v=a02f098899c3";
const IDLE_KUROMY_BODY_MASK = "images/monsters/idle/kuromy-body.png?v=583be302c81f";
const IDLE_ILLUMINE_HAIR_L_MASK = "images/monsters/idle/illumine-hair-l.png?v=42f83fd1c48c";
const IDLE_ILLUMINE_HAIR_R_MASK = "images/monsters/idle/illumine-hair-r.png?v=3422e29ad168";
const IDLE_ILLUMINE_BODY_MASK = "images/monsters/idle/illumine-body.png?v=21237b3cdd06";
const IDLE_DREAMY_BEADS_L_MASK = "images/monsters/idle/dreamy-beads-l.png?v=0eab9c502bfa";
const IDLE_DREAMY_BEADS_R_MASK = "images/monsters/idle/dreamy-beads-r.png?v=b454bc9f0327";
const IDLE_DREAMY_BODY_MASK = "images/monsters/idle/dreamy-body.png?v=6b6215543408";
// ==== 待機アニメのマスク ここまで ====
const PANDORA_IMG = "images/monsters/pandora.PNG?v=f8009b5d2b5e";
const PANDORA_DYE_MASK = "images/monsters/pandora-dye-mask.PNG?v=3bacac1187f6";
// パンドラの箱(タクティクスEX)の間だけ出す、悪魔・天使の姿。起動時には読まない(箱を使うときに先読みする)
const PANDORA_DEVIL_IMG = "images/monsters/pandora-devil.PNG?v=5ce010729f00";
// イベント「鍵の向こう側へ」のお話で、箱のすきまからのぞく影(2026-11-02。立ち絵から作った黒い影の絵)
const PANDORA_SHADOW_IMG = "images/monsters/pandora-shadow.png?v=3883210975c5";
const PANDORA_ANGEL_IMG = "images/monsters/pandora-angel.PNG?v=d3dedf0b3d90";
// 天使・悪魔の姿のマスク(モンヒロバトルとモンサクの技で、染めた子が分かれる時だけ読む)。2つ目は染色の大型アップデート(DYE_V2_OPEN)の分け方
const PANDORA_ANGEL_DYE_MASK = "images/monsters/pandora-angel-dye-mask.PNG?v=44d7669e42d8";
const PANDORA_DEVIL_DYE_MASK = "images/monsters/pandora-devil-dye-mask.PNG?v=0ea01c782175";
const PANDORA_ANGEL_DYE_V2_MASK = "images/monsters/dye2/pandora-angel.PNG?v=3b2c8bfb67fd";
const PANDORA_DEVIL_DYE_V2_MASK = "images/monsters/dye2/pandora-devil.PNG?v=6a670674b497";
const SUEZO_IMG = "images/monsters/suezo.png?v=979846ef01a1";
const SUEZO_DYE_MASK = "images/monsters/suezo-dye-mask.PNG?v=ce9b0ee85836";
// 染色の大型アップデート(印 DYE_V2_OPEN・data/ally-monsters.js)のマスク。印が切のあいだは使わない(端末に読ませない)
const DYE_V2_MASKS = Object.freeze({
  Dreamy: "images/monsters/dye2/dreamy.PNG?v=5de86e0241a2",
  Eiki: "images/monsters/dye2/eiki.PNG?v=1e72a3b76556",
  Iblis: "images/monsters/dye2/iblis.PNG?v=b82113c40ae5",
  Illumine: "images/monsters/dye2/illumine.PNG?v=00c354691f5c",
  KenshiMocchi: "images/monsters/dye2/kenshi-mocchi.PNG?v=d3db76ca37c7",
  Mia: "images/monsters/dye2/mia.PNG?v=20ddc7e5facb",
  Mocchi: "images/monsters/dye2/mocchi.PNG?v=b2612e38dcb8",
  Oboro: "images/monsters/dye2/oboro.PNG?v=0038b94e33a5",
  Pandora: "images/monsters/dye2/pandora.PNG?v=b49b8476fcd7",
  Pixie: "images/monsters/dye2/pixie.PNG?v=47b195a91197",
  Snegurochka: "images/monsters/dye2/snegurochka.PNG?v=cbd378770a8b",
  Suezo: "images/monsters/dye2/suezo.PNG?v=ceb2f0466b30",
  Plant: "images/monsters/dye2/plant.PNG?v=46d1e9bef128",
  Ark: "images/monsters/dye2/ark.PNG?v=bbeebc308d6b",
  Mitarashi: "images/monsters/dye2/mitarashi.PNG?v=fb288934e9f3",
  Yaobikuni: "images/monsters/dye2/yaobikuni.PNG?v=41386d949a0f",
  Undine: "images/monsters/dye2/undine.PNG?v=24e570420f5a",
  Tiger: "images/monsters/dye2/tiger.PNG?v=95dd4b82d099",
  Ham: "images/monsters/dye2/ham.PNG?v=e94a0ce031cc",
  Golem: "images/monsters/dye2/golem.PNG?v=1d059fd00848",
  Zan: "images/monsters/dye2/zan.PNG?v=c65c8a0be803",
  MelWhip: "images/monsters/dye2/mel-whip.PNG?v=cc60f56a7b73",
  Yggdrasil: "images/monsters/dye2/yggdrasil.PNG?v=8652beb9bfc7",
});
const GOLEM_IMG = "images/monsters/golem.png?v=01ae04d1dd48";
const GOLEM_DYE_MASK = "images/monsters/golem-dye-mask.PNG?v=b6b1cf1c4bf0";
const MONOL_IMG = "images/monsters/monol.png?v=64e141b7fbb1";
const OBORO_IMG = "images/monsters/oboro.png?v=b9f9b77e528d";
const PLANT_IMG = "images/monsters/plant.PNG?v=398cacbadab3";
const PLANT_DYE_MASK = "images/monsters/plant-dye-mask.PNG?v=cad1fda53cf2";
const ZAN_IMG = "images/monsters/zan.png?v=0f19757037c8";
const MITARASHI_IMG = "images/monsters/mitarashi.png?v=b9c0850e77ce";
const FLORIEL_IMG = "images/monsters/floriel.png?v=4f3703dce210";
// フロリエルは絵が2枚(2026-12-19 社長の決め): 変身後 = 花束を持つ戦う姿(FLORIEL_IMG・図鑑・バトル・一覧)/ 変身前 = 花の輪の小動物(FLORIEL_BASE_IMG)。
// どちらも設定資料の採用絵(monster-hero/images/xmas-special-2026/bouquet.webp・flowers.webp)を正方形の透明な台に置いて縮めただけ
const FLORIEL_BASE_IMG = "images/monsters/floriel-base.png?v=44e6a35163fb";
const FLORIEL_ICON = FLORIEL_BASE_IMG;
const FLORIEL_BASE_DYE_MASK = "images/monsters/floriel-base-dye-mask.PNG?v=5ffd10cc4d01";
const FLORIEL_DYE_MASK = "images/monsters/floriel-dye-mask.PNG?v=a9ae4e879f70";
const ARK_IMG = "images/monsters/ark.png?v=9a5e31f55809";
const IBLIS_IMG = "images/monsters/iblis.png?v=c3ce989b339d";
const SNEGUROCHKA_IMG = "images/monsters/snegurochka.png?v=9843be5ed231";
// 2026年8月に追加した人魚2体。いただいた立ち絵をそのまま使い、丸いアイコンでの見え方は
// 画像を作り直さず MARKET_PROFILE_ICON_STYLES の scale/x/y で寄せている
const UNDINE_IMG = "images/monsters/undine.PNG?v=bf5593ae061a";
const UNDINE_DYE_MASK = "images/monsters/undine-dye-mask.PNG?v=6c4f4f4c6f53";
const YAOBIKUNI_IMG = "images/monsters/yaobikuni.PNG?v=e23821f9d695";
const YAOBIKUNI_DYE_MASK = "images/monsters/yaobikuni-dye-mask2.PNG?v=c4c739ed5b60";
// 2026年8月に追加準備中のレア「エイキ」(ザン×？？？)。正式実装まではデバッグ専用。
// 染色マスクは承認済みマスクの範囲そのままで、色だけリポジトリ仕様(赤=①/緑=②/青=③)へ
// 置き換えたもの(tools/image/convert-dye-mask.js)。形は1画素も描き直していない
const EIKI_IMG = "images/monsters/eiki.png?v=0105e40f8d1a";
const EIKI_DYE_MASK = "images/monsters/eiki-dye-mask.PNG?v=ac9437c67580";
// 2026年9月に追加準備中のレア「剣士モッチー」(モッチー×？？？)。正式実装まではデバッグ専用。
// 染色は5部位で、承認済みマスクの色分けがそのままリポジトリ仕様に合っている
// (赤=①肌 / 緑=②コート・ブーツ / 青=③髪 / 黄=④左手の剣 / マゼンタ=⑤右手の剣)。
// 配信しているPNGは、その承認済みマスクを本番と同じ判定(_exactDyeMaskRegion)で読み直し、
// 純色へそろえただけのもの(node tools/image/convert-dye-mask.js --snap)。
// どの画素がどの染色になるかは1画素も変わらず、色数が減ったぶん953KB→37KBになっている。
// 描き直していない原本は tools/art-sources/dye-masks/kenshi-mocchi-dye-mask.PNG に置いてある
const KENSHI_MOCCHI_IMG = "images/monsters/kenshi-mocchi.png?v=63509132e701";
const KENSHI_MOCCHI_DYE_MASK = "images/monsters/kenshi-mocchi-dye-mask.PNG?v=25a6a1282265";
// 2026年9月に近日公開予定として絵だけ先に入れた2体(2026-09-28)。能力値・技はまだ決まっていないので
// ALL_PLAYER_MONSTERS には入れていない。マーケットとビートP交換所には近日公開(available:false)で並ぶ。
//   ユグドラシル … 新しい血統(ユグドラシル×ユグドラシル)
//   メルホイップ … ユグドラシル×？？？のレア
// 染色マスクは、いただいた3色マスクを立ち絵と同じ座標へ合わせて純色へそろえたもの
// (赤=① / 緑=② / 青=③。原本は tools/art-sources/dye-masks/ に置いてある)
const YGGDRASIL_IMG = "images/monsters/yggdrasil.png?v=8dddbfc4328f";
const YGGDRASIL_DYE_MASK = "images/monsters/yggdrasil-dye-mask.PNG?v=296998e6622f";
const MEL_WHIP_IMG = "images/monsters/mel-whip.png?v=629452e35b02";
const MEL_WHIP_DYE_MASK = "images/monsters/mel-whip-dye-mask.PNG?v=b7353a79a018";
// ゴースト(2026-10-05・新しい血統ゴーストの純血)。染色マスクは、いただいた3色の見本で部位を決め、
// 塗る範囲は絵の色のかたまりで決めたもの(tools/image/finish-dye-mask-components.js ghost)
const GHOST_IMG = "images/monsters/ghost.png?v=a8ded23fd634";
const GHOST_DYE_MASK = "images/monsters/ghost-dye-mask.PNG?v=253996bd5187";
// スプーキー(2026-10-05・ゴースト×？？？のレア)。染色マスクは5部位(①帽子・服 / ②手・しっぽ / ③かぼちゃの顔 /
// ④帽子のリボン・胸元の飾り / ⑤しっぽの先の枝)。ゴーストと同じ道具で作った(tools/image/finish-dye-mask-components.js spooky)
const SPOOKY_IMG = "images/monsters/spooky.png?v=cc8ebc4b6425";
const SPOOKY_DYE_MASK = "images/monsters/spooky-dye-mask.PNG?v=e981a71afc3c";
// メロディー(2026-10-07・案の段階・ユグドラシル×？？？)。染色マスクは5部位(①傘・象の頭と尻尾の毛 / ②帽子(頭巾)と襟 /
// ③白い所(顔・体・傘の羊の顔・フリル・象の爪) / ④象の体・リボン / ⑤象の耳の内側)。原本は tools/art-sources/dye-masks/melody-dye-mask-received.png
const MELODY_IMG = "images/monsters/melody.png?v=fe4dca0cce33";
const MELODY_DYE_MASK = "images/monsters/melody-dye-mask.PNG?v=54d7600776ef";
// クロミー(2026-10-07・案の段階・ユグドラシル×？？？)。染色マスクは5部位(①傘のピンク・どくろ・玉とリボン / ②傘のフリル /
// ③黒い帽子(頭巾・耳・ケープ・しっぽ) / ④乗っている子の白い所 / ⑤下の生き物の濃い紫)。原本は tools/art-sources/dye-masks/kuromy-dye-mask-received.png
const KUROMY_IMG = "images/monsters/kuromy.png?v=02bdee0dc9f6";
const KUROMY_DYE_MASK = "images/monsters/kuromy-dye-mask.PNG?v=7e06f8e564b2";
// イルミネ・ドリーミィ(2026-10-22・案の段階・イルミネ×イルミネ / イルミネ×ニャー)。
// 元絵は tools/art-sources/new-monsters-2026-10-22/。透明な余白を切って高さ916pxへ縮め、256色へ減色(グラデーションの段が出ないよう誤差拡散)
const ILLUMINE_IMG = "images/monsters/illumine.png?v=856c3192a848";
const ILLUMINE_DYE_MASK = "images/monsters/illumine-dye-mask.PNG?v=ecdc51013525";
const DREAMY_DYE_MASK = "images/monsters/dreamy-dye-mask.PNG?v=c6419eaba43c";
const DREAMY_IMG = "images/monsters/dreamy.png?v=14e1f738cec9";
// 新しい16種(2026-10-24・まだ味方には入れていない)。ファイル名はカードの種族名(data/card-battle-cards.js の species)。
// 元絵は tools/art-sources/new-monsters-2026-10-24/。透明な余白を切って高さ916pxへ縮め、256色へ減色。
// ケンタウロスは背景に散ったごく薄い光の画素(不透明度64未満)を消してから取り込んだ
// キュービ・オリヒメ(2026-10-27・案の段階)。元絵は tools/art-sources/kyubi-orihime-2026-10-27/。高さ916px・256色(sharp)
const KYUBI_IMG = "images/monsters/kyubi.png?v=f3711a72a817";
const KYUBI_DYE_MASK = "images/monsters/kyubi-dye-mask.PNG?v=fc6210422555";
const ORIHIME_DYE_MASK = "images/monsters/orihime-dye-mask.PNG?v=5868e56697c0";
const ORIHIME_IMG = "images/monsters/orihime.png?v=86ff26c44dcb";
const MF_DINO_IMG = "images/monsters/dino.png?v=ac797293f479";
const MF_GALI_IMG = "images/monsters/gali.png?v=802cb6ce6f64";
const MF_NAGA_IMG = "images/monsters/naga.png?v=07114a6c8886";
const MF_DRAGON_IMG = "images/monsters/dragon.png?v=3c00722a5a78";
const MF_HENGER_IMG = "images/monsters/henger.png?v=87f6df286ad0";
const MF_DURAHAN_IMG = "images/monsters/durahan.png?v=9cbb4a00954c";
const MF_ARROWHEAD_IMG = "images/monsters/arrowhead.png?v=64f1d371ad4d";
const MF_ZILLA_IMG = "images/monsters/zilla.png?v=1d39343cc42d";
const MF_PHOENIX_IMG = "images/monsters/phoenix.png?v=c9a5b27b642f";
const MF_JOKER_IMG = "images/monsters/joker.png?v=6b89ffd17807";
const MF_JELL_IMG = "images/monsters/jell.png?v=7d1a439b82e5";
const MF_MEW_IMG = "images/monsters/mew.png?v=ade472351a21";
const MF_METALNER_IMG = "images/monsters/metalner.png?v=a975f4a4dee2";
const MF_WORM_IMG = "images/monsters/worm.png?v=ea6dcafd645b";
const MF_CENTAUR_IMG = "images/monsters/centaur.png?v=55e31863fe99";
const MF_COLORPANDORA_IMG = "images/monsters/colorpandora.png?v=9deee820503c";
// 混血モンスター(2026-10-24・まだ味方には入れていない)。MFバトルカードの混血15体(C-051〜C-065。C-060C は作らない)。
// ファイル名はカード番号(カード部と決めた)。元絵は tools/art-sources/hybrid-2026-10-24/。余白を切って高さ916px・256色。
// カードの対戦画面は HYBRID_MONSTER_IMGS だけを読む(番号 → 絵)。届いた分から足す
const HYBRID_C051_IMG = "images/monsters/c051.png?v=c0a0df62c4f7";
const HYBRID_C052_IMG = "images/monsters/c052.png?v=ef445601b28a";
const HYBRID_C053_IMG = "images/monsters/c053.png?v=ffa75a7fabaa";
const HYBRID_C054_IMG = "images/monsters/c054.png?v=94f20e8b1d54";
const HYBRID_C055_IMG = "images/monsters/c055.png?v=ce688625bfa6";
const HYBRID_C056_IMG = "images/monsters/c056.png?v=56ec6e0a965c";
const HYBRID_C057_IMG = "images/monsters/c057.png?v=7ab1f75096ae";
const HYBRID_C058_IMG = "images/monsters/c058.png?v=596afc1e78b0";
const HYBRID_C059_IMG = "images/monsters/c059.png?v=1964b2187f85";
const HYBRID_C060_IMG = "images/monsters/c060.png?v=6c8364b880c5";
const HYBRID_C061_IMG = "images/monsters/c061.png?v=4e015080a484";
const HYBRID_C062_IMG = "images/monsters/c062.png?v=090cdd583324";
const HYBRID_C063_IMG = "images/monsters/c063.png?v=97693bd14c3a";
const HYBRID_C064_IMG = "images/monsters/c064.png?v=7e039c580e69";
const HYBRID_C065_IMG = "images/monsters/c065.png?v=651de4a99a0b";
// ピンクグジラ(2026-10-30 社長「ピンクグジラ実装」)。元絵の黒い背景(透明)の散った点を消し、余白を切って高さ916px・256色
const HYBRID_C068_IMG = "images/monsters/c068.png?v=e734038101df";
// 派生モンスター20体(2026-10-25 社長から。C-010〜C-019 の一部。名前は本編の図鑑の名前)
const HYBRID_C010_IMG = "images/monsters/c010.png?v=e53142331a97";
const HYBRID_C012_IMG = "images/monsters/c012.png?v=38661b85c0b6";
const HYBRID_C013_IMG = "images/monsters/c013.png?v=fca923cd46e8";
const HYBRID_C015_IMG = "images/monsters/c015.png?v=8a8916e3668f";
const HYBRID_C016_IMG = "images/monsters/c016.png?v=197d7b651aea";
const HYBRID_C017_IMG = "images/monsters/c017.png?v=13408279524c";
const HYBRID_C018_IMG = "images/monsters/c018.png?v=47a9f8c64bb3";
const HYBRID_C019_IMG = "images/monsters/c019.png?v=2ca0d628318e";
const HYBRID_C033_IMG = "images/monsters/c033.png?v=6640e061ae35";
const HYBRID_C034_IMG = "images/monsters/c034.png?v=994f5cc54350";
const HYBRID_C035_IMG = "images/monsters/c035.png?v=eb9c14059560";
const HYBRID_C036_IMG = "images/monsters/c036.png?v=d592da5899f7";
const HYBRID_C038_IMG = "images/monsters/c038.png?v=8819b3a3dcdd";
const HYBRID_C039_IMG = "images/monsters/c039.png?v=9dfd1759dd1a";
const HYBRID_C040_IMG = "images/monsters/c040.png?v=143432d34282";
const HYBRID_C041_IMG = "images/monsters/c041.png?v=1ca881589d31";
const HYBRID_C042_IMG = "images/monsters/c042.png?v=e5a483c55e02";
const HYBRID_C020_IMG = "images/monsters/c020.png?v=81b9fd3f3ec0";
const HYBRID_C043_IMG = "images/monsters/c043.png?v=71b585e27dc5";
const HYBRID_C045_IMG = "images/monsters/c045.png?v=86b2b98d136d";
// 2026-10-26 社長から届いた5体(案の子・図鑑の「未実装」に並ぶ)。元絵は tools/art-sources/<名前>-2026-10-26/。
// MFバトルカードの画面にはまだつながない(社長に聞いてから HYBRID_MONSTER_IMGS へ足す)
const HYBRID_C011_IMG = "images/monsters/c011.png?v=44e731f843ea";
const HYBRID_C032_IMG = "images/monsters/c032.png?v=5b63d78632ff";
const HYBRID_C014_IMG = "images/monsters/c014.png?v=dde0b6c82d78";
const HYBRID_C037_IMG = "images/monsters/c037.png?v=8479c3319aac";
const HYBRID_C044_IMG = "images/monsters/c044.png?v=997468609578";
// MFバトルカードのパック(第1〜8弾)の絵(2026-10-31 社長「バトルカードのパック作ったから差し替えて」)。tools/card/card-pack-art-build.js が作る
//   full … 袋の全体(パックを開ける画面など大きく出す所) / thumb … 真ん中(モンスターと「第◯弾」の字)を同じ縦横比で切り出したもの(マーケットの一覧など小さく出す所)
const CARD_PACK_ART_IMGS = Object.freeze({
  p1: Object.freeze({ full: "images/card-battle/packs/p1.webp?v=eab09ef310d5", thumb: "images/card-battle/packs/p1-thumb.webp?v=e6f493026325" }),
  p2: Object.freeze({ full: "images/card-battle/packs/p2.webp?v=a685bcbf390a", thumb: "images/card-battle/packs/p2-thumb.webp?v=8418a296e312" }),
  p3: Object.freeze({ full: "images/card-battle/packs/p3.webp?v=eff76a7dcb2a", thumb: "images/card-battle/packs/p3-thumb.webp?v=b5c930629574" }),
  p4: Object.freeze({ full: "images/card-battle/packs/p4.webp?v=a73fd2a05058", thumb: "images/card-battle/packs/p4-thumb.webp?v=6e685ffdb370" }),
  p5: Object.freeze({ full: "images/card-battle/packs/p5.webp?v=2548b7e299b5", thumb: "images/card-battle/packs/p5-thumb.webp?v=ab2f8539674c" }),
  p6: Object.freeze({ full: "images/card-battle/packs/p6.webp?v=a39cb36712e9", thumb: "images/card-battle/packs/p6-thumb.webp?v=3a7b7941c6b1" }),
  p7: Object.freeze({ full: "images/card-battle/packs/p7.webp?v=70e172f70b48", thumb: "images/card-battle/packs/p7-thumb.webp?v=7240baa2f783" }),
  p8: Object.freeze({ full: "images/card-battle/packs/p8.webp?v=a9f1a993b777", thumb: "images/card-battle/packs/p8-thumb.webp?v=7f03ed9e117b" }),
});
const HYBRID_MONSTER_IMGS = Object.freeze({
  'C-010': HYBRID_C010_IMG,
  'C-012': HYBRID_C012_IMG,
  'C-013': HYBRID_C013_IMG,
  'C-015': HYBRID_C015_IMG,
  'C-016': HYBRID_C016_IMG,
  'C-017': HYBRID_C017_IMG,
  'C-018': HYBRID_C018_IMG,
  'C-019': HYBRID_C019_IMG,
  'C-033': HYBRID_C033_IMG,
  'C-034': HYBRID_C034_IMG,
  'C-035': HYBRID_C035_IMG,
  'C-036': HYBRID_C036_IMG,
  'C-038': HYBRID_C038_IMG,
  'C-039': HYBRID_C039_IMG,
  'C-040': HYBRID_C040_IMG,
  'C-041': HYBRID_C041_IMG,
  'C-042': HYBRID_C042_IMG,
  'C-020': HYBRID_C020_IMG,
  // 図鑑だけにしていた5体(2026-10-27 立ち絵がそろったのでパックへ。社長「絵がある子は入れる」)
  'C-011': HYBRID_C011_IMG, 'C-014': HYBRID_C014_IMG, 'C-032': HYBRID_C032_IMG, 'C-037': HYBRID_C037_IMG, 'C-044': HYBRID_C044_IMG,
  'C-043': HYBRID_C043_IMG,
  'C-045': HYBRID_C045_IMG,
  'C-051': HYBRID_C051_IMG,
  'C-052': HYBRID_C052_IMG,
  'C-053': HYBRID_C053_IMG,
  'C-054': HYBRID_C054_IMG,
  'C-055': HYBRID_C055_IMG,
  'C-056': HYBRID_C056_IMG,
  'C-057': HYBRID_C057_IMG,
  'C-058': HYBRID_C058_IMG,
  'C-059': HYBRID_C059_IMG,
  'C-060': HYBRID_C060_IMG,
  'C-061': HYBRID_C061_IMG,
  'C-062': HYBRID_C062_IMG,
  'C-063': HYBRID_C063_IMG,
  'C-064': HYBRID_C064_IMG,
  'C-065': HYBRID_C065_IMG,
  // 剣士モッチー(2026-10-26 パックに追加)。立ち絵はゲームのモンスターのもの(KENSHI_MOCCHI_IMG)。キラ・別絵キラも同じ
  'C-066': KENSHI_MOCCHI_IMG, 'C-066S': KENSHI_MOCCHI_IMG, 'C-066V': KENSHI_MOCCHI_IMG,
  // パンドラ(2026-10-26 パックに追加)。立ち絵はゲームのモンスターのもの(PANDORA_IMG)。キラ・別絵キラも同じ
  'C-067': PANDORA_IMG, 'C-067S': PANDORA_IMG, 'C-067V': PANDORA_IMG,
  'C-208': OBORO_IMG, 'C-208S': OBORO_IMG, 'C-208V': OBORO_IMG,
  // ピンクグジラ(2026-10-30)。キラ・別絵キラも同じ立ち絵
  'C-068': HYBRID_C068_IMG, 'C-068S': HYBRID_C068_IMG, 'C-068V': HYBRID_C068_IMG,
  // ミーア・スプーキー(2026-11-04 第8弾に追加)。立ち絵はゲームのモンスターのもの。キラ・別絵キラも同じ
  'C-069': MIA_IMG, 'C-069S': MIA_IMG, 'C-069V': MIA_IMG,
  'C-070': SPOOKY_IMG, 'C-070S': SPOOKY_IMG, 'C-070V': SPOOKY_IMG,
  // キュービ種の混血オリヒメ(番号 C-951・カードの絵は C-K02。メイン キュービ・サブ ？？？。2026-11-04 新血統キュービ)。本編の立ち絵をそのまま使う
  'C-951': ORIHIME_IMG, 'C-951S': ORIHIME_IMG, 'C-951V': ORIHIME_IMG, // キラ・別絵キラ(2026-11-05)も同じ立ち絵
  // ウンディーネ種の混血スネグーラチカ(番号 C-952・カードの絵は C-U02。メイン ウンディーネ。2026-11-11)。本編の立ち絵をそのまま使う(オリヒメと同じ)。キラ・別絵キラも同じ
  'C-952': SNEGUROCHKA_IMG, 'C-952S': SNEGUROCHKA_IMG, 'C-952V': SNEGUROCHKA_IMG,
});

const MOCCHI_ICON = MOCCHI_IMG;
const HAM_ICON = HAM_IMG;
const TIGER_ICON = TIGER_IMG;
const PIXIE_ICON = PIXIE_IMG;
const MIA_ICON = MIA_IMG;
const PANDORA_ICON = PANDORA_IMG;
const SUEZO_ICON = SUEZO_IMG;
const GOLEM_ICON = GOLEM_IMG;
const MONOL_ICON = "images/monster-icons/monol.png?v=849c58f7025b";
const OBORO_ICON = "images/monster-icons/oboro.png?v=3a736ad4ffae";
const PLANT_ICON = PLANT_IMG;
const ZAN_ICON = ZAN_IMG;
const MITARASHI_ICON = MITARASHI_IMG;
const ARK_ICON = ARK_IMG;
const IBLIS_ICON = IBLIS_IMG;
const SNEGUROCHKA_ICON = SNEGUROCHKA_IMG;
const UNDINE_ICON = UNDINE_IMG;
const YAOBIKUNI_ICON = YAOBIKUNI_IMG;
const EIKI_ICON = EIKI_IMG;
const KENSHI_MOCCHI_ICON = KENSHI_MOCCHI_IMG;

// ==================== 顔アイコン (faceIconUrl) ====================
// プロフィールアイコン選択画面・ロースター詳細等で使う顔クロップ画像。
// 新モンスター追加時は、このセクションに faceIconUrl を必ず追加すること
// (data/breeder.js 側には置かない。ally-monsters.js より後に読み込まれるため、
// faceIconUrl として参照すると load-order エラーになる)。
// 顔アイコンは 256x256。立ち絵から顔の範囲を切り出して作る(tools/make-face-icons.js に
// モンスターごとの切り出し範囲を実測値で持たせてある。範囲を直したら再実行すれば作り直せる)。
// ライガー・モノリス・オボロゲソウ・ザンのように元絵が顔中心の構図で、全身アイコンを
// そのまま顔アイコンとして使えるモンスターだけ、base64 を重複させず変数参照にしている。
const MOCCHI_FACE_ICON = "images/monster-icons/face/mocchi.png?v=96be4cbc1468";
const HAM_FACE_ICON = "images/monster-icons/face/ham.png?v=fbe8e4f70214";
const TIGER_FACE_ICON = "images/monster-icons/face/tiger.png?v=1557ff181186";
const PIXIE_FACE_ICON = "images/monster-icons/face/pixie.png?v=d33b92e39fa0";
const MIA_FACE_ICON = "images/monster-icons/face/mia.png?v=35b65c9e07c6";
const PANDORA_FACE_ICON = "images/monster-icons/face/pandora.png?v=2f1277f1d3bb";
// イベント「パンドラとふたつの翼」第7話で、悪魔・天使のパンドラが話すときの顔(2026-11-08。今の顔と同じ寄り方で立ち絵から切り抜き)
const PANDORA_DEVIL_FACE_ICON = "images/monster-icons/face/pandora-devil.png?v=7fe2b50d9912";
const PANDORA_ANGEL_FACE_ICON = "images/monster-icons/face/pandora-angel.png?v=4b62f08ab824";
const SUEZO_FACE_ICON = "images/monster-icons/face/suezo.png?v=696938ca7d63";
const GOLEM_FACE_ICON = "images/monster-icons/face/golem.png?v=0ec47406fdeb";
const MONOL_FACE_ICON = MONOL_ICON;
const OBORO_FACE_ICON = OBORO_ICON;
const PLANT_FACE_ICON = "images/monster-icons/face/plant.png?v=b79e75dedc41";
const YGGDRASIL_ICON = YGGDRASIL_IMG;
const MEL_WHIP_ICON = MEL_WHIP_IMG;
const GHOST_ICON = GHOST_IMG;
const SPOOKY_ICON = SPOOKY_IMG;
const MELODY_ICON = MELODY_IMG;
const KUROMY_ICON = KUROMY_IMG;
const ILLUMINE_ICON = ILLUMINE_IMG;
const DREAMY_ICON = DREAMY_IMG;
const ZAN_FACE_ICON = "images/monster-icons/face/zan.png?v=b4a2ad9cdd58";
const MITARASHI_FACE_ICON = "images/monster-icons/face/mitarashi.png?v=36f1cf509e8e";
const ARK_FACE_ICON = "images/monster-icons/face/ark.png?v=716062008163";
const IBLIS_FACE_ICON = "images/monster-icons/face/iblis.png?v=bdd570ce943a";
const SNEGUROCHKA_FACE_ICON = "images/monster-icons/face/snegurochka.png?v=31dc864654c1";
// 顔クロップ画像は作らず、立ち絵をそのまま使う(表示側で寄せる方針)
const UNDINE_FACE_ICON = "images/monster-icons/face/undine.png?v=fe1ba930173b";
const YAOBIKUNI_FACE_ICON = "images/monster-icons/face/yaobikuni.png?v=32838d8bdd5a";
// 立ち絵から切り出した顔クロップ(tools/image/make-face-icons.js)
const EIKI_FACE_ICON = "images/monster-icons/face/eiki.png?v=9605be0feb75";
const KENSHI_MOCCHI_FACE_ICON = "images/monster-icons/face/kenshi-mocchi.png?v=fed887e4c278";
const YGGDRASIL_FACE_ICON = "images/monster-icons/face/yggdrasil.png?v=32b08d1fc0cd";
const MEL_WHIP_FACE_ICON = "images/monster-icons/face/mel-whip.png?v=a4f626c0fde8";
const GHOST_FACE_ICON = "images/monster-icons/face/ghost.png?v=fdbc8d32d2cd";
const SPOOKY_FACE_ICON = "images/monster-icons/face/spooky.png?v=2c047a771ffe";
const MELODY_FACE_ICON = "images/monster-icons/face/melody.png?v=95bbe06158e4";
const KUROMY_FACE_ICON = "images/monster-icons/face/kuromy.png?v=29d41f754746";
// イルミネ・ドリーミィ(2026-10-22・案の段階)。顔アイコンは社長が選んだ案(範囲は tools/image/make-face-icons.js の FACE_BOXES)
const ILLUMINE_FACE_ICON = "images/monster-icons/face/illumine.png?v=68f84dc1972f";
const DREAMY_FACE_ICON = "images/monster-icons/face/dreamy.png?v=ff318780a036";
// 新しい16種(2026-10-24)。社長が A〜D の4案から選んだもの。範囲は tools/image/make-face-icons.js の FACE_BOXES
const MF_DINO_FACE_ICON = "images/monster-icons/face/dino.png?v=49ae7bf49bd7";
const MF_NAGA_FACE_ICON = "images/monster-icons/face/naga.png?v=3e34d760941f";
const MF_HENGER_FACE_ICON = "images/monster-icons/face/henger.png?v=0485ba6e277c";
const MF_ARROWHEAD_FACE_ICON = "images/monster-icons/face/arrowhead.png?v=92e7ed5fa2c1";
const MF_ZILLA_FACE_ICON = "images/monster-icons/face/zilla.png?v=baa8882d641e";
const MF_JOKER_FACE_ICON = "images/monster-icons/face/joker.png?v=44f6f8edaccc";
const MF_JELL_FACE_ICON = "images/monster-icons/face/jell.png?v=f775b1f7a7c9";
const MF_MEW_FACE_ICON = "images/monster-icons/face/mew.png?v=8c5f6a06b720";
const MF_METALNER_FACE_ICON = "images/monster-icons/face/metalner.png?v=ac30798baf9a";
const MF_CENTAUR_FACE_ICON = "images/monster-icons/face/centaur.png?v=90c8aff29500";
const MF_COLORPANDORA_FACE_ICON = "images/monster-icons/face/colorpandora.png?v=5b510b687438";
const MF_GALI_FACE_ICON = "images/monster-icons/face/gali.png?v=a793d773b628";
const MF_DRAGON_FACE_ICON = "images/monster-icons/face/dragon.png?v=411efc44bf8a";
const MF_DURAHAN_FACE_ICON = "images/monster-icons/face/durahan.png?v=475b35a2e468";
const MF_PHOENIX_FACE_ICON = "images/monster-icons/face/phoenix.png?v=7e70faa2de7a";
const MF_WORM_FACE_ICON = "images/monster-icons/face/worm.png?v=2edd20512375";
// 混血モンスター(2026-10-24)。社長が A〜D から選んだ案。範囲は tools/image/make-face-icons.js の FACE_BOXES
const HYBRID_C051_FACE_ICON = "images/monster-icons/face/c051.png?v=4853c5670318";
const HYBRID_C052_FACE_ICON = "images/monster-icons/face/c052.png?v=6b18c1fd8234";
const HYBRID_C053_FACE_ICON = "images/monster-icons/face/c053.png?v=b662c2469e1b";
const HYBRID_C054_FACE_ICON = "images/monster-icons/face/c054.png?v=3963d6c624b6";
const HYBRID_C056_FACE_ICON = "images/monster-icons/face/c056.png?v=ed4aac02295a";
const HYBRID_C057_FACE_ICON = "images/monster-icons/face/c057.png?v=13230681ef1d";
const HYBRID_C058_FACE_ICON = "images/monster-icons/face/c058.png?v=3bfcaaa0ceaf";
const HYBRID_C059_FACE_ICON = "images/monster-icons/face/c059.png?v=106d33ba40e0";
const HYBRID_C060_FACE_ICON = "images/monster-icons/face/c060.png?v=7b1d704aac06";
const HYBRID_C061_FACE_ICON = "images/monster-icons/face/c061.png?v=920ea9e836ad";
const HYBRID_C062_FACE_ICON = "images/monster-icons/face/c062.png?v=07f17eb1dfee";
const HYBRID_C055_FACE_ICON = "images/monster-icons/face/c055.png?v=a71918e0b84b";
const HYBRID_C063_FACE_ICON = "images/monster-icons/face/c063.png?v=c15a3b0c53cf";
const HYBRID_C064_FACE_ICON = "images/monster-icons/face/c064.png?v=59768761cc69";
const HYBRID_C065_FACE_ICON = "images/monster-icons/face/c065.png?v=c0a6301e2c2a";
const HYBRID_C068_FACE_ICON = "images/monster-icons/face/c068.png?v=28540c759b9f";
// 派生モンスター8体(2026-10-25)。社長が A〜D から選んだ案(位置の直しつき)
const HYBRID_C010_FACE_ICON = "images/monster-icons/face/c010.png?v=42dbe96e69c5";
const HYBRID_C012_FACE_ICON = "images/monster-icons/face/c012.png?v=5722ee95967f";
const HYBRID_C013_FACE_ICON = "images/monster-icons/face/c013.png?v=02afe2e9ef57";
const HYBRID_C015_FACE_ICON = "images/monster-icons/face/c015.png?v=0eddb061d2fd";
const HYBRID_C016_FACE_ICON = "images/monster-icons/face/c016.png?v=c58049c89c0a";
const HYBRID_C017_FACE_ICON = "images/monster-icons/face/c017.png?v=d1de20f8a221";
const HYBRID_C018_FACE_ICON = "images/monster-icons/face/c018.png?v=12c34f21808e";
const HYBRID_C019_FACE_ICON = "images/monster-icons/face/c019.png?v=acd3ad2ca397";
const HYBRID_C033_FACE_ICON = "images/monster-icons/face/c033.png?v=20db388e2920";
const HYBRID_C034_FACE_ICON = "images/monster-icons/face/c034.png?v=ec1be7dcb7a6";
const HYBRID_C035_FACE_ICON = "images/monster-icons/face/c035.png?v=895f6b37c7db";
const HYBRID_C036_FACE_ICON = "images/monster-icons/face/c036.png?v=cb3c4f4a19a6";
const HYBRID_C038_FACE_ICON = "images/monster-icons/face/c038.png?v=4eaeb9ce0c27";
const HYBRID_C039_FACE_ICON = "images/monster-icons/face/c039.png?v=a42c3f14dd98";
const HYBRID_C040_FACE_ICON = "images/monster-icons/face/c040.png?v=c09a8d93ef8e";
const HYBRID_C041_FACE_ICON = "images/monster-icons/face/c041.png?v=e5b9e37dddf1";
const HYBRID_C042_FACE_ICON = "images/monster-icons/face/c042.png?v=9331e5dd8316";
const HYBRID_C020_FACE_ICON = "images/monster-icons/face/c020.png?v=12bdba21a409";
const HYBRID_C043_FACE_ICON = "images/monster-icons/face/c043.png?v=656a46dd72a0";
const HYBRID_C045_FACE_ICON = "images/monster-icons/face/c045.png?v=cbe99cc190ae";
// 2026-10-26 社長が選んだ顔アイコン(案の子・カードの画面の HYBRID_MONSTER_FACE_ICONS へはまだ入れない)
const HYBRID_C044_FACE_ICON = "images/monster-icons/face/c044.png?v=8c4395c28bd3";
const HYBRID_C011_FACE_ICON = "images/monster-icons/face/c011.png?v=b3722ab1b74e";
const HYBRID_C037_FACE_ICON = "images/monster-icons/face/c037.png?v=9fcfee53438b";
const HYBRID_C014_FACE_ICON = "images/monster-icons/face/c014.png?v=4ee1ce8f7085";
const HYBRID_C032_FACE_ICON = "images/monster-icons/face/c032.png?v=ca64158c5e7b";
const KYUBI_FACE_ICON = "images/monster-icons/face/kyubi.png?v=6648b970a72f";
const ORIHIME_FACE_ICON = "images/monster-icons/face/orihime.png?v=887beb2d000f";
// フロリエルの顔アイコンは変身後(FLORIEL_FACE_ICON)と変身前(FLORIEL_BASE_FACE_ICON)の2つ
const FLORIEL_FACE_ICON = "images/monster-icons/face/floriel.png?v=37303100315c";
const FLORIEL_BASE_FACE_ICON = "images/monster-icons/face/floriel-base.png?v=f1dc7e415e1f";
// カードの対戦画面などが番号から引く顔アイコンの表(立ち絵の HYBRID_MONSTER_IMGS と同じ番号)
const HYBRID_MONSTER_FACE_ICONS = Object.freeze({
  'C-010': HYBRID_C010_FACE_ICON,
  'C-012': HYBRID_C012_FACE_ICON,
  'C-013': HYBRID_C013_FACE_ICON,
  'C-015': HYBRID_C015_FACE_ICON,
  'C-016': HYBRID_C016_FACE_ICON,
  'C-017': HYBRID_C017_FACE_ICON,
  'C-018': HYBRID_C018_FACE_ICON,
  'C-019': HYBRID_C019_FACE_ICON,
  'C-033': HYBRID_C033_FACE_ICON,
  'C-034': HYBRID_C034_FACE_ICON,
  'C-035': HYBRID_C035_FACE_ICON,
  'C-036': HYBRID_C036_FACE_ICON,
  'C-038': HYBRID_C038_FACE_ICON,
  'C-039': HYBRID_C039_FACE_ICON,
  'C-040': HYBRID_C040_FACE_ICON,
  'C-041': HYBRID_C041_FACE_ICON,
  'C-042': HYBRID_C042_FACE_ICON,
  'C-020': HYBRID_C020_FACE_ICON,
  'C-043': HYBRID_C043_FACE_ICON,
  'C-045': HYBRID_C045_FACE_ICON,
  'C-051': HYBRID_C051_FACE_ICON,
  'C-052': HYBRID_C052_FACE_ICON,
  'C-053': HYBRID_C053_FACE_ICON,
  'C-054': HYBRID_C054_FACE_ICON,
  'C-055': HYBRID_C055_FACE_ICON,
  'C-056': HYBRID_C056_FACE_ICON,
  'C-057': HYBRID_C057_FACE_ICON,
  'C-058': HYBRID_C058_FACE_ICON,
  'C-059': HYBRID_C059_FACE_ICON,
  'C-060': HYBRID_C060_FACE_ICON,
  'C-061': HYBRID_C061_FACE_ICON,
  'C-062': HYBRID_C062_FACE_ICON,
  'C-063': HYBRID_C063_FACE_ICON,
  'C-064': HYBRID_C064_FACE_ICON,
  'C-065': HYBRID_C065_FACE_ICON,
  // 剣士モッチー(2026-10-26 パックに追加)。立ち絵・顔はゲームのモンスターのものを使う。キラ・別絵キラも同じ
  'C-066': KENSHI_MOCCHI_FACE_ICON, 'C-066S': KENSHI_MOCCHI_FACE_ICON, 'C-066V': KENSHI_MOCCHI_FACE_ICON,
  // パンドラ(2026-10-26 パックに追加)。顔はゲームと同じ(PANDORA_FACE_ICON)。キラ・別絵キラも同じ
  'C-067': PANDORA_FACE_ICON, 'C-067S': PANDORA_FACE_ICON, 'C-067V': PANDORA_FACE_ICON,
  'C-208': OBORO_FACE_ICON, 'C-208S': OBORO_FACE_ICON, 'C-208V': OBORO_FACE_ICON,
  'C-068': HYBRID_C068_FACE_ICON, 'C-068S': HYBRID_C068_FACE_ICON, 'C-068V': HYBRID_C068_FACE_ICON,
  // ミーア・スプーキー(2026-11-04)。顔はゲームと同じ
  'C-069': MIA_FACE_ICON, 'C-069S': MIA_FACE_ICON, 'C-069V': MIA_FACE_ICON,
  'C-070': SPOOKY_FACE_ICON, 'C-070S': SPOOKY_FACE_ICON, 'C-070V': SPOOKY_FACE_ICON,
});

// 血統別のアイコン(エンブレム・144x146・金の枠つき)。2026-10-05・ユーザー提供の37個(blood-icons.zip)。
// 血統のid(MONSTER_LINEAGES)との対応は、このファイルの下の MONSTER_LINEAGE_ICONS。ゲームにまだ無い血統のぶんも先に入れてある(使うのは血統を足すとき)。
const LINEAGE_ICON_ARC = "images/lineage-icons/arc.png?v=4f256c2605d5";
const LINEAGE_ICON_ARROWHEAD = "images/lineage-icons/arrowhead.png?v=b7f1fb78b532";
const LINEAGE_ICON_CENTAUR = "images/lineage-icons/centaur.png?v=2955c68a245b";
const LINEAGE_ICON_DINO = "images/lineage-icons/dino.png?v=ee9a283c4162";
const LINEAGE_ICON_DRAGON = "images/lineage-icons/dragon.png?v=c975ba486f66";
const LINEAGE_ICON_DULLAHAN = "images/lineage-icons/dullahan.png?v=621b216348a4";
const LINEAGE_ICON_GALI = "images/lineage-icons/gali.png?v=f1abdcbd5897";
const LINEAGE_ICON_GEL = "images/lineage-icons/gel.png?v=35dc31692033";
const LINEAGE_ICON_GHOST = "images/lineage-icons/ghost.png?v=554b9cfa2d8a";
const LINEAGE_ICON_GOLEM = "images/lineage-icons/golem.png?v=bff6b81259a0";
const LINEAGE_ICON_GUJIRA = "images/lineage-icons/gujira.png?v=e6943f667162";
const LINEAGE_ICON_HAMU = "images/lineage-icons/hamu.png?v=77411bb1a419";
const LINEAGE_ICON_HENGER = "images/lineage-icons/henger.png?v=caabf81fae57";
const LINEAGE_ICON_HINOTORI = "images/lineage-icons/hinotori.png?v=e958afc3a95e";
const LINEAGE_ICON_ILLUMINE = "images/lineage-icons/illumine.png?v=50d4a6ccafc0";
const LINEAGE_ICON_JOKER = "images/lineage-icons/joker.png?v=4ad2d79131f2";
const LINEAGE_ICON_KAWAZUMO = "images/lineage-icons/kawazumo.png?v=7f19291da113";
const LINEAGE_ICON_KIJIN = "images/lineage-icons/kijin.png?v=78bacdd09da1";
const LINEAGE_ICON_KYUBI = "images/lineage-icons/kyubi.png?v=4de7bcf7c677";
const LINEAGE_ICON_LIGER = "images/lineage-icons/liger.png?v=b0f0c6f6000a";
const LINEAGE_ICON_LORD = "images/lineage-icons/lord.png?v=58e18dc44676";
const LINEAGE_ICON_METALNER = "images/lineage-icons/metalner.png?v=3750f738a637";
const LINEAGE_ICON_MOCCHI = "images/lineage-icons/mocchi.png?v=27db3dc6c682";
const LINEAGE_ICON_MONOLITH = "images/lineage-icons/monolith.png?v=bde2bf787815";
const LINEAGE_ICON_NAGA = "images/lineage-icons/naga.png?v=e5cf63063f8f";
const LINEAGE_ICON_NENDORO = "images/lineage-icons/nendoro.png?v=baa51ce3b5d3";
const LINEAGE_ICON_NOBLE = "images/lineage-icons/noble.png?v=cbc850ea9a66";
const LINEAGE_ICON_NYAA = "images/lineage-icons/nyaa.png?v=e9f36a0cbaba";
const LINEAGE_ICON_PIXIE = "images/lineage-icons/pixie.png?v=3b9050fe7617";
const LINEAGE_ICON_PLANT = "images/lineage-icons/plant.png?v=efb4f8fb8227";
const LINEAGE_ICON_RAREMON = "images/lineage-icons/raremon.png?v=d9b13d66ceda";
const LINEAGE_ICON_SHINRYU = "images/lineage-icons/shinryu.png?v=c2923e34d42c";
const LINEAGE_ICON_SUEZO = "images/lineage-icons/suezo.png?v=e25782aef2a4";
const LINEAGE_ICON_UNDINE = "images/lineage-icons/undine.png?v=9728d3a8bbe7";
const LINEAGE_ICON_WORM = "images/lineage-icons/worm.png?v=3b39e38ca672";
const LINEAGE_ICON_YGGDRASIL = "images/lineage-icons/yggdrasil.png?v=612ee0b767e7";
const LINEAGE_ICON_ZAN = "images/lineage-icons/zan.png?v=be0f440b9156";

// ---------- 血統のアイコン(エンブレム) ----------
// 血統のid(data/lineages.js の MONSTER_LINEAGES)→ 血統別のアイコンの画像(上の LINEAGE_ICON_*)。
// 2026-10-05・ユーザー提供。まだ画面では使っていない(ここは対応表だけ。どこへ出すかはこれから決める)。
// ★ファイル名の綴りが血統のidと違うもの: tiger=liger / ham=hamu / monol=monolith / ark=arc / unknown=raremon(「？」のアイコン)
// ★ゲームにまだ無い血統用の画像(naga・nendoro・lord・dino ほか)は、血統を足すときにここへ1行足して使う。
const MONSTER_LINEAGE_ICONS = Object.freeze({
  mocchi: LINEAGE_ICON_MOCCHI,
  suezo: LINEAGE_ICON_SUEZO,
  golem: LINEAGE_ICON_GOLEM,
  tiger: LINEAGE_ICON_LIGER,
  ham: LINEAGE_ICON_HAMU,
  pixie: LINEAGE_ICON_PIXIE,
  monol: LINEAGE_ICON_MONOLITH,
  zan: LINEAGE_ICON_ZAN,
  ark: LINEAGE_ICON_ARC,
  undine: LINEAGE_ICON_UNDINE,
  yggdrasil: LINEAGE_ICON_YGGDRASIL,
  ghost: LINEAGE_ICON_GHOST,
  illumine: LINEAGE_ICON_ILLUMINE,
  nya: LINEAGE_ICON_NYAA,
  dragon: LINEAGE_ICON_DRAGON,
  joker: LINEAGE_ICON_JOKER,
  plant: LINEAGE_ICON_PLANT,
  gel: LINEAGE_ICON_GEL,
  // 新しい16種(2026-10-24・案の段階)の血統。絵は前から置いてあったもの
  dino: LINEAGE_ICON_DINO,
  gali: LINEAGE_ICON_GALI,
  naga: LINEAGE_ICON_NAGA,
  henger: LINEAGE_ICON_HENGER,
  durahan: LINEAGE_ICON_DULLAHAN,
  arrowhead: LINEAGE_ICON_ARROWHEAD,
  zilla: LINEAGE_ICON_GUJIRA,
  phoenix: LINEAGE_ICON_HINOTORI,
  metalner: LINEAGE_ICON_METALNER,
  worm: LINEAGE_ICON_WORM,
  centaur: LINEAGE_ICON_CENTAUR,
  kyubi: LINEAGE_ICON_KYUBI,
  unknown: LINEAGE_ICON_RAREMON,
});

// 顔アイコンが全身絵そのものの子(顔アイコンを作っていない)。モノリスは顔のない板、オボロゲソウ・プラントは顔が体の下にあるので、全身のほうが分かりやすい。
// ライガー・ミーア・パンドラは顔アイコンの案を社長が選ぶまでのあいだ。ここに無い子の顔アイコンが全身絵だと、tools/image/art-anchor-check.js が止める
const ART_FACE_FULL_BODY = Object.freeze(['MONOL', 'OBORO']);
// 顔のまんなか(2026-10-26 社長「顔アイコンと全身絵のずれが出ない仕組み」)。全身絵(◯◯_IMG)の中で、顔アイコンの丸のまんなかに来る点(0〜1)。
// 顔(目のあいだ・鼻)のまんなかを書く。顔アイコンは tools/image/make-face-icons.js がこの点を丸のまんなかに置いて作る。
// 新しい子を足したら、ここにも書く(tools/image/art-anchor-check.js が、書いていない子を止める)。書き出しは tools/image/art-anchors.js
const ART_ANCHORS = Object.freeze({
  MOCCHI: Object.freeze({ face: Object.freeze([0.5, 0.246]) }),
  SUEZO: Object.freeze({ face: Object.freeze([0.5, 0.465]) }),
  PIXIE: Object.freeze({ face: Object.freeze([0.494, 0.232]) }),
  GOLEM: Object.freeze({ face: Object.freeze([0.492, 0.155]) }),
  MITARASHI: Object.freeze({ face: Object.freeze([0.493, 0.259]) }),
  IBLIS: Object.freeze({ face: Object.freeze([0.476, 0.32]), zoom: 1.15 }),
  ZAN: Object.freeze({ face: Object.freeze([0.5, 0.229]) }),
  ARK: Object.freeze({ face: Object.freeze([0.5, 0.393]) }),
  HAM: Object.freeze({ face: Object.freeze([0.51, 0.356]) }),
  SNEGUROCHKA: Object.freeze({ face: Object.freeze([0.461, 0.24]), zoom: 1.185 }),
  EIKI: Object.freeze({ face: Object.freeze([0.5, 0.119]) }),
  KENSHI_MOCCHI: Object.freeze({ face: Object.freeze([0.5, 0.272]) }),
  UNDINE: Object.freeze({ face: Object.freeze([0.472, 0.148]) }),
  YAOBIKUNI: Object.freeze({ face: Object.freeze([0.482, 0.145]) }),
  YGGDRASIL: Object.freeze({ face: Object.freeze([0.505, 0.324]), zoom: 1.218 }),
  TIGER: Object.freeze({ face: Object.freeze([0.49, 0.304]) }),
  MIA: Object.freeze({ face: Object.freeze([0.497, 0.214]) }),
  PANDORA: Object.freeze({ face: Object.freeze([0.482, 0.208]) }),
  PLANT: Object.freeze({ face: Object.freeze([0.5, 0.522]), zoom: 1.302 }),
  MEL_WHIP: Object.freeze({ face: Object.freeze([0.549, 0.333]), zoom: 1.341 }),
  GHOST: Object.freeze({ face: Object.freeze([0.5, 0.387]) }),
  SPOOKY: Object.freeze({ face: Object.freeze([0.5, 0.337]) }),
  MELODY: Object.freeze({ face: Object.freeze([0.51, 0.312]) }),
  KUROMY: Object.freeze({ face: Object.freeze([0.57, 0.378]) }),
  ILLUMINE: Object.freeze({ face: Object.freeze([0.49, 0.238]) }),
  DREAMY: Object.freeze({ face: Object.freeze([0.45, 0.147]) }),
  MF_DINO: Object.freeze({ face: Object.freeze([0.347, 0.168]) }),
  MF_NAGA: Object.freeze({ face: Object.freeze([0.5, 0.166]) }),
  MF_HENGER: Object.freeze({ face: Object.freeze([0.5, 0.5]) }),
  MF_ARROWHEAD: Object.freeze({ face: Object.freeze([0.499, 0.637]) }),
  MF_ZILLA: Object.freeze({ face: Object.freeze([0.421, 0.241]) }),
  MF_JOKER: Object.freeze({ face: Object.freeze([0.52, 0.246]) }),
  MF_JELL: Object.freeze({ face: Object.freeze([0.494, 0.133]) }),
  MF_MEW: Object.freeze({ face: Object.freeze([0.426, 0.368]) }),
  MF_METALNER: Object.freeze({ face: Object.freeze([0.511, 0.199]) }),
  MF_CENTAUR: Object.freeze({ face: Object.freeze([0.553, 0.279]) }),
  MF_COLORPANDORA: Object.freeze({ face: Object.freeze([0.5, 0.314]) }),
  MF_GALI: Object.freeze({ face: Object.freeze([0.485, 0.169]) }),
  MF_DRAGON: Object.freeze({ face: Object.freeze([0.496, 0.13]) }),
  MF_DURAHAN: Object.freeze({ face: Object.freeze([0.434, 0.239]) }),
  MF_PHOENIX: Object.freeze({ face: Object.freeze([0.494, 0.377]) }),
  MF_WORM: Object.freeze({ face: Object.freeze([0.5, 0.683]) }),
  HYBRID_C051: Object.freeze({ face: Object.freeze([0.4, 0.277]) }),
  HYBRID_C052: Object.freeze({ face: Object.freeze([0.5, 0.184]) }),
  HYBRID_C053: Object.freeze({ face: Object.freeze([0.485, 0.36]) }),
  HYBRID_C054: Object.freeze({ face: Object.freeze([0.5, 0.159]) }),
  HYBRID_C056: Object.freeze({ face: Object.freeze([0.497, 0.205]) }),
  HYBRID_C057: Object.freeze({ face: Object.freeze([0.509, 0.135]) }),
  HYBRID_C058: Object.freeze({ face: Object.freeze([0.5, 0.5]) }),
  HYBRID_C059: Object.freeze({ face: Object.freeze([0.5, 0.525]) }),
  HYBRID_C060: Object.freeze({ face: Object.freeze([0.515, 0.435]), zoom: 0.871 }),
  HYBRID_C061: Object.freeze({ face: Object.freeze([0.5, 0.475]) }),
  HYBRID_C062: Object.freeze({ face: Object.freeze([0.5, 0.649]) }),
  HYBRID_C055: Object.freeze({ face: Object.freeze([0.5, 0.387]) }),
  HYBRID_C063: Object.freeze({ face: Object.freeze([0.521, 0.26]) }),
  HYBRID_C064: Object.freeze({ face: Object.freeze([0.44, 0.184]) }),
  HYBRID_C065: Object.freeze({ face: Object.freeze([0.485, 0.235]) }),
  HYBRID_C068: Object.freeze({ face: Object.freeze([0.413, 0.3]) }),
  HYBRID_C010: Object.freeze({ face: Object.freeze([0.356, 0.25]) }),
  HYBRID_C012: Object.freeze({ face: Object.freeze([0.5, 0.425]) }),
  HYBRID_C013: Object.freeze({ face: Object.freeze([0.5, 0.15]) }),
  HYBRID_C015: Object.freeze({ face: Object.freeze([0.5, 0.328]) }),
  HYBRID_C016: Object.freeze({ face: Object.freeze([0.487, 0.185]) }),
  HYBRID_C017: Object.freeze({ face: Object.freeze([0.49, 0.2]) }),
  HYBRID_C018: Object.freeze({ face: Object.freeze([0.5, 0.45]) }),
  HYBRID_C019: Object.freeze({ face: Object.freeze([0.5, 0.19]) }),
  HYBRID_C033: Object.freeze({ face: Object.freeze([0.5, 0.185]) }),
  HYBRID_C034: Object.freeze({ face: Object.freeze([0.35, 0.2]) }),
  HYBRID_C035: Object.freeze({ face: Object.freeze([0.505, 0.275]) }),
  HYBRID_C036: Object.freeze({ face: Object.freeze([0.5, 0.2]) }),
  HYBRID_C038: Object.freeze({ face: Object.freeze([0.5, 0.5]) }),
  HYBRID_C039: Object.freeze({ face: Object.freeze([0.381, 0.3]), zoom: 0.819 }),
  HYBRID_C040: Object.freeze({ face: Object.freeze([0.5, 0.45]) }),
  HYBRID_C041: Object.freeze({ face: Object.freeze([0.5, 0.625]) }),
  HYBRID_C042: Object.freeze({ face: Object.freeze([0.5, 0.18]) }),
  HYBRID_C020: Object.freeze({ face: Object.freeze([0.5, 0.25]) }),
  HYBRID_C043: Object.freeze({ face: Object.freeze([0.41, 0.165]) }),
  HYBRID_C045: Object.freeze({ face: Object.freeze([0.5, 0.15]) }),
  HYBRID_C044: Object.freeze({ face: Object.freeze([0.335, 0.21]) }),
  HYBRID_C032: Object.freeze({ face: Object.freeze([0.5, 0.11]) }),
  HYBRID_C037: Object.freeze({ face: Object.freeze([0.5, 0.5]) }),
  HYBRID_C014: Object.freeze({ face: Object.freeze([0.359, 0.21]) }),
  HYBRID_C011: Object.freeze({ face: Object.freeze([0.503, 0.11]) }),
  KYUBI: Object.freeze({ face: Object.freeze([0.53, 0.23]) }),
  ORIHIME: Object.freeze({ face: Object.freeze([0.557, 0.225]) }),
  FLORIEL: Object.freeze({ face: Object.freeze([0.5, 0.32]) }),
  FLORIEL_BASE: Object.freeze({ face: Object.freeze([0.5, 0.385]) }),
});
// <monster-thumbs>
// 小さい枠(64px 以下)で使うモンスターの小さい版。tools/image/make-monster-thumbs.js が作る(手で書かない)
const MONSTER_THUMBS = {
  "Ark": "images/monster-thumbs/ark.png?v=8d9b664f4725",
  "Dreamy": "images/monster-thumbs/dreamy.png?v=52dd72eedb84",
  "Eiki": "images/monster-thumbs/eiki.png?v=16fc18f0557a",
  "Floriel": "images/monster-thumbs/floriel.png?v=0e36c718265c",
  "Ghost": "images/monster-thumbs/ghost.png?v=2f425d0bdb0c",
  "Golem": "images/monster-thumbs/golem.png?v=48ae772e66f1",
  "Ham": "images/monster-thumbs/ham.png?v=ebd15987815c",
  "Iblis": "images/monster-thumbs/iblis.png?v=03f0805f8042",
  "Illumine": "images/monster-thumbs/illumine.png?v=34fc3f9c816a",
  "KenshiMocchi": "images/monster-thumbs/kenshimocchi.png?v=7bbc8093cc81",
  "Kuromy": "images/monster-thumbs/kuromy.png?v=535ef98e1c61",
  "Kyubi": "images/monster-thumbs/kyubi.png?v=f4597b980142",
  "Melody": "images/monster-thumbs/melody.png?v=05b88d6a561e",
  "MelWhip": "images/monster-thumbs/melwhip.png?v=539bb81b4667",
  "Mia": "images/monster-thumbs/mia.png?v=43ee24870aa3",
  "Mitarashi": "images/monster-thumbs/mitarashi.png?v=46c8880e15ea",
  "Mocchi": "images/monster-thumbs/mocchi.png?v=eaf570b00efc",
  "Monol": "images/monster-thumbs/monol.png?v=0d4176ea4f28",
  "Oboro": "images/monster-thumbs/oboro.png?v=7afb7f26ae0a",
  "Orihime": "images/monster-thumbs/orihime.png?v=aab9a90d88f0",
  "Pandora": "images/monster-thumbs/pandora.png?v=ec9af7e742ec",
  "Pixie": "images/monster-thumbs/pixie.png?v=34c3db90a5e0",
  "Plant": "images/monster-thumbs/plant.png?v=03fa6abc2b43",
  "Snegurochka": "images/monster-thumbs/snegurochka.png?v=153ac32620dd",
  "Spooky": "images/monster-thumbs/spooky.png?v=e6e5ff907240",
  "Suezo": "images/monster-thumbs/suezo.png?v=9886bc06c718",
  "Tiger": "images/monster-thumbs/tiger.png?v=695831514b53",
  "Undine": "images/monster-thumbs/undine.png?v=f78c64c06d9f",
  "Yaobikuni": "images/monster-thumbs/yaobikuni.png?v=888eb3250dfd",
  "Yggdrasil": "images/monster-thumbs/yggdrasil.png?v=b92e61bd9054",
  "Zan": "images/monster-thumbs/zan.png?v=2cfc30f16541",
};
// </monster-thumbs>
// <art-content-boxes>
// 立ち絵の中身の範囲 [左, 上, 右, 下(画像に対する割合), 横÷縦]。キーは images/ の下の道。tools/image/make-art-content-boxes.js が作る(手で書かない)
// 使う所: MFバトルカードの対戦開始(VS)の画面で、助手とモンスターの見た目の大きさをそろえる(83-card-battle-vs.jsx の CardVsArt)
const ART_CONTENT_BOXES = {
  "monsters/SNEGUROCHKA.PNG": [0.187, 0.099, 0.729, 0.844, 0.667],
  "monsters/SNEGUROCHKA_AWAKENED.PNG": [0.227, 0.143, 0.748, 0.859, 0.667],
  "monsters/ark.png": [0.054, 0.207, 0.947, 0.794, 1],
  "monsters/arrowhead.png": [0, 0, 1, 1, 1.061],
  "monsters/bq-blackband-conductor-dye-mask.PNG": [0.101, 0.06, 0.899, 0.95, 1],
  "monsters/bq-blackband-conductor.png": [0.101, 0.06, 0.899, 0.95, 1],
  "monsters/bq-blackband-member-dye-mask.PNG": [0.235, 0.061, 0.763, 0.95, 1],
  "monsters/bq-blackband-member.png": [0.235, 0.061, 0.764, 0.95, 1],
  "monsters/bq-mimic-dye-mask.PNG": [0.118, 0.06, 0.883, 0.95, 1],
  "monsters/bq-mimic.png": [0.118, 0.06, 0.883, 0.95, 1],
  "monsters/bq-noise-dye-mask.PNG": [0.061, 0.117, 0.94, 0.95, 1],
  "monsters/bq-noise.png": [0.061, 0.117, 0.94, 0.95, 1],
  "monsters/bq-organ-dye-mask.PNG": [0.093, 0.062, 0.906, 0.949, 1],
  "monsters/bq-organ.png": [0.093, 0.061, 0.906, 0.949, 1],
  "monsters/bq-score-avatar-dye-mask.PNG": [0.176, 0.06, 0.824, 0.95, 1],
  "monsters/bq-score-avatar.png": [0.175, 0.06, 0.825, 0.95, 1],
  "monsters/bq-tsukumo-drum-dye-mask.PNG": [0.061, 0.171, 0.94, 0.949, 1],
  "monsters/bq-tsukumo-drum.png": [0.061, 0.171, 0.94, 0.949, 1],
  "monsters/bq-tsukumo-harp-dye-mask.PNG": [0.227, 0.06, 0.774, 0.95, 1],
  "monsters/bq-tsukumo-harp.png": [0.227, 0.06, 0.774, 0.95, 1],
  "monsters/bq-tsukumo-trumpet-dye-mask.PNG": [0.06, 0.381, 0.94, 0.95, 1],
  "monsters/bq-tsukumo-trumpet.png": [0.06, 0.381, 0.94, 0.95, 1],
  "monsters/bq3-hermit-crab.png": [0.061, 0.225, 0.94, 0.95, 1],
  "monsters/bq3-nest-bird.png": [0.06, 0.337, 0.94, 0.949, 1],
  "monsters/bq3-sand-crab.png": [0.06, 0.383, 0.94, 0.95, 1],
  "monsters/bq3-tag-serpent.png": [0.06, 0.041, 0.94, 0.95, 1],
  "monsters/bq6-sand-shelf-crab.png": [0.06, 0.458, 0.94, 0.95, 1],
  "monsters/c010.png": [0, 0, 1, 1, 0.929],
  "monsters/c011.png": [0, 0, 1, 1, 1.147],
  "monsters/c012.png": [0, 0, 1, 1, 0.865],
  "monsters/c013.png": [0, 0, 1, 1, 0.657],
  "monsters/c014.png": [0.001, 0, 0.999, 1, 0.866],
  "monsters/c015.png": [0, 0, 1, 1, 0.614],
  "monsters/c016.png": [0, 0, 1, 1, 0.742],
  "monsters/c017.png": [0, 0, 1, 1, 0.933],
  "monsters/c018.png": [0, 0, 1, 1, 0.705],
  "monsters/c019.png": [0, 0, 1, 1, 1.008],
  "monsters/c020.png": [0, 0, 1, 1, 0.816],
  "monsters/c032.png": [0, 0, 1, 0.999, 1.066],
  "monsters/c033.png": [0, 0, 1, 1, 0.94],
  "monsters/c034.png": [0, 0, 1, 1, 0.825],
  "monsters/c035.png": [0, 0, 1, 1, 0.917],
  "monsters/c036.png": [0, 0, 1, 1, 0.791],
  "monsters/c037.png": [0, 0, 1, 1, 0.636],
  "monsters/c038.png": [0, 0, 1, 1, 1.115],
  "monsters/c039.png": [0, 0, 1, 1, 0.805],
  "monsters/c040.png": [0, 0, 1, 1, 1.138],
  "monsters/c041.png": [0, 0, 1, 1, 1.238],
  "monsters/c042.png": [0, 0, 1, 1, 0.972],
  "monsters/c043.png": [0, 0, 1, 1, 0.942],
  "monsters/c044.png": [0, 0, 1, 1, 1.029],
  "monsters/c045.png": [0, 0, 1, 1, 1.037],
  "monsters/c051.png": [0, 0, 1, 1, 0.996],
  "monsters/c052.png": [0, 0, 1, 1, 0.797],
  "monsters/c053.png": [0, 0, 1, 1, 1.021],
  "monsters/c054.png": [0, 0, 1, 1, 0.915],
  "monsters/c055.png": [0, 0, 1, 1, 0.623],
  "monsters/c056.png": [0, 0, 1, 1, 0.955],
  "monsters/c057.png": [0, 0, 0.999, 1, 0.869],
  "monsters/c058.png": [0, 0, 1, 1, 0.646],
  "monsters/c059.png": [0.001, 0, 1, 1, 0.89],
  "monsters/c060.png": [0, 0, 1, 1, 0.485],
  "monsters/c061.png": [0, 0, 1, 1, 1.205],
  "monsters/c062.png": [0, 0, 1, 1, 1.233],
  "monsters/c063.png": [0, 0, 1, 1, 1.096],
  "monsters/c064.png": [0, 0, 1, 1, 0.702],
  "monsters/c065.png": [0.001, 0.001, 0.999, 1, 0.972],
  "monsters/c068.png": [0.003, 0.001, 1, 0.999, 0.842],
  "monsters/centaur.png": [0, 0, 0.998, 1, 0.562],
  "monsters/colorpandora.png": [0.002, 0, 0.998, 1, 0.604],
  "monsters/dino.png": [0, 0.001, 1, 1, 0.83],
  "monsters/dragon.png": [0, 0, 1, 1, 1.057],
  "monsters/dreamy-dye-mask.PNG": [0, 0, 1, 0.999, 0.699],
  "monsters/dreamy.png": [0, 0, 1, 1, 0.699],
  "monsters/durahan.png": [0, 0, 1, 1, 0.757],
  "monsters/eiki-dye-mask.PNG": [0.001, 0.004, 1, 1, 0.841],
  "monsters/eiki.png": [0, 0, 1, 1, 0.841],
  "monsters/floriel-base-dye-mask.PNG": [0.032, 0.048, 0.968, 0.942, 1],
  "monsters/floriel-base.png": [0.032, 0.048, 0.968, 0.942, 1],
  "monsters/floriel-dye-mask.PNG": [0.178, 0.021, 0.822, 0.962, 1],
  "monsters/floriel.png": [0.178, 0.009, 0.822, 0.99, 1],
  "monsters/gali.png": [0, 0, 1, 1, 0.771],
  "monsters/ghost-dye-mask.PNG": [0, 0, 1, 1, 0.671],
  "monsters/ghost.png": [0, 0, 1, 1, 0.671],
  "monsters/golem-dye-mask.PNG": [0.129, 0.053, 0.873, 0.902, 1],
  "monsters/golem.png": [0.129, 0.053, 0.873, 0.902, 1],
  "monsters/ham.png": [0.242, 0.053, 0.758, 0.946, 1],
  "monsters/henger.png": [0, 0, 1, 1, 1.171],
  "monsters/iblis.png": [0.054, 0.053, 0.904, 0.788, 1],
  "monsters/illumine-dye-mask.PNG": [0, 0, 1, 1, 0.865],
  "monsters/illumine.png": [0, 0, 1, 1, 0.865],
  "monsters/jell.png": [0, 0, 1, 1, 0.787],
  "monsters/joker.png": [0, 0, 1, 1, 0.933],
  "monsters/kenshi-mocchi-dye-mask.PNG": [0.123, 0.053, 0.872, 0.951, 1],
  "monsters/kenshi-mocchi.png": [0.121, 0.049, 0.88, 0.957, 1],
  "monsters/kuromy-dye-mask.PNG": [0, 0, 1, 1, 0.62],
  "monsters/kuromy.png": [0, 0, 1, 1, 0.62],
  "monsters/kyubi-dye-mask.PNG": [0.044, 0, 0.999, 1, 0.861],
  "monsters/kyubi.png": [0, 0, 1, 1, 0.861],
  "monsters/mel-whip-dye-mask.PNG": [0.002, 0, 0.998, 0.969, 0.692],
  "monsters/mel-whip.png": [0, 0, 1, 1, 0.692],
  "monsters/melody-dye-mask.PNG": [0, 0, 1, 1, 0.806],
  "monsters/melody.png": [0, 0, 1, 1, 0.806],
  "monsters/metalner.png": [0, 0, 1, 1, 0.63],
  "monsters/mew.png": [0, 0.001, 1, 1, 0.705],
  "monsters/mia-wing-body.png": [0, 0, 1, 1, 0.667],
  "monsters/mia-wing-left.png": [0, 0.302, 0.43, 0.51, 0.667],
  "monsters/mia-wing-right.png": [0.57, 0.302, 1, 0.513, 0.667],
  "monsters/mia.PNG": [0.005, 0.01, 0.996, 0.952, 0.667],
  "monsters/mitarashi.png": [0.095, 0.069, 0.905, 0.935, 1],
  "monsters/mocchi-dye-mask.PNG": [0.18, 0.047, 0.822, 0.938, 1],
  "monsters/mocchi.png": [0.183, 0.051, 0.827, 0.933, 1],
  "monsters/monol.png": [0.205, 0.045, 0.795, 0.954, 1],
  "monsters/naga.png": [0, 0, 1, 1, 1.061],
  "monsters/oboro.png": [0.045, 0.082, 0.955, 0.918, 1],
  "monsters/orihime-dye-mask.PNG": [0.174, 0, 1, 1, 0.868],
  "monsters/orihime.png": [0, 0, 1, 1, 0.868],
  "monsters/pandora-angel-dye-mask.PNG": [0.23, 0.005, 0.953, 0.962, 0.667],
  "monsters/pandora-angel.PNG": [0.172, 0.005, 0.953, 0.962, 0.667],
  "monsters/pandora-devil-dye-mask.PNG": [0.025, 0.009, 0.785, 0.96, 0.667],
  "monsters/pandora-devil.PNG": [0.025, 0.009, 0.854, 0.96, 0.667],
  "monsters/pandora-dye-mask.PNG": [0.035, 0.012, 0.948, 0.961, 0.667],
  "monsters/pandora-shadow.png": [0.025, 0.005, 0.949, 0.961, 0.667],
  "monsters/pandora.PNG": [0.025, 0.006, 0.948, 0.961, 0.667],
  "monsters/phoenix.png": [0, 0, 1, 1, 0.969],
  "monsters/pixie-dye-mask.PNG": [0.272, 0.136, 0.751, 0.948, 1],
  "monsters/pixie.png": [0.27, 0.136, 0.754, 0.948, 1],
  "monsters/plant-dye-mask.PNG": [0.05, 0.139, 0.95, 0.817, 1],
  "monsters/plant.PNG": [0.05, 0.139, 0.95, 0.861, 1],
  "monsters/snegurochka.png": [0.282, 0.054, 0.718, 0.946, 1],
  "monsters/spooky-dye-mask.PNG": [0, 0, 1, 1, 0.841],
  "monsters/spooky.png": [0, 0, 1, 1, 0.841],
  "monsters/suezo-dye-mask.PNG": [0.243, 0.225, 0.757, 0.894, 1],
  "monsters/suezo.png": [0.243, 0.225, 0.758, 0.894, 1],
  "monsters/tiger-dye-mask.PNG": [0.25, 0.147, 0.97, 0.876, 1],
  "monsters/tiger.PNG": [0.248, 0.146, 0.97, 0.876, 1],
  "monsters/tiger.png": [0.213, 0.138, 0.956, 0.913, 1],
  "monsters/undine-dye-mask.PNG": [0.213, 0.01, 0.916, 0.98, 0.667],
  "monsters/undine.PNG": [0.213, 0.01, 0.916, 0.98, 0.667],
  "monsters/worm.png": [0, 0, 1, 1, 1.259],
  "monsters/yaobikuni-dye-mask2.PNG": [0.239, 0.002, 0.893, 0.977, 0.667],
  "monsters/yaobikuni.PNG": [0.239, 0.002, 0.893, 0.979, 0.667],
  "monsters/yggdrasil-dye-mask.PNG": [0, 0.001, 1, 1, 0.828],
  "monsters/yggdrasil.png": [0, 0.001, 1, 1, 0.828],
  "monsters/zan.png": [0.074, 0.048, 0.925, 0.951, 1],
  "monsters/zilla.png": [0, 0, 1, 1, 0.987],
  "assistant/atsu_angry.webp": [0, 0.002, 1, 1, 0.75],
  "assistant/atsu_crying.webp": [0, 0, 1, 1, 0.75],
  "assistant/atsu_excited.webp": [0, 0.003, 1, 1, 0.75],
  "assistant/atsu_happy.webp": [0, 0, 1, 1, 0.75],
  "assistant/atsu_normal.webp": [0, 0.005, 1, 1, 0.75],
  "assistant/atsu_surprise.webp": [0, 0, 1, 1, 0.75],
  "assistant/atsu_troubled.webp": [0, 0, 1, 1, 0.75],
  "assistant/atsu_wink.webp": [0, 0.014, 1, 1, 0.75],
  "assistant/card-master/myua_angry.webp": [0, 0.049, 1, 1, 0.75],
  "assistant/card-master/myua_crying.webp": [0, 0.026, 1, 1, 0.75],
  "assistant/card-master/myua_excited.webp": [0, 0.048, 1, 1, 0.75],
  "assistant/card-master/myua_happy.webp": [0, 0.048, 1, 1, 0.75],
  "assistant/card-master/myua_normal.webp": [0, 0.049, 1, 1, 0.75],
  "assistant/card-master/myua_surprise.webp": [0, 0.049, 1, 1, 0.75],
  "assistant/card-master/myua_troubled.webp": [0, 0.049, 1, 1, 0.75],
  "assistant/card-master/myua_wink.webp": [0, 0.049, 1, 1, 0.75],
  "assistant/dra_angry.webp": [0.115, 0.102, 0.893, 0.826, 1],
  "assistant/dra_crying.webp": [0.122, 0.115, 0.88, 0.818, 1],
  "assistant/dra_excited.webp": [0.12, 0.12, 0.88, 0.82, 1],
  "assistant/dra_happy.webp": [0.073, 0.104, 0.885, 0.823, 1],
  "assistant/dra_normal.webp": [0.117, 0.107, 0.88, 0.82, 1],
  "assistant/dra_surprise.webp": [0.065, 0.102, 0.88, 0.826, 1],
  "assistant/dra_troubled.webp": [0.117, 0.112, 0.883, 0.82, 1],
  "assistant/dra_wink.webp": [0.128, 0.112, 0.872, 0.815, 1],
  "assistant/erubin_angry.webp": [0.003, 0.018, 0.997, 1, 0.75],
  "assistant/erubin_crying.webp": [0.003, 0.027, 0.997, 1, 0.75],
  "assistant/erubin_excited.webp": [0.003, 0.025, 0.997, 1, 0.75],
  "assistant/erubin_happy.webp": [0.003, 0.035, 0.997, 1, 0.75],
  "assistant/erubin_normal.webp": [0, 0.025, 1, 1, 0.75],
  "assistant/erubin_surprise.webp": [0.003, 0.029, 0.997, 1, 0.75],
  "assistant/erubin_troubled.webp": [0.003, 0.039, 0.997, 1, 0.75],
  "assistant/erubin_wink.webp": [0.003, 0.025, 0.997, 1, 0.75],
  "assistant/fullbody/atsu.webp": [0.011, 0.006, 0.987, 0.994, 0.515],
  "assistant/fullbody/atsu__angry.webp": [0.036, 0.013, 0.964, 0.987, 0.369],
  "assistant/fullbody/atsu__crying.webp": [0.032, 0.013, 0.968, 0.987, 0.415],
  "assistant/fullbody/atsu__excited.webp": [0.032, 0.013, 0.981, 0.987, 0.416],
  "assistant/fullbody/atsu__happy.webp": [0.039, 0.013, 0.961, 0.987, 0.331],
  "assistant/fullbody/atsu__normal.webp": [0.02, 0.013, 0.97, 0.987, 0.389],
  "assistant/fullbody/atsu__surprise.webp": [0.031, 0.013, 0.978, 0.987, 0.415],
  "assistant/fullbody/atsu__troubled.webp": [0.021, 0.013, 0.965, 0.987, 0.376],
  "assistant/fullbody/atsu__wink.webp": [0.031, 0.013, 0.969, 0.987, 0.418],
  "assistant/fullbody/atsu_santa.webp": [0.009, 0.003, 0.991, 0.997, 0.307],
  "assistant/fullbody/atsu_santa__angry.webp": [0.008, 0.003, 0.992, 0.997, 0.301],
  "assistant/fullbody/atsu_santa__crying.webp": [0.009, 0.002, 0.99, 0.997, 0.282],
  "assistant/fullbody/atsu_santa__excited.webp": [0.009, 0.003, 0.991, 0.997, 0.329],
  "assistant/fullbody/atsu_santa__happy.webp": [0.007, 0.002, 0.993, 0.997, 0.392],
  "assistant/fullbody/atsu_santa__normal.webp": [0.012, 0.003, 0.988, 0.997, 0.246],
  "assistant/fullbody/atsu_santa__surprise.webp": [0.007, 0.003, 0.993, 0.997, 0.399],
  "assistant/fullbody/atsu_santa__troubled.webp": [0.008, 0.003, 0.992, 0.997, 0.339],
  "assistant/fullbody/atsu_santa__wink.webp": [0.008, 0.003, 0.992, 0.997, 0.338],
  "assistant/fullbody/erubin.webp": [0, 0.016, 0.846, 1, 0.5],
  "assistant/fullbody/erubin__angry.webp": [0.053, 0.025, 0.952, 0.985, 0.326],
  "assistant/fullbody/erubin__crying.webp": [0.113, 0.014, 0.871, 0.987, 0.5],
  "assistant/fullbody/erubin__excited.webp": [0.011, 0.007, 0.971, 0.988, 0.375],
  "assistant/fullbody/erubin__happy.webp": [0.04, 0.016, 0.966, 0.988, 0.409],
  "assistant/fullbody/erubin__normal.webp": [0, 0.016, 0.846, 1, 0.5],
  "assistant/fullbody/erubin__surprise.webp": [0.02, 0.016, 0.981, 0.984, 0.489],
  "assistant/fullbody/erubin__troubled.webp": [0.032, 0.024, 0.948, 0.985, 0.391],
  "assistant/fullbody/erubin__wink.webp": [0.012, 0.022, 0.969, 0.981, 0.355],
  "assistant/fullbody/erubin_santa.webp": [0.007, 0.003, 0.993, 0.997, 0.476],
  "assistant/fullbody/erubin_santa__angry.webp": [0.005, 0.003, 0.995, 0.997, 0.543],
  "assistant/fullbody/erubin_santa__crying.webp": [0.006, 0.003, 0.993, 0.997, 0.457],
  "assistant/fullbody/erubin_santa__excited.webp": [0.005, 0.003, 0.995, 0.997, 0.655],
  "assistant/fullbody/erubin_santa__happy.webp": [0.006, 0.003, 0.995, 0.997, 0.513],
  "assistant/fullbody/erubin_santa__normal.webp": [0.006, 0.003, 0.994, 0.997, 0.458],
  "assistant/fullbody/erubin_santa__surprise.webp": [0.005, 0.003, 0.995, 0.997, 0.659],
  "assistant/fullbody/erubin_santa__troubled.webp": [0.006, 0.003, 0.994, 0.997, 0.492],
  "assistant/fullbody/erubin_santa__wink.webp": [0.006, 0.003, 0.994, 0.997, 0.494],
  "assistant/fullbody/erubin_sekiyuou.webp": [0.011, 0.005, 0.991, 0.994, 0.593],
  "assistant/fullbody/erubin_sekiyuou__angry.webp": [0.001, 0.001, 1, 0.999, 0.57],
  "assistant/fullbody/erubin_sekiyuou__crying.webp": [0, 0, 1, 0.999, 0.603],
  "assistant/fullbody/erubin_sekiyuou__excited.webp": [0, 0.001, 1, 1, 0.628],
  "assistant/fullbody/erubin_sekiyuou__happy.webp": [0, 0.001, 0.999, 1, 0.574],
  "assistant/fullbody/erubin_sekiyuou__normal.webp": [0.001, 0, 0.999, 1, 0.577],
  "assistant/fullbody/erubin_sekiyuou__surprise.webp": [0, 0, 1, 1, 0.527],
  "assistant/fullbody/erubin_sekiyuou__troubled.webp": [0, 0, 0.999, 0.999, 0.601],
  "assistant/fullbody/erubin_sekiyuou__wink.webp": [0, 0.001, 0.999, 1, 0.586],
  "assistant/fullbody/kiki.webp": [0.011, 0.005, 0.995, 0.993, 0.256],
  "assistant/fullbody/kiki__angry.webp": [0.015, 0.006, 0.988, 0.994, 0.4],
  "assistant/fullbody/kiki__crying.webp": [0.003, 0.007, 0.994, 0.994, 0.278],
  "assistant/fullbody/kiki__excited.webp": [0.011, 0.005, 0.989, 0.997, 0.617],
  "assistant/fullbody/kiki__happy.webp": [0.007, 0.008, 0.981, 0.994, 0.256],
  "assistant/fullbody/kiki__normal.webp": [0.009, 0.007, 0.988, 0.993, 0.267],
  "assistant/fullbody/kiki__surprise.webp": [0, 0.014, 1, 0.991, 0.254],
  "assistant/fullbody/kiki__troubled.webp": [0.042, 0.013, 0.966, 0.992, 0.3],
  "assistant/fullbody/kiki__wink.webp": [0.015, 0.005, 0.989, 0.995, 0.367],
  "assistant/fullbody/kiki_halloween.webp": [0, 0.01, 1, 0.973, 0.358],
  "assistant/fullbody/kiki_halloween__angry.webp": [0, 0, 1, 0.979, 0.358],
  "assistant/fullbody/kiki_halloween__crying.webp": [0, 0.022, 0.991, 0.985, 0.358],
  "assistant/fullbody/kiki_halloween__excited.webp": [0.03, 0.01, 0.972, 0.992, 0.617],
  "assistant/fullbody/kiki_halloween__happy.webp": [0, 0.01, 1, 0.979, 0.391],
  "assistant/fullbody/kiki_halloween__normal.webp": [0, 0, 1, 1, 0.358],
  "assistant/fullbody/kiki_halloween__surprise.webp": [0.024, 0.01, 0.975, 0.99, 0.4],
  "assistant/fullbody/kiki_halloween__troubled.webp": [0, 0.021, 0.993, 1, 0.358],
  "assistant/fullbody/kiki_halloween__wink.webp": [0, 0.022, 0.982, 0.986, 0.358],
  "assistant/fullbody/kiki_santa.webp": [0.006, 0.002, 0.993, 0.998, 0.322],
  "assistant/fullbody/kiki_santa__angry.webp": [0.007, 0.002, 0.993, 0.998, 0.327],
  "assistant/fullbody/kiki_santa__crying.webp": [0.006, 0.002, 0.993, 0.998, 0.328],
  "assistant/fullbody/kiki_santa__excited.webp": [0.007, 0.002, 0.993, 0.998, 0.321],
  "assistant/fullbody/kiki_santa__happy.webp": [0.007, 0.002, 0.993, 0.998, 0.321],
  "assistant/fullbody/kiki_santa__normal.webp": [0.008, 0.002, 0.992, 0.998, 0.304],
  "assistant/fullbody/kiki_santa__surprise.webp": [0.007, 0.002, 0.994, 0.998, 0.328],
  "assistant/fullbody/kiki_santa__troubled.webp": [0.007, 0.002, 0.993, 0.998, 0.31],
  "assistant/fullbody/kiki_santa__wink.webp": [0.008, 0.002, 0.992, 0.998, 0.305],
  "assistant/fullbody/kiki_twintail.webp": [0.213, 0.024, 0.788, 0.983, 0.429],
  "assistant/fullbody/kiki_twintail__angry.webp": [0.213, 0.024, 0.788, 0.983, 0.429],
  "assistant/fullbody/kiki_twintail__crying.webp": [0.195, 0.028, 0.806, 0.983, 0.429],
  "assistant/fullbody/kiki_twintail__excited.webp": [0.082, 0.024, 0.919, 0.856, 0.429],
  "assistant/fullbody/kiki_twintail__happy.webp": [0.207, 0.033, 0.794, 0.983, 0.429],
  "assistant/fullbody/kiki_twintail__normal.webp": [0.213, 0.024, 0.788, 0.983, 0.429],
  "assistant/fullbody/kiki_twintail__surprise.webp": [0.135, 0.036, 0.866, 0.983, 0.429],
  "assistant/fullbody/kiki_twintail__troubled.webp": [0.22, 0.028, 0.781, 0.983, 0.429],
  "assistant/fullbody/kiki_twintail__wink.webp": [0.199, 0.027, 0.801, 0.983, 0.429],
  "assistant/fullbody/kyuko.webp": [0.006, 0.002, 1, 0.998, 0.256],
  "assistant/fullbody/kyuko__angry.webp": [0.023, 0.002, 1, 0.997, 0.318],
  "assistant/fullbody/kyuko__crying.webp": [0.02, 0.002, 0.976, 0.997, 0.281],
  "assistant/fullbody/kyuko__excited.webp": [0.008, 0.002, 0.994, 0.998, 0.279],
  "assistant/fullbody/kyuko__happy.webp": [0.009, 0.002, 0.992, 0.997, 0.291],
  "assistant/fullbody/kyuko__normal.webp": [0.006, 0.002, 1, 0.998, 0.256],
  "assistant/fullbody/kyuko__surprise.webp": [0.009, 0.002, 1, 0.998, 0.257],
  "assistant/fullbody/kyuko__troubled.webp": [0.009, 0.002, 0.991, 0.998, 0.233],
  "assistant/fullbody/kyuko__wink.webp": [0.008, 0.002, 0.994, 0.998, 0.273],
  "assistant/fullbody/kyuko_santa.webp": [0.005, 0.003, 0.994, 0.997, 0.585],
  "assistant/fullbody/kyuko_santa__angry.webp": [0.005, 0.003, 0.994, 0.997, 0.575],
  "assistant/fullbody/kyuko_santa__crying.webp": [0.006, 0.003, 0.994, 0.997, 0.513],
  "assistant/fullbody/kyuko_santa__excited.webp": [0.006, 0.003, 0.994, 0.997, 0.564],
  "assistant/fullbody/kyuko_santa__happy.webp": [0.006, 0.003, 0.994, 0.997, 0.556],
  "assistant/fullbody/kyuko_santa__normal.webp": [0.007, 0.003, 0.993, 0.997, 0.501],
  "assistant/fullbody/kyuko_santa__surprise.webp": [0.006, 0.003, 0.994, 0.997, 0.535],
  "assistant/fullbody/kyuko_santa__troubled.webp": [0.006, 0.002, 0.994, 0.997, 0.507],
  "assistant/fullbody/kyuko_santa__wink.webp": [0.006, 0.003, 0.994, 0.997, 0.513],
  "assistant/fullbody/kyuko_winter.webp": [0.004, 0.001, 0.996, 0.999, 0.271],
  "assistant/fullbody/kyuko_winter__angry.webp": [0.005, 0.002, 0.996, 0.998, 0.333],
  "assistant/fullbody/kyuko_winter__crying.webp": [0.004, 0.002, 0.996, 0.998, 0.273],
  "assistant/fullbody/kyuko_winter__excited.webp": [0.006, 0.002, 0.994, 0.998, 0.288],
  "assistant/fullbody/kyuko_winter__happy.webp": [0.006, 0.002, 0.994, 0.998, 0.297],
  "assistant/fullbody/kyuko_winter__normal.webp": [0.004, 0.001, 0.996, 0.999, 0.271],
  "assistant/fullbody/kyuko_winter__surprise.webp": [0.004, 0.001, 0.996, 0.999, 0.271],
  "assistant/fullbody/kyuko_winter__troubled.webp": [0.004, 0.002, 0.996, 0.998, 0.252],
  "assistant/fullbody/kyuko_winter__wink.webp": [0.004, 0.001, 0.996, 0.999, 0.29],
  "assistant/fullbody/momosuke.webp": [0.017, 0.007, 0.984, 0.993, 0.447],
  "assistant/fullbody/momosuke__angry.webp": [0.024, 0.01, 0.974, 0.988, 0.472],
  "assistant/fullbody/momosuke__crying.webp": [0.022, 0.01, 0.978, 0.988, 0.517],
  "assistant/fullbody/momosuke__excited.webp": [0.021, 0.01, 0.977, 0.989, 0.528],
  "assistant/fullbody/momosuke__happy.webp": [0.023, 0.011, 0.979, 0.988, 0.527],
  "assistant/fullbody/momosuke__normal.webp": [0.026, 0.01, 0.974, 0.989, 0.474],
  "assistant/fullbody/momosuke__surprise.webp": [0.023, 0.011, 0.984, 0.988, 0.489],
  "assistant/fullbody/momosuke__troubled.webp": [0.023, 0.01, 0.977, 0.988, 0.476],
  "assistant/fullbody/momosuke__wink.webp": [0.024, 0.012, 0.978, 0.988, 0.512],
  "assistant/fullbody/momosuke_halloween.webp": [0.013, 0.003, 0.988, 0.994, 0.517],
  "assistant/fullbody/momosuke_halloween__angry.webp": [0.015, 0.007, 0.987, 0.993, 0.496],
  "assistant/fullbody/momosuke_halloween__crying.webp": [0.013, 0.007, 0.987, 0.994, 0.49],
  "assistant/fullbody/momosuke_halloween__excited.webp": [0.011, 0.007, 0.989, 0.994, 0.566],
  "assistant/fullbody/momosuke_halloween__happy.webp": [0.013, 0.007, 0.987, 0.993, 0.519],
  "assistant/fullbody/momosuke_halloween__normal.webp": [0.014, 0.007, 0.987, 0.993, 0.514],
  "assistant/fullbody/momosuke_halloween__surprise.webp": [0.014, 0.007, 0.986, 0.993, 0.462],
  "assistant/fullbody/momosuke_halloween__troubled.webp": [0.014, 0.007, 0.984, 0.993, 0.465],
  "assistant/fullbody/momosuke_halloween__wink.webp": [0.013, 0.007, 0.986, 0.994, 0.486],
  "assistant/fullbody/momosuke_santa.webp": [0.007, 0.003, 0.993, 0.997, 0.416],
  "assistant/fullbody/momosuke_santa__angry.webp": [0.007, 0.003, 0.994, 0.997, 0.42],
  "assistant/fullbody/momosuke_santa__crying.webp": [0.007, 0.003, 0.992, 0.997, 0.376],
  "assistant/fullbody/momosuke_santa__excited.webp": [0.006, 0.003, 0.994, 0.997, 0.49],
  "assistant/fullbody/momosuke_santa__happy.webp": [0.006, 0.003, 0.994, 0.997, 0.483],
  "assistant/fullbody/momosuke_santa__normal.webp": [0.007, 0.003, 0.993, 0.997, 0.422],
  "assistant/fullbody/momosuke_santa__surprise.webp": [0.006, 0.003, 0.994, 0.997, 0.503],
  "assistant/fullbody/momosuke_santa__troubled.webp": [0.007, 0.003, 0.993, 0.997, 0.376],
  "assistant/fullbody/momosuke_santa__wink.webp": [0.007, 0.003, 0.993, 0.997, 0.408],
  "assistant/fullbody/mua.webp": [0.006, 0.003, 0.993, 0.996, 0.481],
  "assistant/fullbody/mua__angry.webp": [0.006, 0.003, 0.994, 0.997, 0.478],
  "assistant/fullbody/mua__crying.webp": [0.006, 0.003, 0.994, 0.997, 0.477],
  "assistant/fullbody/mua__excited.webp": [0.006, 0.003, 0.994, 0.997, 0.478],
  "assistant/fullbody/mua__happy.webp": [0.006, 0, 1, 0.997, 0.478],
  "assistant/fullbody/mua__normal.webp": [0.006, 0.003, 0.994, 0.997, 0.478],
  "assistant/fullbody/mua__surprise.webp": [0.006, 0.003, 0.994, 0.997, 0.476],
  "assistant/fullbody/mua__troubled.webp": [0.006, 0.003, 0.994, 0.997, 0.477],
  "assistant/fullbody/mua__wink.webp": [0.005, 0.003, 0.995, 0.997, 0.491],
  "assistant/fullbody/mua_card-master.webp": [0.007, 0.003, 0.993, 0.997, 0.615],
  "assistant/fullbody/mua_card-master__angry.webp": [0.005, 0.002, 0.994, 0.999, 0.706],
  "assistant/fullbody/mua_card-master__crying.webp": [0.005, 0.003, 0.995, 0.997, 0.711],
  "assistant/fullbody/mua_card-master__excited.webp": [0.005, 0.001, 0.995, 0.999, 0.709],
  "assistant/fullbody/mua_card-master__happy.webp": [0.005, 0.001, 0.995, 1, 0.63],
  "assistant/fullbody/mua_card-master__normal.webp": [0.005, 0.002, 0.995, 0.999, 0.704],
  "assistant/fullbody/mua_card-master__surprise.webp": [0.037, 0.002, 0.963, 0.998, 0.748],
  "assistant/fullbody/mua_card-master__troubled.webp": [0.005, 0.002, 0.995, 0.998, 0.695],
  "assistant/fullbody/mua_card-master__wink.webp": [0.005, 0.003, 0.995, 0.998, 0.704],
  "assistant/fullbody/mua_halloween.webp": [0.006, 0.004, 0.994, 0.995, 0.577],
  "assistant/fullbody/mua_halloween__angry.webp": [0.006, 0.003, 0.994, 0.997, 0.493],
  "assistant/fullbody/mua_halloween__crying.webp": [0.005, 0.003, 0.995, 1, 0.494],
  "assistant/fullbody/mua_halloween__excited.webp": [0.006, 0.003, 0.994, 0.997, 0.493],
  "assistant/fullbody/mua_halloween__happy.webp": [0, 0.003, 1, 0.997, 0.507],
  "assistant/fullbody/mua_halloween__normal.webp": [0.005, 0.003, 0.995, 0.997, 0.494],
  "assistant/fullbody/mua_halloween__surprise.webp": [0.006, 0.003, 0.994, 0.997, 0.493],
  "assistant/fullbody/mua_halloween__troubled.webp": [0.005, 0.003, 0.995, 0.997, 0.494],
  "assistant/fullbody/mua_halloween__wink.webp": [0.006, 0.003, 0.994, 0.997, 0.493],
  "assistant/fullbody/mua_santa.webp": [0.006, 0.003, 0.994, 0.997, 0.475],
  "assistant/fullbody/mua_santa__angry.webp": [0.006, 0.003, 0.994, 0.997, 0.482],
  "assistant/fullbody/mua_santa__crying.webp": [0.005, 0.003, 0.994, 0.997, 0.478],
  "assistant/fullbody/mua_santa__excited.webp": [0.006, 0.003, 0.995, 0.997, 0.48],
  "assistant/fullbody/mua_santa__happy.webp": [0.005, 0.003, 0.994, 0.997, 0.476],
  "assistant/fullbody/mua_santa__normal.webp": [0.006, 0.003, 0.994, 0.997, 0.475],
  "assistant/fullbody/mua_santa__surprise.webp": [0.006, 0.003, 0.995, 0.997, 0.475],
  "assistant/fullbody/mua_santa__troubled.webp": [0.006, 0.003, 0.995, 0.997, 0.48],
  "assistant/fullbody/mua_santa__wink.webp": [0.005, 0.003, 0.994, 0.997, 0.475],
  "assistant/fullbody/sorashido.webp": [0.005, 0.008, 0.996, 0.996, 0.375],
  "assistant/fullbody/sorashido__angry.webp": [0.005, 0.01, 0.996, 0.996, 0.375],
  "assistant/fullbody/sorashido__crying.webp": [0.005, 0.01, 0.995, 0.995, 0.375],
  "assistant/fullbody/sorashido__excited.webp": [0.005, 0.01, 0.996, 0.994, 0.375],
  "assistant/fullbody/sorashido__happy.webp": [0.005, 0.01, 0.996, 0.995, 0.375],
  "assistant/fullbody/sorashido__normal.webp": [0.005, 0.008, 0.996, 0.996, 0.375],
  "assistant/fullbody/sorashido__surprise.webp": [0.005, 0.01, 0.997, 0.995, 0.375],
  "assistant/fullbody/sorashido__troubled.webp": [0.005, 0.01, 0.996, 0.994, 0.375],
  "assistant/fullbody/sorashido__wink.webp": [0.005, 0.011, 0.997, 0.994, 0.375],
  "assistant/fullbody/sorashido_hosei.webp": [0.012, 0.006, 0.988, 0.997, 0.533],
  "assistant/fullbody/sorashido_hosei__angry.webp": [0.007, 0.001, 0.994, 0.997, 0.463],
  "assistant/fullbody/sorashido_hosei__crying.webp": [0.007, 0, 0.993, 0.997, 0.443],
  "assistant/fullbody/sorashido_hosei__excited.webp": [0.005, 0.002, 0.995, 0.997, 0.506],
  "assistant/fullbody/sorashido_hosei__happy.webp": [0.006, 0.002, 0.993, 0.997, 0.474],
  "assistant/fullbody/sorashido_hosei__normal.webp": [0.005, 0.003, 0.996, 0.997, 0.527],
  "assistant/fullbody/sorashido_hosei__surprise.webp": [0.004, 0.003, 0.994, 0.997, 0.499],
  "assistant/fullbody/sorashido_hosei__troubled.webp": [0.007, 0.003, 0.993, 0.997, 0.474],
  "assistant/fullbody/sorashido_hosei__wink.webp": [0.004, 0.003, 0.996, 0.998, 0.411],
  "assistant/fullbody/sorashido_santa.webp": [0.007, 0.002, 0.993, 0.998, 0.346],
  "assistant/fullbody/sorashido_santa__angry.webp": [0.008, 0.002, 0.992, 0.998, 0.317],
  "assistant/fullbody/sorashido_santa__crying.webp": [0.01, 0.003, 0.99, 0.997, 0.255],
  "assistant/fullbody/sorashido_santa__excited.webp": [0.007, 0.002, 0.993, 0.998, 0.361],
  "assistant/fullbody/sorashido_santa__happy.webp": [0.006, 0.002, 0.994, 0.998, 0.357],
  "assistant/fullbody/sorashido_santa__normal.webp": [0.007, 0.003, 0.992, 0.997, 0.334],
  "assistant/fullbody/sorashido_santa__surprise.webp": [0.007, 0.002, 0.993, 0.997, 0.349],
  "assistant/fullbody/sorashido_santa__troubled.webp": [0.007, 0.003, 0.993, 0.997, 0.329],
  "assistant/fullbody/sorashido_santa__wink.webp": [0.006, 0.002, 0.993, 0.998, 0.367],
  "assistant/fullbody-view/atsu_santa.webp": [0.008, 0.003, 0.99, 0.997, 0.307],
  "assistant/fullbody-view/atsu_santa__angry.webp": [0.008, 0.003, 0.992, 0.998, 0.301],
  "assistant/fullbody-view/atsu_santa__crying.webp": [0.009, 0.003, 0.989, 0.997, 0.281],
  "assistant/fullbody-view/atsu_santa__excited.webp": [0.008, 0.003, 0.99, 0.997, 0.329],
  "assistant/fullbody-view/atsu_santa__happy.webp": [0.006, 0.003, 0.994, 0.997, 0.392],
  "assistant/fullbody-view/atsu_santa__normal.webp": [0.01, 0.003, 0.99, 0.997, 0.246],
  "assistant/fullbody-view/atsu_santa__surprise.webp": [0.006, 0.003, 0.992, 0.997, 0.399],
  "assistant/fullbody-view/atsu_santa__troubled.webp": [0.009, 0.003, 0.993, 0.997, 0.339],
  "assistant/fullbody-view/atsu_santa__wink.webp": [0.007, 0.003, 0.993, 0.997, 0.338],
  "assistant/fullbody-view/erubin.webp": [0, 0.016, 0.847, 1, 0.5],
  "assistant/fullbody-view/erubin__angry.webp": [0.054, 0.024, 0.952, 0.984, 0.326],
  "assistant/fullbody-view/erubin__crying.webp": [0.113, 0.014, 0.87, 0.988, 0.5],
  "assistant/fullbody-view/erubin__excited.webp": [0.011, 0.008, 0.971, 0.988, 0.375],
  "assistant/fullbody-view/erubin__happy.webp": [0.04, 0.016, 0.965, 0.988, 0.409],
  "assistant/fullbody-view/erubin__normal.webp": [0, 0.016, 0.847, 1, 0.5],
  "assistant/fullbody-view/erubin__surprise.webp": [0.02, 0.016, 0.98, 0.985, 0.489],
  "assistant/fullbody-view/erubin__troubled.webp": [0.032, 0.023, 0.948, 0.985, 0.391],
  "assistant/fullbody-view/erubin__wink.webp": [0.011, 0.022, 0.968, 0.981, 0.355],
  "assistant/fullbody-view/erubin_santa.webp": [0.007, 0.003, 0.994, 0.997, 0.476],
  "assistant/fullbody-view/erubin_santa__angry.webp": [0.006, 0.003, 0.995, 0.997, 0.543],
  "assistant/fullbody-view/erubin_santa__crying.webp": [0.007, 0.003, 0.994, 0.997, 0.457],
  "assistant/fullbody-view/erubin_santa__excited.webp": [0.004, 0.003, 0.995, 0.997, 0.654],
  "assistant/fullbody-view/erubin_santa__happy.webp": [0.006, 0.003, 0.995, 0.997, 0.513],
  "assistant/fullbody-view/erubin_santa__normal.webp": [0.005, 0.003, 0.993, 0.998, 0.458],
  "assistant/fullbody-view/erubin_santa__surprise.webp": [0.004, 0.004, 0.994, 0.996, 0.659],
  "assistant/fullbody-view/erubin_santa__troubled.webp": [0.006, 0.003, 0.994, 0.997, 0.492],
  "assistant/fullbody-view/erubin_santa__wink.webp": [0.006, 0.003, 0.994, 0.997, 0.493],
  "assistant/fullbody-view/erubin_sekiyuou.webp": [0.011, 0.006, 0.991, 0.994, 0.593],
  "assistant/fullbody-view/erubin_sekiyuou__angry.webp": [0.001, 0, 1, 0.999, 0.57],
  "assistant/fullbody-view/erubin_sekiyuou__crying.webp": [0, 0, 1, 1, 0.603],
  "assistant/fullbody-view/erubin_sekiyuou__excited.webp": [0, 0, 1, 1, 0.628],
  "assistant/fullbody-view/erubin_sekiyuou__happy.webp": [0, 0, 0.999, 1, 0.574],
  "assistant/fullbody-view/erubin_sekiyuou__normal.webp": [0, 0, 1, 1, 0.576],
  "assistant/fullbody-view/erubin_sekiyuou__surprise.webp": [0, 0, 1, 1, 0.528],
  "assistant/fullbody-view/erubin_sekiyuou__troubled.webp": [0, 0, 0.999, 0.999, 0.6],
  "assistant/fullbody-view/erubin_sekiyuou__wink.webp": [0, 0.001, 0.999, 1, 0.586],
  "assistant/fullbody-view/kiki.webp": [0.01, 0.006, 0.992, 0.993, 0.255],
  "assistant/fullbody-view/kiki__angry.webp": [0.015, 0.007, 0.989, 0.993, 0.4],
  "assistant/fullbody-view/kiki__crying.webp": [0.002, 0.007, 0.993, 0.994, 0.278],
  "assistant/fullbody-view/kiki__excited.webp": [0.012, 0.005, 0.988, 0.997, 0.617],
  "assistant/fullbody-view/kiki__happy.webp": [0.008, 0.008, 0.982, 0.994, 0.255],
  "assistant/fullbody-view/kiki__normal.webp": [0.01, 0.007, 0.988, 0.993, 0.266],
  "assistant/fullbody-view/kiki__surprise.webp": [0, 0.014, 1, 0.991, 0.254],
  "assistant/fullbody-view/kiki__troubled.webp": [0.042, 0.012, 0.967, 0.992, 0.3],
  "assistant/fullbody-view/kiki__wink.webp": [0.015, 0.005, 0.989, 0.995, 0.367],
  "assistant/fullbody-view/kiki_halloween.webp": [0, 0.01, 1, 0.973, 0.359],
  "assistant/fullbody-view/kiki_halloween__angry.webp": [0, 0, 1, 0.979, 0.359],
  "assistant/fullbody-view/kiki_halloween__crying.webp": [0, 0.023, 0.991, 0.985, 0.359],
  "assistant/fullbody-view/kiki_halloween__excited.webp": [0.029, 0.01, 0.972, 0.992, 0.617],
  "assistant/fullbody-view/kiki_halloween__happy.webp": [0, 0.01, 1, 0.979, 0.391],
  "assistant/fullbody-view/kiki_halloween__normal.webp": [0, 0, 1, 1, 0.359],
  "assistant/fullbody-view/kiki_halloween__surprise.webp": [0.024, 0.01, 0.974, 0.989, 0.4],
  "assistant/fullbody-view/kiki_halloween__troubled.webp": [0, 0.021, 0.993, 0.996, 0.359],
  "assistant/fullbody-view/kiki_halloween__wink.webp": [0, 0.022, 0.983, 0.986, 0.359],
  "assistant/fullbody-view/kiki_santa.webp": [0.006, 0.002, 0.992, 0.997, 0.322],
  "assistant/fullbody-view/kiki_santa__angry.webp": [0.008, 0.002, 0.992, 0.997, 0.327],
  "assistant/fullbody-view/kiki_santa__crying.webp": [0.006, 0.003, 0.992, 0.998, 0.328],
  "assistant/fullbody-view/kiki_santa__excited.webp": [0.008, 0.002, 0.992, 0.997, 0.322],
  "assistant/fullbody-view/kiki_santa__happy.webp": [0.008, 0.002, 0.992, 0.998, 0.321],
  "assistant/fullbody-view/kiki_santa__normal.webp": [0.007, 0.003, 0.991, 0.998, 0.304],
  "assistant/fullbody-view/kiki_santa__surprise.webp": [0.008, 0.002, 0.994, 0.997, 0.328],
  "assistant/fullbody-view/kiki_santa__troubled.webp": [0.006, 0.003, 0.992, 0.998, 0.31],
  "assistant/fullbody-view/kiki_santa__wink.webp": [0.006, 0.002, 0.992, 0.998, 0.304],
  "assistant/fullbody-view/kiki_twintail.webp": [0.211, 0.024, 0.789, 0.983, 0.429],
  "assistant/fullbody-view/kiki_twintail__angry.webp": [0.211, 0.024, 0.789, 0.983, 0.429],
  "assistant/fullbody-view/kiki_twintail__crying.webp": [0.194, 0.028, 0.806, 0.983, 0.429],
  "assistant/fullbody-view/kiki_twintail__excited.webp": [0.082, 0.024, 0.92, 0.856, 0.429],
  "assistant/fullbody-view/kiki_twintail__happy.webp": [0.207, 0.033, 0.794, 0.983, 0.429],
  "assistant/fullbody-view/kiki_twintail__normal.webp": [0.211, 0.024, 0.789, 0.983, 0.429],
  "assistant/fullbody-view/kiki_twintail__surprise.webp": [0.136, 0.036, 0.866, 0.983, 0.429],
  "assistant/fullbody-view/kiki_twintail__troubled.webp": [0.219, 0.028, 0.781, 0.983, 0.429],
  "assistant/fullbody-view/kiki_twintail__wink.webp": [0.198, 0.027, 0.802, 0.983, 0.429],
  "assistant/fullbody-view/kyuko.webp": [0.008, 0.003, 1, 0.998, 0.257],
  "assistant/fullbody-view/kyuko__angry.webp": [0.022, 0.002, 1, 0.998, 0.318],
  "assistant/fullbody-view/kyuko__crying.webp": [0.021, 0.003, 0.977, 0.998, 0.281],
  "assistant/fullbody-view/kyuko__excited.webp": [0.008, 0.002, 0.992, 0.998, 0.279],
  "assistant/fullbody-view/kyuko__happy.webp": [0.008, 0.002, 0.992, 0.998, 0.291],
  "assistant/fullbody-view/kyuko__normal.webp": [0.008, 0.003, 1, 0.998, 0.257],
  "assistant/fullbody-view/kyuko__surprise.webp": [0.008, 0.002, 1, 0.998, 0.258],
  "assistant/fullbody-view/kyuko__troubled.webp": [0.008, 0.002, 0.992, 0.998, 0.233],
  "assistant/fullbody-view/kyuko__wink.webp": [0.008, 0.002, 0.992, 0.998, 0.273],
  "assistant/fullbody-view/kyuko_santa.webp": [0.005, 0.003, 0.995, 0.997, 0.585],
  "assistant/fullbody-view/kyuko_santa__angry.webp": [0.005, 0.003, 0.995, 0.997, 0.575],
  "assistant/fullbody-view/kyuko_santa__crying.webp": [0.006, 0.003, 0.994, 0.997, 0.513],
  "assistant/fullbody-view/kyuko_santa__excited.webp": [0.006, 0.003, 0.994, 0.997, 0.564],
  "assistant/fullbody-view/kyuko_santa__happy.webp": [0.006, 0.003, 0.994, 0.997, 0.556],
  "assistant/fullbody-view/kyuko_santa__normal.webp": [0.006, 0.003, 0.994, 0.997, 0.501],
  "assistant/fullbody-view/kyuko_santa__surprise.webp": [0.006, 0.003, 0.994, 0.997, 0.534],
  "assistant/fullbody-view/kyuko_santa__troubled.webp": [0.006, 0.003, 0.994, 0.997, 0.507],
  "assistant/fullbody-view/kyuko_santa__wink.webp": [0.006, 0.003, 0.994, 0.997, 0.513],
  "assistant/fullbody-view/kyuko_winter.webp": [0.003, 0.001, 0.997, 0.999, 0.271],
  "assistant/fullbody-view/kyuko_winter__angry.webp": [0.005, 0.002, 0.998, 0.998, 0.332],
  "assistant/fullbody-view/kyuko_winter__crying.webp": [0.003, 0.001, 0.997, 0.998, 0.273],
  "assistant/fullbody-view/kyuko_winter__excited.webp": [0.005, 0.001, 0.995, 0.999, 0.288],
  "assistant/fullbody-view/kyuko_winter__happy.webp": [0.005, 0.001, 0.995, 0.999, 0.297],
  "assistant/fullbody-view/kyuko_winter__normal.webp": [0.003, 0.001, 0.997, 0.999, 0.271],
  "assistant/fullbody-view/kyuko_winter__surprise.webp": [0.003, 0.001, 0.997, 0.999, 0.271],
  "assistant/fullbody-view/kyuko_winter__troubled.webp": [0.002, 0.001, 0.998, 0.999, 0.252],
  "assistant/fullbody-view/kyuko_winter__wink.webp": [0.003, 0.001, 0.997, 0.999, 0.29],
  "assistant/fullbody-view/momosuke_halloween.webp": [0.013, 0.003, 0.988, 0.993, 0.516],
  "assistant/fullbody-view/momosuke_halloween__angry.webp": [0.015, 0.007, 0.987, 0.993, 0.496],
  "assistant/fullbody-view/momosuke_halloween__crying.webp": [0.014, 0.007, 0.987, 0.994, 0.489],
  "assistant/fullbody-view/momosuke_halloween__excited.webp": [0.011, 0.006, 0.988, 0.994, 0.566],
  "assistant/fullbody-view/momosuke_halloween__happy.webp": [0.013, 0.006, 0.987, 0.993, 0.519],
  "assistant/fullbody-view/momosuke_halloween__normal.webp": [0.013, 0.007, 0.987, 0.993, 0.514],
  "assistant/fullbody-view/momosuke_halloween__surprise.webp": [0.014, 0.006, 0.986, 0.993, 0.462],
  "assistant/fullbody-view/momosuke_halloween__troubled.webp": [0.013, 0.007, 0.984, 0.993, 0.464],
  "assistant/fullbody-view/momosuke_halloween__wink.webp": [0.013, 0.006, 0.986, 0.994, 0.486],
  "assistant/fullbody-view/momosuke_santa.webp": [0.007, 0.003, 0.993, 0.997, 0.416],
  "assistant/fullbody-view/momosuke_santa__angry.webp": [0.006, 0.003, 0.994, 0.997, 0.42],
  "assistant/fullbody-view/momosuke_santa__crying.webp": [0.007, 0.003, 0.991, 0.997, 0.376],
  "assistant/fullbody-view/momosuke_santa__excited.webp": [0.006, 0.003, 0.994, 0.997, 0.49],
  "assistant/fullbody-view/momosuke_santa__happy.webp": [0.006, 0.003, 0.994, 0.997, 0.484],
  "assistant/fullbody-view/momosuke_santa__normal.webp": [0.007, 0.003, 0.993, 0.998, 0.422],
  "assistant/fullbody-view/momosuke_santa__surprise.webp": [0.005, 0.003, 0.995, 0.997, 0.503],
  "assistant/fullbody-view/momosuke_santa__troubled.webp": [0.007, 0.003, 0.993, 0.997, 0.376],
  "assistant/fullbody-view/momosuke_santa__wink.webp": [0.007, 0.003, 0.992, 0.997, 0.408],
  "assistant/fullbody-view/mua.webp": [0.007, 0.004, 0.993, 0.996, 0.481],
  "assistant/fullbody-view/mua__angry.webp": [0.005, 0.003, 0.995, 0.997, 0.477],
  "assistant/fullbody-view/mua__crying.webp": [0.005, 0.003, 0.995, 0.997, 0.477],
  "assistant/fullbody-view/mua__excited.webp": [0.005, 0.003, 0.995, 0.997, 0.478],
  "assistant/fullbody-view/mua__happy.webp": [0.005, 0.001, 1, 0.997, 0.478],
  "assistant/fullbody-view/mua__normal.webp": [0.005, 0.003, 0.995, 0.997, 0.478],
  "assistant/fullbody-view/mua__surprise.webp": [0.005, 0.003, 0.995, 0.997, 0.477],
  "assistant/fullbody-view/mua__troubled.webp": [0.005, 0.003, 0.995, 0.997, 0.477],
  "assistant/fullbody-view/mua__wink.webp": [0.005, 0.003, 0.995, 0.998, 0.491],
  "assistant/fullbody-view/mua_card-master.webp": [0.007, 0.004, 0.993, 0.997, 0.615],
  "assistant/fullbody-view/mua_card-master__angry.webp": [0.005, 0.002, 0.995, 0.999, 0.706],
  "assistant/fullbody-view/mua_card-master__crying.webp": [0.005, 0.003, 0.995, 0.997, 0.711],
  "assistant/fullbody-view/mua_card-master__excited.webp": [0.004, 0.001, 0.996, 0.999, 0.709],
  "assistant/fullbody-view/mua_card-master__happy.webp": [0.005, 0.001, 0.995, 1, 0.631],
  "assistant/fullbody-view/mua_card-master__normal.webp": [0.004, 0.003, 0.996, 0.999, 0.704],
  "assistant/fullbody-view/mua_card-master__surprise.webp": [0.037, 0.001, 0.963, 0.998, 0.747],
  "assistant/fullbody-view/mua_card-master__troubled.webp": [0.005, 0.001, 0.995, 0.998, 0.695],
  "assistant/fullbody-view/mua_card-master__wink.webp": [0.004, 0.003, 0.996, 0.999, 0.704],
  "assistant/fullbody-view/mua_halloween.webp": [0.005, 0.004, 0.995, 0.995, 0.578],
  "assistant/fullbody-view/mua_halloween__angry.webp": [0.005, 0.003, 0.995, 0.997, 0.492],
  "assistant/fullbody-view/mua_halloween__crying.webp": [0.005, 0.003, 0.995, 1, 0.494],
  "assistant/fullbody-view/mua_halloween__excited.webp": [0.005, 0.003, 0.995, 0.997, 0.492],
  "assistant/fullbody-view/mua_halloween__happy.webp": [0, 0.003, 1, 0.997, 0.507],
  "assistant/fullbody-view/mua_halloween__normal.webp": [0.005, 0.003, 0.995, 0.997, 0.494],
  "assistant/fullbody-view/mua_halloween__surprise.webp": [0.005, 0.003, 0.995, 0.997, 0.493],
  "assistant/fullbody-view/mua_halloween__troubled.webp": [0.005, 0.003, 0.995, 0.997, 0.494],
  "assistant/fullbody-view/mua_halloween__wink.webp": [0.005, 0.003, 0.995, 0.997, 0.492],
  "assistant/fullbody-view/mua_santa.webp": [0.005, 0.003, 0.995, 0.997, 0.475],
  "assistant/fullbody-view/mua_santa__angry.webp": [0.005, 0.003, 0.995, 0.997, 0.482],
  "assistant/fullbody-view/mua_santa__crying.webp": [0.005, 0.003, 0.995, 0.997, 0.479],
  "assistant/fullbody-view/mua_santa__excited.webp": [0.005, 0.003, 0.995, 0.997, 0.48],
  "assistant/fullbody-view/mua_santa__happy.webp": [0.005, 0.003, 0.995, 0.997, 0.476],
  "assistant/fullbody-view/mua_santa__normal.webp": [0.005, 0.003, 0.995, 0.997, 0.475],
  "assistant/fullbody-view/mua_santa__surprise.webp": [0.007, 0.003, 0.995, 0.998, 0.475],
  "assistant/fullbody-view/mua_santa__troubled.webp": [0.005, 0.003, 0.995, 0.997, 0.48],
  "assistant/fullbody-view/mua_santa__wink.webp": [0.005, 0.003, 0.995, 0.998, 0.475],
  "assistant/fullbody-view/sorashido.webp": [0.005, 0.008, 0.997, 0.996, 0.375],
  "assistant/fullbody-view/sorashido__angry.webp": [0.005, 0.01, 0.995, 0.996, 0.375],
  "assistant/fullbody-view/sorashido__crying.webp": [0.005, 0.01, 0.995, 0.995, 0.375],
  "assistant/fullbody-view/sorashido__excited.webp": [0.005, 0.01, 0.995, 0.994, 0.375],
  "assistant/fullbody-view/sorashido__happy.webp": [0.005, 0.009, 0.995, 0.995, 0.375],
  "assistant/fullbody-view/sorashido__normal.webp": [0.005, 0.008, 0.997, 0.996, 0.375],
  "assistant/fullbody-view/sorashido__surprise.webp": [0.005, 0.01, 0.997, 0.995, 0.375],
  "assistant/fullbody-view/sorashido__troubled.webp": [0.005, 0.01, 0.995, 0.994, 0.375],
  "assistant/fullbody-view/sorashido__wink.webp": [0.005, 0.011, 0.997, 0.994, 0.375],
  "assistant/fullbody-view/sorashido_hosei.webp": [0.012, 0.006, 0.988, 0.997, 0.533],
  "assistant/fullbody-view/sorashido_hosei__angry.webp": [0.006, 0.001, 0.994, 0.997, 0.463],
  "assistant/fullbody-view/sorashido_hosei__crying.webp": [0.006, 0, 0.993, 0.997, 0.443],
  "assistant/fullbody-view/sorashido_hosei__excited.webp": [0.006, 0.002, 0.994, 0.997, 0.506],
  "assistant/fullbody-view/sorashido_hosei__happy.webp": [0.006, 0.002, 0.994, 0.997, 0.475],
  "assistant/fullbody-view/sorashido_hosei__normal.webp": [0.005, 0.003, 0.996, 0.997, 0.527],
  "assistant/fullbody-view/sorashido_hosei__surprise.webp": [0.004, 0.003, 0.993, 0.997, 0.499],
  "assistant/fullbody-view/sorashido_hosei__troubled.webp": [0.007, 0.003, 0.994, 0.997, 0.474],
  "assistant/fullbody-view/sorashido_hosei__wink.webp": [0.005, 0.003, 0.995, 0.998, 0.411],
  "assistant/fullbody-view/sorashido_santa.webp": [0.007, 0.003, 0.993, 0.998, 0.346],
  "assistant/fullbody-view/sorashido_santa__angry.webp": [0.008, 0.003, 0.992, 0.997, 0.317],
  "assistant/fullbody-view/sorashido_santa__crying.webp": [0.01, 0.003, 0.99, 0.997, 0.255],
  "assistant/fullbody-view/sorashido_santa__excited.webp": [0.007, 0.003, 0.993, 0.997, 0.361],
  "assistant/fullbody-view/sorashido_santa__happy.webp": [0.007, 0.003, 0.993, 0.997, 0.357],
  "assistant/fullbody-view/sorashido_santa__normal.webp": [0.008, 0.003, 0.992, 0.997, 0.334],
  "assistant/fullbody-view/sorashido_santa__surprise.webp": [0.008, 0.003, 0.992, 0.997, 0.349],
  "assistant/fullbody-view/sorashido_santa__troubled.webp": [0.008, 0.003, 0.992, 0.997, 0.329],
  "assistant/fullbody-view/sorashido_santa__wink.webp": [0.007, 0.003, 0.993, 0.997, 0.367],
  "assistant/halloween/kiki_angry.webp": [0.076, 0, 0.93, 1, 1],
  "assistant/halloween/kiki_crying.webp": [0.069, 0, 0.968, 1, 1],
  "assistant/halloween/kiki_excited.webp": [0.03, 0, 0.99, 1, 1],
  "assistant/halloween/kiki_happy.webp": [0.074, 0.001, 0.942, 1, 1],
  "assistant/halloween/kiki_normal.webp": [0.071, 0.004, 0.943, 1, 1],
  "assistant/halloween/kiki_surprise.webp": [0.044, 0.002, 0.963, 1, 1],
  "assistant/halloween/kiki_troubled.webp": [0.067, 0, 0.961, 1, 1],
  "assistant/halloween/kiki_wink.webp": [0.045, 0.001, 0.953, 1, 1],
  "assistant/halloween/momosuke_angry.webp": [0, 0, 1, 1, 1],
  "assistant/halloween/momosuke_crying.webp": [0, 0, 1, 1, 1],
  "assistant/halloween/momosuke_excited.webp": [0, 0, 1, 1, 1],
  "assistant/halloween/momosuke_happy.webp": [0, 0, 1, 1, 1],
  "assistant/halloween/momosuke_normal.webp": [0, 0, 1, 1, 1],
  "assistant/halloween/momosuke_surprise.webp": [0, 0, 1, 1, 1],
  "assistant/halloween/momosuke_troubled.webp": [0.007, 0, 1, 1, 1],
  "assistant/halloween/momosuke_wink.webp": [0, 0, 1, 1, 1],
  "assistant/halloween/myua_angry.webp": [0.014, 0.028, 1, 1, 0.75],
  "assistant/halloween/myua_crying.webp": [0.017, 0.026, 1, 1, 0.75],
  "assistant/halloween/myua_excited.webp": [0.009, 0.03, 1, 1, 0.75],
  "assistant/halloween/myua_happy.webp": [0, 0.016, 1, 1, 0.75],
  "assistant/halloween/myua_normal.webp": [0.02, 0.024, 1, 1, 0.75],
  "assistant/halloween/myua_surprise.webp": [0.018, 0.025, 1, 1, 0.75],
  "assistant/halloween/myua_troubled.webp": [0.02, 0.024, 1, 1, 0.75],
  "assistant/halloween/myua_wink.webp": [0.02, 0.025, 1, 1, 0.75],
  "assistant/hosei/sorashido_angry.webp": [0, 0, 1, 1, 0.75],
  "assistant/hosei/sorashido_crying.webp": [0, 0, 1, 1, 0.75],
  "assistant/hosei/sorashido_excited.webp": [0, 0.01, 1, 1, 0.75],
  "assistant/hosei/sorashido_happy.webp": [0, 0.012, 1, 1, 0.75],
  "assistant/hosei/sorashido_normal.webp": [0, 0.002, 1, 1, 0.75],
  "assistant/hosei/sorashido_surprise.webp": [0, 0, 1, 1, 0.75],
  "assistant/hosei/sorashido_troubled.webp": [0, 0.01, 1, 1, 0.75],
  "assistant/hosei/sorashido_wink.webp": [0.068, 0.041, 1, 1, 0.75],
  "assistant/kiki_angry.webp": [0.313, 0.01, 0.686, 1, 1.5],
  "assistant/kiki_crying.webp": [0.313, 0.014, 0.685, 1, 1.5],
  "assistant/kiki_excited.webp": [0.323, 0.011, 0.684, 1, 1.5],
  "assistant/kiki_happy.webp": [0.316, 0.014, 0.689, 1, 1.5],
  "assistant/kiki_normal.webp": [0.31, 0.016, 0.703, 1, 1.5],
  "assistant/kiki_surprise.webp": [0.311, 0.01, 0.691, 1, 1.5],
  "assistant/kiki_troubled.webp": [0.313, 0.009, 0.688, 1, 1.5],
  "assistant/kiki_wink.webp": [0.318, 0.006, 0.69, 1, 1.5],
  "assistant/kyuko_angry.webp": [0, 0.08, 1, 1, 0.75],
  "assistant/kyuko_crying.webp": [0.007, 0.091, 1, 1, 0.75],
  "assistant/kyuko_excited.webp": [0, 0, 1, 1, 0.749],
  "assistant/kyuko_happy.webp": [0, 0.091, 0.943, 1, 0.75],
  "assistant/kyuko_normal.webp": [0, 0.091, 0.945, 1, 0.749],
  "assistant/kyuko_surprise.webp": [0.038, 0.09, 0.949, 1, 0.75],
  "assistant/kyuko_troubled.webp": [0.06, 0.091, 0.948, 1, 0.75],
  "assistant/kyuko_wink.webp": [0, 0.091, 0.993, 1, 0.749],
  "assistant/momosuke_angry.webp": [0.023, 0.006, 0.994, 1, 1],
  "assistant/momosuke_crying.webp": [0.047, 0.004, 0.963, 1, 1],
  "assistant/momosuke_excited.webp": [0.02, 0.012, 1, 1, 1],
  "assistant/momosuke_happy.webp": [0.053, 0.027, 0.982, 1, 1],
  "assistant/momosuke_normal.webp": [0.049, 0.018, 0.988, 1, 1],
  "assistant/momosuke_surprise.webp": [0.035, 0.014, 0.986, 1, 1],
  "assistant/momosuke_troubled.webp": [0.063, 0.018, 0.959, 1, 1],
  "assistant/momosuke_wink.webp": [0, 0.014, 1, 1, 1],
  "assistant/myua_angry.webp": [0.26, 0.046, 0.757, 1, 1.5],
  "assistant/myua_crying.webp": [0.261, 0.046, 0.757, 1, 1.5],
  "assistant/myua_excited.webp": [0.26, 0.049, 0.757, 1, 1.5],
  "assistant/myua_happy.webp": [0.239, 0.041, 0.745, 1, 1.5],
  "assistant/myua_normal.webp": [0.26, 0.045, 0.757, 1, 1.5],
  "assistant/myua_surprise.webp": [0.261, 0.045, 0.757, 1, 1.5],
  "assistant/myua_troubled.webp": [0.26, 0.046, 0.757, 1, 1.5],
  "assistant/myua_wink.webp": [0.247, 0.046, 0.758, 1, 1.5],
  "assistant/newyear/atsu_angry.webp": [0.072, 0.03, 0.928, 0.979, 0.333],
  "assistant/newyear/atsu_crying.webp": [0.073, 0.002, 0.971, 0.995, 0.333],
  "assistant/newyear/atsu_excited.webp": [0.012, 0.002, 0.979, 0.993, 0.333],
  "assistant/newyear/atsu_happy.webp": [0.033, 0.003, 0.974, 0.989, 0.333],
  "assistant/newyear/atsu_normal.webp": [0.086, 0.003, 0.945, 0.988, 0.333],
  "assistant/newyear/atsu_surprise.webp": [0.015, 0.001, 0.986, 0.994, 0.333],
  "assistant/newyear/atsu_troubled.webp": [0.012, 0.003, 0.989, 0.995, 0.333],
  "assistant/newyear/atsu_wink.webp": [0.014, 0.025, 0.989, 0.977, 0.333],
  "assistant/newyear/dra_angry.webp": [0.135, 0.12, 0.828, 0.852, 1],
  "assistant/newyear/dra_crying.webp": [0.136, 0.121, 0.827, 0.846, 1],
  "assistant/newyear/dra_excited.webp": [0.136, 0.122, 0.827, 0.845, 1],
  "assistant/newyear/dra_happy.webp": [0.135, 0.12, 0.833, 0.847, 1],
  "assistant/newyear/dra_normal.webp": [0.135, 0.121, 0.829, 0.845, 1],
  "assistant/newyear/dra_surprise.webp": [0.132, 0.122, 0.833, 0.846, 1],
  "assistant/newyear/dra_troubled.webp": [0.135, 0.121, 0.83, 0.847, 1],
  "assistant/newyear/dra_wink.webp": [0.132, 0.12, 0.831, 0.848, 1],
  "assistant/newyear/erubin_angry.webp": [0.018, 0.005, 0.978, 0.995, 0.333],
  "assistant/newyear/erubin_crying.webp": [0.047, 0.028, 0.954, 0.993, 0.333],
  "assistant/newyear/erubin_excited.webp": [0.012, 0.005, 0.982, 0.991, 0.333],
  "assistant/newyear/erubin_happy.webp": [0.008, 0.007, 0.986, 0.99, 0.333],
  "assistant/newyear/erubin_normal.webp": [0.015, 0.006, 0.97, 0.993, 0.333],
  "assistant/newyear/erubin_surprise.webp": [0.01, 0.008, 0.992, 0.987, 0.333],
  "assistant/newyear/erubin_troubled.webp": [0.05, 0.037, 0.954, 0.995, 0.333],
  "assistant/newyear/erubin_wink.webp": [0.026, 0.006, 0.974, 0.993, 0.333],
  "assistant/newyear/kiki_angry.webp": [0.057, 0.048, 0.953, 0.966, 0.333],
  "assistant/newyear/kiki_crying.webp": [0.169, 0.048, 0.82, 0.968, 0.333],
  "assistant/newyear/kiki_excited.webp": [0.059, 0.047, 0.919, 0.963, 0.333],
  "assistant/newyear/kiki_happy.webp": [0.156, 0.047, 0.823, 0.972, 0.333],
  "assistant/newyear/kiki_normal.webp": [0.101, 0.049, 0.859, 0.967, 0.333],
  "assistant/newyear/kiki_surprise.webp": [0.088, 0.046, 0.91, 0.968, 0.333],
  "assistant/newyear/kiki_troubled.webp": [0.131, 0.047, 0.829, 0.965, 0.333],
  "assistant/newyear/kiki_wink.webp": [0.097, 0.043, 0.855, 0.963, 0.333],
  "assistant/newyear/kyuko_angry.webp": [0.008, 0.013, 0.994, 0.986, 0.333],
  "assistant/newyear/kyuko_crying.webp": [0.084, 0.012, 0.912, 0.991, 0.333],
  "assistant/newyear/kyuko_excited.webp": [0.036, 0.013, 0.964, 0.992, 0.333],
  "assistant/newyear/kyuko_happy.webp": [0.011, 0.015, 0.924, 0.988, 0.333],
  "assistant/newyear/kyuko_normal.webp": [0.084, 0.015, 0.858, 0.986, 0.333],
  "assistant/newyear/kyuko_surprise.webp": [0.028, 0.016, 0.907, 0.993, 0.333],
  "assistant/newyear/kyuko_troubled.webp": [0.084, 0.016, 0.888, 0.997, 0.333],
  "assistant/newyear/kyuko_wink.webp": [0.036, 0.013, 0.964, 0.993, 0.333],
  "assistant/newyear/momosuke_angry.webp": [0.032, 0.012, 0.983, 0.964, 0.333],
  "assistant/newyear/momosuke_crying.webp": [0.028, 0.011, 0.971, 0.961, 0.333],
  "assistant/newyear/momosuke_excited.webp": [0.014, 0.038, 0.989, 0.965, 0.333],
  "assistant/newyear/momosuke_happy.webp": [0.015, 0.02, 0.988, 0.971, 0.333],
  "assistant/newyear/momosuke_normal.webp": [0.026, 0.015, 0.982, 0.977, 0.333],
  "assistant/newyear/momosuke_surprise.webp": [0.019, 0.015, 0.983, 0.965, 0.333],
  "assistant/newyear/momosuke_troubled.webp": [0.026, 0.01, 0.979, 0.981, 0.333],
  "assistant/newyear/momosuke_wink.webp": [0.026, 0.009, 0.993, 0.982, 0.333],
  "assistant/newyear/myua_angry.webp": [0.008, 0.03, 0.992, 0.939, 0.333],
  "assistant/newyear/myua_crying.webp": [0.01, 0.029, 0.982, 0.965, 0.333],
  "assistant/newyear/myua_excited.webp": [0.011, 0.029, 0.988, 0.95, 0.333],
  "assistant/newyear/myua_happy.webp": [0.008, 0.027, 0.992, 0.97, 0.333],
  "assistant/newyear/myua_normal.webp": [0.011, 0.03, 0.985, 0.948, 0.333],
  "assistant/newyear/myua_surprise.webp": [0.011, 0.029, 0.99, 0.949, 0.333],
  "assistant/newyear/myua_troubled.webp": [0.017, 0.031, 0.983, 0.937, 0.333],
  "assistant/newyear/myua_wink.webp": [0.01, 0.032, 0.992, 0.948, 0.333],
  "assistant/newyear/sorashido_angry.webp": [0.081, 0.02, 0.913, 0.989, 0.333],
  "assistant/newyear/sorashido_crying.webp": [0.134, 0.02, 0.841, 0.987, 0.333],
  "assistant/newyear/sorashido_excited.webp": [0.015, 0.015, 0.979, 0.99, 0.333],
  "assistant/newyear/sorashido_happy.webp": [0.011, 0.012, 0.986, 0.989, 0.333],
  "assistant/newyear/sorashido_normal.webp": [0.075, 0.022, 0.956, 0.993, 0.333],
  "assistant/newyear/sorashido_surprise.webp": [0.008, 0.016, 0.974, 0.986, 0.333],
  "assistant/newyear/sorashido_troubled.webp": [0.079, 0.023, 0.887, 0.99, 0.333],
  "assistant/newyear/sorashido_wink.webp": [0.052, 0.017, 0.959, 0.984, 0.333],
  "assistant/santa/atsu_angry.webp": [0.008, 0.003, 0.992, 0.997, 0.301],
  "assistant/santa/atsu_crying.webp": [0.009, 0.002, 0.99, 0.997, 0.282],
  "assistant/santa/atsu_excited.webp": [0.009, 0.003, 0.991, 0.997, 0.329],
  "assistant/santa/atsu_happy.webp": [0.007, 0.002, 0.993, 0.997, 0.392],
  "assistant/santa/atsu_normal.webp": [0.012, 0.003, 0.988, 0.997, 0.246],
  "assistant/santa/atsu_surprise.webp": [0.007, 0.003, 0.993, 0.997, 0.399],
  "assistant/santa/atsu_troubled.webp": [0.008, 0.003, 0.992, 0.997, 0.339],
  "assistant/santa/atsu_wink.webp": [0.008, 0.003, 0.992, 0.997, 0.338],
  "assistant/santa/dra_angry.webp": [0.104, 0.105, 0.919, 0.912, 1],
  "assistant/santa/dra_crying.webp": [0.105, 0.105, 0.919, 0.912, 1],
  "assistant/santa/dra_excited.webp": [0.102, 0.102, 0.918, 0.911, 1],
  "assistant/santa/dra_happy.webp": [0.105, 0.104, 0.919, 0.911, 1],
  "assistant/santa/dra_normal.webp": [0.106, 0.107, 0.919, 0.912, 1],
  "assistant/santa/dra_surprise.webp": [0.132, 0.085, 0.895, 0.956, 1],
  "assistant/santa/dra_troubled.webp": [0.106, 0.103, 0.92, 0.911, 1],
  "assistant/santa/dra_wink.webp": [0.092, 0.087, 0.915, 0.916, 1],
  "assistant/santa/erubin_angry.webp": [0.005, 0.003, 0.995, 0.997, 0.543],
  "assistant/santa/erubin_crying.webp": [0.006, 0.003, 0.993, 0.997, 0.457],
  "assistant/santa/erubin_excited.webp": [0.005, 0.003, 0.995, 0.997, 0.655],
  "assistant/santa/erubin_happy.webp": [0.006, 0.003, 0.995, 0.997, 0.513],
  "assistant/santa/erubin_normal.webp": [0.006, 0.003, 0.994, 0.997, 0.458],
  "assistant/santa/erubin_surprise.webp": [0.005, 0.003, 0.995, 0.997, 0.659],
  "assistant/santa/erubin_troubled.webp": [0.006, 0.003, 0.994, 0.997, 0.492],
  "assistant/santa/erubin_wink.webp": [0.006, 0.003, 0.994, 0.997, 0.494],
  "assistant/santa/kiki_angry.webp": [0.007, 0.002, 0.993, 0.998, 0.327],
  "assistant/santa/kiki_crying.webp": [0.006, 0.002, 0.993, 0.998, 0.328],
  "assistant/santa/kiki_excited.webp": [0.007, 0.002, 0.993, 0.998, 0.321],
  "assistant/santa/kiki_happy.webp": [0.007, 0.002, 0.993, 0.998, 0.321],
  "assistant/santa/kiki_normal.webp": [0.008, 0.002, 0.992, 0.998, 0.304],
  "assistant/santa/kiki_surprise.webp": [0.007, 0.002, 0.994, 0.998, 0.328],
  "assistant/santa/kiki_troubled.webp": [0.007, 0.002, 0.993, 0.998, 0.31],
  "assistant/santa/kiki_wink.webp": [0.008, 0.002, 0.992, 0.998, 0.305],
  "assistant/santa/kyuko_angry.webp": [0.005, 0.003, 0.994, 0.997, 0.575],
  "assistant/santa/kyuko_crying.webp": [0.006, 0.003, 0.994, 0.997, 0.513],
  "assistant/santa/kyuko_excited.webp": [0.006, 0.003, 0.994, 0.997, 0.564],
  "assistant/santa/kyuko_happy.webp": [0.006, 0.003, 0.994, 0.997, 0.556],
  "assistant/santa/kyuko_normal.webp": [0.007, 0.003, 0.993, 0.997, 0.501],
  "assistant/santa/kyuko_surprise.webp": [0.006, 0.003, 0.994, 0.997, 0.535],
  "assistant/santa/kyuko_troubled.webp": [0.006, 0.002, 0.994, 0.997, 0.507],
  "assistant/santa/kyuko_wink.webp": [0.006, 0.003, 0.994, 0.997, 0.513],
  "assistant/santa/momosuke_angry.webp": [0.007, 0.003, 0.994, 0.997, 0.42],
  "assistant/santa/momosuke_crying.webp": [0.007, 0.003, 0.992, 0.997, 0.376],
  "assistant/santa/momosuke_excited.webp": [0.006, 0.003, 0.994, 0.997, 0.49],
  "assistant/santa/momosuke_happy.webp": [0.006, 0.003, 0.994, 0.997, 0.483],
  "assistant/santa/momosuke_normal.webp": [0.007, 0.003, 0.993, 0.997, 0.422],
  "assistant/santa/momosuke_surprise.webp": [0.006, 0.003, 0.994, 0.997, 0.503],
  "assistant/santa/momosuke_troubled.webp": [0.007, 0.003, 0.993, 0.997, 0.376],
  "assistant/santa/momosuke_wink.webp": [0.007, 0.003, 0.993, 0.997, 0.408],
  "assistant/santa/myua_angry.webp": [0.006, 0.003, 0.994, 0.997, 0.482],
  "assistant/santa/myua_crying.webp": [0.005, 0.003, 0.994, 0.997, 0.478],
  "assistant/santa/myua_excited.webp": [0.006, 0.003, 0.995, 0.997, 0.48],
  "assistant/santa/myua_happy.webp": [0.005, 0.003, 0.994, 0.997, 0.476],
  "assistant/santa/myua_normal.webp": [0.006, 0.003, 0.994, 0.997, 0.475],
  "assistant/santa/myua_surprise.webp": [0.006, 0.003, 0.995, 0.997, 0.475],
  "assistant/santa/myua_troubled.webp": [0.006, 0.003, 0.995, 0.997, 0.48],
  "assistant/santa/myua_wink.webp": [0.005, 0.003, 0.994, 0.997, 0.475],
  "assistant/santa/sorashido_angry.webp": [0.008, 0.002, 0.992, 0.998, 0.317],
  "assistant/santa/sorashido_crying.webp": [0.01, 0.003, 0.99, 0.997, 0.255],
  "assistant/santa/sorashido_excited.webp": [0.007, 0.002, 0.993, 0.998, 0.361],
  "assistant/santa/sorashido_happy.webp": [0.006, 0.002, 0.994, 0.998, 0.357],
  "assistant/santa/sorashido_normal.webp": [0.007, 0.003, 0.992, 0.997, 0.334],
  "assistant/santa/sorashido_surprise.webp": [0.007, 0.002, 0.993, 0.997, 0.349],
  "assistant/santa/sorashido_troubled.webp": [0.007, 0.003, 0.993, 0.997, 0.329],
  "assistant/santa/sorashido_wink.webp": [0.006, 0.002, 0.993, 0.998, 0.367],
  "assistant/sekiyuou/erubin_angry.webp": [0.003, 0.01, 0.997, 1, 0.75],
  "assistant/sekiyuou/erubin_crying.webp": [0.003, 0.02, 0.997, 1, 0.75],
  "assistant/sekiyuou/erubin_excited.webp": [0.003, 0.014, 0.997, 1, 0.75],
  "assistant/sekiyuou/erubin_happy.webp": [0.003, 0.023, 0.997, 1, 0.75],
  "assistant/sekiyuou/erubin_normal.webp": [0, 0.012, 1, 1, 0.75],
  "assistant/sekiyuou/erubin_surprise.webp": [0.003, 0.023, 0.997, 1, 0.75],
  "assistant/sekiyuou/erubin_troubled.webp": [0.003, 0.021, 0.997, 1, 0.75],
  "assistant/sekiyuou/erubin_wink.webp": [0.003, 0.02, 0.997, 1, 0.75],
  "assistant/sorashido_angry.webp": [0.133, 0.072, 0.938, 1, 0.75],
  "assistant/sorashido_crying.webp": [0.021, 0.072, 0.977, 1, 0.75],
  "assistant/sorashido_excited.webp": [0.016, 0.074, 1, 1, 0.75],
  "assistant/sorashido_happy.webp": [0.076, 0.074, 0.893, 1, 0.75],
  "assistant/sorashido_normal.webp": [0.047, 0.07, 1, 1, 0.75],
  "assistant/sorashido_surprise.webp": [0.003, 0.072, 1, 1, 0.75],
  "assistant/sorashido_troubled.webp": [0, 0.07, 1, 1, 0.75],
  "assistant/sorashido_wink.webp": [0.073, 0.072, 1, 1, 0.75],
  "assistant/stand-card-master/myua_angry.webp": [0.017, 0.011, 0.981, 1, 1.425],
  "assistant/stand-card-master/myua_crying.webp": [0.006, 0.014, 0.976, 1, 1.425],
  "assistant/stand-card-master/myua_excited.webp": [0.019, 0.009, 0.994, 1, 1.425],
  "assistant/stand-card-master/myua_happy.webp": [0.057, 0.009, 0.912, 1, 1.425],
  "assistant/stand-card-master/myua_normal.webp": [0.03, 0.011, 0.993, 1, 1.425],
  "assistant/stand-card-master/myua_surprise.webp": [0.023, 0.01, 0.971, 1, 1.425],
  "assistant/stand-card-master/myua_troubled.webp": [0.037, 0.01, 0.974, 1, 1.425],
  "assistant/stand-card-master/myua_wink.webp": [0.035, 0.013, 0.99, 1, 1.425],
  "assistant/stand-halloween/kiki_angry.webp": [0.156, 0.002, 0.788, 1, 0.963],
  "assistant/stand-halloween/kiki_crying.webp": [0.137, 0.019, 0.837, 1, 0.963],
  "assistant/stand-halloween/kiki_excited.webp": [0.007, 0.04, 0.993, 1, 0.963],
  "assistant/stand-halloween/kiki_happy.webp": [0.113, 0, 0.862, 1, 0.963],
  "assistant/stand-halloween/kiki_normal.webp": [0.143, 0, 0.802, 1, 0.963],
  "assistant/stand-halloween/kiki_surprise.webp": [0.144, 0.026, 0.799, 1, 0.963],
  "assistant/stand-halloween/kiki_troubled.webp": [0.126, 0.01, 0.841, 1, 0.963],
  "assistant/stand-halloween/kiki_wink.webp": [0.125, 0.012, 0.837, 1, 0.963],
  "assistant/stand-halloween/momosuke_angry.webp": [0.095, 0.018, 0.909, 1, 0.952],
  "assistant/stand-halloween/momosuke_crying.webp": [0.092, 0.009, 0.861, 1, 0.952],
  "assistant/stand-halloween/momosuke_excited.webp": [0.039, 0.025, 0.974, 1, 0.952],
  "assistant/stand-halloween/momosuke_happy.webp": [0.047, 0.018, 0.992, 1, 0.952],
  "assistant/stand-halloween/momosuke_normal.webp": [0.008, 0.027, 0.939, 1, 0.952],
  "assistant/stand-halloween/momosuke_surprise.webp": [0.056, 0.029, 0.879, 1, 0.952],
  "assistant/stand-halloween/momosuke_troubled.webp": [0.096, 0.015, 0.858, 1, 0.952],
  "assistant/stand-halloween/momosuke_wink.webp": [0.088, 0.024, 0.978, 1, 0.952],
  "assistant/stand-halloween/myua_angry.webp": [0.046, 0.021, 0.954, 1, 0.883],
  "assistant/stand-halloween/myua_crying.webp": [0.027, 0.013, 0.949, 1, 0.883],
  "assistant/stand-halloween/myua_excited.webp": [0.02, 0.005, 0.954, 1, 0.883],
  "assistant/stand-halloween/myua_happy.webp": [0.017, 0.01, 0.995, 1, 0.883],
  "assistant/stand-halloween/myua_normal.webp": [0.012, 0.011, 0.958, 1, 0.883],
  "assistant/stand-halloween/myua_surprise.webp": [0.006, 0.005, 0.961, 1, 0.883],
  "assistant/stand-halloween/myua_troubled.webp": [0.012, 0.013, 0.956, 1, 0.883],
  "assistant/stand-halloween/myua_wink.webp": [0.016, 0.012, 0.957, 1, 0.883],
  "assistant/stand-hosei/sorashido_angry.webp": [0.122, 0.049, 0.721, 1, 1.353],
  "assistant/stand-hosei/sorashido_crying.webp": [0.14, 0.049, 0.764, 1, 1.353],
  "assistant/stand-hosei/sorashido_excited.webp": [0.063, 0.009, 0.993, 1, 1.353],
  "assistant/stand-hosei/sorashido_happy.webp": [0.029, 0.057, 0.889, 1, 1.353],
  "assistant/stand-hosei/sorashido_normal.webp": [0.092, 0.053, 0.869, 1, 1.353],
  "assistant/stand-hosei/sorashido_surprise.webp": [0.095, 0.057, 0.908, 1, 1.353],
  "assistant/stand-hosei/sorashido_troubled.webp": [0.007, 0.058, 0.903, 1, 1.353],
  "assistant/stand-hosei/sorashido_wink.webp": [0.132, 0.054, 0.712, 1, 1.353],
  "assistant/stand-normal/atsu_angry.webp": [0.129, 0.014, 0.836, 1, 1.021],
  "assistant/stand-normal/atsu_crying.webp": [0.115, 0.029, 0.762, 1, 1.021],
  "assistant/stand-normal/atsu_excited.webp": [0.098, 0.021, 0.948, 1, 1.021],
  "assistant/stand-normal/atsu_happy.webp": [0.087, 0.021, 0.815, 1, 1.021],
  "assistant/stand-normal/atsu_normal.webp": [0.014, 0.021, 0.78, 1, 1.021],
  "assistant/stand-normal/atsu_surprise.webp": [0.056, 0.014, 0.811, 1, 1.021],
  "assistant/stand-normal/atsu_troubled.webp": [0.07, 0.014, 0.867, 1, 1.021],
  "assistant/stand-normal/atsu_wink.webp": [0.066, 0.021, 0.99, 1, 1.021],
  "assistant/stand-normal/erubin_angry.webp": [0.181, 0.144, 0.789, 1, 1.107],
  "assistant/stand-normal/erubin_crying.webp": [0.098, 0.157, 0.912, 1, 1.107],
  "assistant/stand-normal/erubin_excited.webp": [0.011, 0.011, 0.884, 1, 1.107],
  "assistant/stand-normal/erubin_happy.webp": [0.13, 0.143, 0.961, 1, 1.107],
  "assistant/stand-normal/erubin_normal.webp": [0.118, 0.146, 0.855, 1, 1.107],
  "assistant/stand-normal/erubin_surprise.webp": [0.016, 0.146, 0.99, 1, 1.107],
  "assistant/stand-normal/erubin_troubled.webp": [0.043, 0.158, 0.872, 1, 1.107],
  "assistant/stand-normal/erubin_wink.webp": [0.068, 0.142, 0.858, 1, 1.107],
  "assistant/stand-normal/kiki_angry.webp": [0.115, 0.011, 0.82, 1, 0.877],
  "assistant/stand-normal/kiki_crying.webp": [0.226, 0.007, 0.704, 1, 0.877],
  "assistant/stand-normal/kiki_excited.webp": [0.008, 0.048, 0.992, 1, 0.877],
  "assistant/stand-normal/kiki_happy.webp": [0.201, 0.014, 0.686, 1, 0.877],
  "assistant/stand-normal/kiki_normal.webp": [0.188, 0.017, 0.709, 1, 0.877],
  "assistant/stand-normal/kiki_surprise.webp": [0.227, 0.022, 0.704, 1, 0.877],
  "assistant/stand-normal/kiki_troubled.webp": [0.196, 0.029, 0.759, 1, 0.877],
  "assistant/stand-normal/kiki_wink.webp": [0.113, 0.009, 0.828, 1, 0.877],
  "assistant/stand-normal/kyuko_angry.webp": [0.036, 0.074, 0.989, 1, 0.747],
  "assistant/stand-normal/kyuko_crying.webp": [0.114, 0.086, 0.871, 1, 0.747],
  "assistant/stand-normal/kyuko_excited.webp": [0.009, 0.008, 0.776, 1, 0.747],
  "assistant/stand-normal/kyuko_happy.webp": [0.127, 0.088, 0.842, 1, 0.747],
  "assistant/stand-normal/kyuko_normal.webp": [0.058, 0.089, 0.813, 1, 0.747],
  "assistant/stand-normal/kyuko_surprise.webp": [0.106, 0.087, 0.805, 1, 0.747],
  "assistant/stand-normal/kyuko_troubled.webp": [0.137, 0.093, 0.817, 1, 0.747],
  "assistant/stand-normal/kyuko_wink.webp": [0.083, 0.088, 0.878, 1, 0.747],
  "assistant/stand-normal/momosuke_angry.webp": [0.132, 0.026, 0.855, 1, 0.919],
  "assistant/stand-normal/momosuke_crying.webp": [0.082, 0.008, 0.965, 1, 0.919],
  "assistant/stand-normal/momosuke_excited.webp": [0.041, 0.026, 0.968, 1, 0.919],
  "assistant/stand-normal/momosuke_happy.webp": [0.019, 0.02, 0.978, 1, 0.919],
  "assistant/stand-normal/momosuke_normal.webp": [0.019, 0.022, 0.875, 1, 0.919],
  "assistant/stand-normal/momosuke_surprise.webp": [0.009, 0.024, 0.911, 1, 0.919],
  "assistant/stand-normal/momosuke_troubled.webp": [0.134, 0.03, 0.857, 1, 0.919],
  "assistant/stand-normal/momosuke_wink.webp": [0.073, 0.024, 0.991, 1, 0.919],
  "assistant/stand-normal/myua_angry.webp": [0.024, 0.046, 0.951, 1, 0.842],
  "assistant/stand-normal/myua_crying.webp": [0.023, 0.05, 0.952, 1, 0.842],
  "assistant/stand-normal/myua_excited.webp": [0.023, 0.05, 0.954, 1, 0.842],
  "assistant/stand-normal/myua_happy.webp": [0.006, 0.005, 0.994, 1, 0.842],
  "assistant/stand-normal/myua_normal.webp": [0.023, 0.049, 0.951, 1, 0.842],
  "assistant/stand-normal/myua_surprise.webp": [0.017, 0.044, 0.956, 1, 0.842],
  "assistant/stand-normal/myua_troubled.webp": [0.015, 0.044, 0.956, 1, 0.842],
  "assistant/stand-normal/myua_wink.webp": [0.02, 0.054, 0.955, 1, 0.842],
  "assistant/stand-normal/sorashido_angry.webp": [0.013, 0.013, 0.988, 1, 0.947],
  "assistant/stand-normal/sorashido_crying.webp": [0.016, 0.015, 0.981, 1, 0.947],
  "assistant/stand-normal/sorashido_excited.webp": [0.012, 0.013, 0.98, 1, 0.947],
  "assistant/stand-normal/sorashido_happy.webp": [0.013, 0.012, 0.981, 1, 0.947],
  "assistant/stand-normal/sorashido_normal.webp": [0.014, 0.014, 0.984, 1, 0.947],
  "assistant/stand-normal/sorashido_surprise.webp": [0.013, 0.017, 0.981, 1, 0.947],
  "assistant/stand-normal/sorashido_troubled.webp": [0.015, 0.012, 0.981, 1, 0.947],
  "assistant/stand-normal/sorashido_wink.webp": [0.016, 0.012, 0.988, 1, 0.947],
  "assistant/stand-santa/atsu_angry.webp": [0.186, 0.01, 0.789, 1, 1.082],
  "assistant/stand-santa/atsu_crying.webp": [0.127, 0.007, 0.791, 1, 1.082],
  "assistant/stand-santa/atsu_excited.webp": [0.064, 0.013, 0.892, 1, 1.082],
  "assistant/stand-santa/atsu_happy.webp": [0.044, 0.01, 0.757, 1, 1.082],
  "assistant/stand-santa/atsu_normal.webp": [0.153, 0.01, 0.756, 1, 1.082],
  "assistant/stand-santa/atsu_surprise.webp": [0.045, 0.013, 0.991, 1, 1.082],
  "assistant/stand-santa/atsu_troubled.webp": [0.009, 0.015, 0.801, 1, 1.082],
  "assistant/stand-santa/atsu_wink.webp": [0.029, 0.013, 0.872, 1, 1.082],
  "assistant/stand-santa/erubin_angry.webp": [0.03, 0.044, 0.815, 1, 1.501],
  "assistant/stand-santa/erubin_crying.webp": [0.136, 0.017, 0.795, 1, 1.501],
  "assistant/stand-santa/erubin_excited.webp": [0.036, 0.01, 0.933, 1, 1.501],
  "assistant/stand-santa/erubin_happy.webp": [0.007, 0.059, 0.767, 1, 1.501],
  "assistant/stand-santa/erubin_normal.webp": [0.089, 0.03, 0.754, 1, 1.501],
  "assistant/stand-santa/erubin_surprise.webp": [0.078, 0.048, 0.994, 1, 1.501],
  "assistant/stand-santa/erubin_troubled.webp": [0.074, 0.009, 0.745, 1, 1.501],
  "assistant/stand-santa/erubin_wink.webp": [0.087, 0.033, 0.793, 1, 1.501],
  "assistant/stand-santa/kiki_angry.webp": [0.029, 0.028, 0.965, 1, 0.594],
  "assistant/stand-santa/kiki_crying.webp": [0.029, 0.028, 0.96, 1, 0.594],
  "assistant/stand-santa/kiki_excited.webp": [0.039, 0.031, 0.955, 1, 0.594],
  "assistant/stand-santa/kiki_happy.webp": [0.04, 0.029, 0.952, 1, 0.594],
  "assistant/stand-santa/kiki_normal.webp": [0.013, 0.018, 0.932, 1, 0.594],
  "assistant/stand-santa/kiki_surprise.webp": [0.04, 0.034, 0.972, 1, 0.594],
  "assistant/stand-santa/kiki_troubled.webp": [0.033, 0.008, 0.987, 1, 0.594],
  "assistant/stand-santa/kiki_wink.webp": [0.045, 0.03, 0.88, 1, 0.594],
  "assistant/stand-santa/kyuko_angry.webp": [0.217, 0.069, 0.974, 1, 1.259],
  "assistant/stand-santa/kyuko_crying.webp": [0.266, 0.06, 0.845, 1, 1.259],
  "assistant/stand-santa/kyuko_excited.webp": [0.008, 0.009, 0.891, 1, 1.259],
  "assistant/stand-santa/kyuko_happy.webp": [0.209, 0.07, 0.98, 1, 1.259],
  "assistant/stand-santa/kyuko_normal.webp": [0.301, 0.063, 0.904, 1, 1.259],
  "assistant/stand-santa/kyuko_surprise.webp": [0.23, 0.084, 0.85, 1, 1.259],
  "assistant/stand-santa/kyuko_troubled.webp": [0.288, 0.066, 0.809, 1, 1.259],
  "assistant/stand-santa/kyuko_wink.webp": [0.285, 0.055, 0.992, 1, 1.259],
  "assistant/stand-santa/momosuke_angry.webp": [0.195, 0.016, 0.909, 1, 0.946],
  "assistant/stand-santa/momosuke_crying.webp": [0.227, 0.011, 0.861, 1, 0.946],
  "assistant/stand-santa/momosuke_excited.webp": [0.111, 0.029, 0.966, 1, 0.946],
  "assistant/stand-santa/momosuke_happy.webp": [0.007, 0.008, 0.941, 1, 0.946],
  "assistant/stand-santa/momosuke_normal.webp": [0.124, 0.007, 0.919, 1, 0.946],
  "assistant/stand-santa/momosuke_surprise.webp": [0.052, 0.034, 0.993, 1, 0.946],
  "assistant/stand-santa/momosuke_troubled.webp": [0.189, 0.014, 0.88, 1, 0.946],
  "assistant/stand-santa/momosuke_wink.webp": [0.142, 0.017, 0.901, 1, 0.946],
  "assistant/stand-santa/myua_angry.webp": [0.035, 0.009, 0.977, 1, 0.811],
  "assistant/stand-santa/myua_crying.webp": [0.038, 0.013, 0.968, 1, 0.811],
  "assistant/stand-santa/myua_excited.webp": [0.033, 0.014, 0.974, 1, 0.811],
  "assistant/stand-santa/myua_happy.webp": [0.009, 0.011, 0.992, 1, 0.811],
  "assistant/stand-santa/myua_normal.webp": [0.033, 0.007, 0.964, 1, 0.811],
  "assistant/stand-santa/myua_surprise.webp": [0.033, 0.01, 0.978, 1, 0.811],
  "assistant/stand-santa/myua_troubled.webp": [0.035, 0.01, 0.972, 1, 0.811],
  "assistant/stand-santa/myua_wink.webp": [0.033, 0.009, 0.969, 1, 0.811],
  "assistant/stand-santa/sorashido_angry.webp": [0.199, 0.015, 0.782, 1, 1.018],
  "assistant/stand-santa/sorashido_crying.webp": [0.264, 0.018, 0.795, 1, 1.018],
  "assistant/stand-santa/sorashido_excited.webp": [0.111, 0.017, 0.906, 1, 1.018],
  "assistant/stand-santa/sorashido_happy.webp": [0.092, 0.018, 0.96, 1, 1.018],
  "assistant/stand-santa/sorashido_normal.webp": [0.01, 0.016, 0.837, 1, 1.018],
  "assistant/stand-santa/sorashido_surprise.webp": [0.022, 0.011, 0.876, 1, 1.018],
  "assistant/stand-santa/sorashido_troubled.webp": [0.103, 0.03, 0.92, 1, 1.018],
  "assistant/stand-santa/sorashido_wink.webp": [0.103, 0.018, 0.99, 1, 1.018],
  "assistant/stand-sekiyuou/erubin_angry.webp": [0.114, 0.024, 0.836, 1, 1.367],
  "assistant/stand-sekiyuou/erubin_crying.webp": [0.131, 0.026, 0.876, 1, 1.367],
  "assistant/stand-sekiyuou/erubin_excited.webp": [0.007, 0.011, 0.888, 1, 1.367],
  "assistant/stand-sekiyuou/erubin_happy.webp": [0.149, 0.04, 0.993, 1, 1.367],
  "assistant/stand-sekiyuou/erubin_normal.webp": [0.086, 0.039, 0.856, 1, 1.367],
  "assistant/stand-sekiyuou/erubin_surprise.webp": [0.11, 0.032, 0.863, 1, 1.367],
  "assistant/stand-sekiyuou/erubin_troubled.webp": [0.038, 0.042, 0.907, 1, 1.367],
  "assistant/stand-sekiyuou/erubin_wink.webp": [0.051, 0.037, 0.851, 1, 1.367],
  "assistant/stand-twintail/kiki_angry.webp": [0.168, 0.026, 0.788, 1, 0.641],
  "assistant/stand-twintail/kiki_crying.webp": [0.223, 0.035, 0.819, 1, 0.641],
  "assistant/stand-twintail/kiki_excited.webp": [0.011, 0.007, 0.989, 1, 0.641],
  "assistant/stand-twintail/kiki_happy.webp": [0.187, 0.012, 0.828, 1, 0.641],
  "assistant/stand-twintail/kiki_normal.webp": [0.168, 0.023, 0.805, 1, 0.641],
  "assistant/stand-twintail/kiki_surprise.webp": [0.145, 0.033, 0.944, 1, 0.641],
  "assistant/stand-twintail/kiki_troubled.webp": [0.253, 0.013, 0.805, 1, 0.641],
  "assistant/stand-twintail/kiki_wink.webp": [0.159, 0.023, 0.817, 1, 0.641],
  "assistant/stand-winter/kyuko_angry.webp": [0.009, 0.097, 0.991, 1, 0.724],
  "assistant/stand-winter/kyuko_crying.webp": [0.13, 0.112, 0.845, 1, 0.724],
  "assistant/stand-winter/kyuko_excited.webp": [0.024, 0.007, 0.883, 1, 0.724],
  "assistant/stand-winter/kyuko_happy.webp": [0.149, 0.106, 0.843, 1, 0.724],
  "assistant/stand-winter/kyuko_normal.webp": [0.071, 0.112, 0.769, 1, 0.724],
  "assistant/stand-winter/kyuko_surprise.webp": [0.078, 0.112, 0.775, 1, 0.724],
  "assistant/stand-winter/kyuko_troubled.webp": [0.09, 0.106, 0.758, 1, 0.724],
  "assistant/stand-winter/kyuko_wink.webp": [0.077, 0.107, 0.791, 1, 0.724],
  "assistant/twintail/kiki_angry.webp": [0.014, 0.004, 0.986, 0.996, 0.263],
  "assistant/twintail/kiki_crying.webp": [0.013, 0.004, 0.987, 0.996, 0.28],
  "assistant/twintail/kiki_excited.webp": [0.01, 0.004, 0.99, 0.996, 0.436],
  "assistant/twintail/kiki_happy.webp": [0.014, 0.004, 0.986, 0.996, 0.27],
  "assistant/twintail/kiki_normal.webp": [0.014, 0.004, 0.986, 0.996, 0.263],
  "assistant/twintail/kiki_surprise.webp": [0.011, 0.004, 0.989, 0.996, 0.336],
  "assistant/twintail/kiki_troubled.webp": [0.014, 0.004, 0.986, 0.996, 0.258],
  "assistant/twintail/kiki_wink.webp": [0.013, 0.004, 0.987, 0.996, 0.275],
  "assistant/winter/kyuko_angry.webp": [0.008, 0.004, 0.994, 0.997, 0.333],
  "assistant/winter/kyuko_crying.webp": [0.008, 0.003, 0.992, 0.997, 0.274],
  "assistant/winter/kyuko_excited.webp": [0.012, 0.003, 0.988, 0.997, 0.291],
  "assistant/winter/kyuko_happy.webp": [0.012, 0.003, 0.988, 0.997, 0.299],
  "assistant/winter/kyuko_normal.webp": [0.005, 0.002, 0.995, 0.998, 0.272],
  "assistant/winter/kyuko_surprise.webp": [0.005, 0.001, 0.992, 0.998, 0.272],
  "assistant/winter/kyuko_troubled.webp": [0.005, 0.003, 0.995, 0.997, 0.253],
  "assistant/winter/kyuko_wink.webp": [0.007, 0.002, 0.993, 0.998, 0.292],
};
// </art-content-boxes>
// <art-body-centers>
// 立ち絵の体の範囲 [中心の横, 中心の縦, 体の左, 体の上, 体の右, 体の下(画像に対する割合)]。尻尾・羽など細く伸びた所は入れない。
// キーは images/ の下の道。tools/image/make-art-body-centers.js が作る(手で書かない)
// 使う所: MFバトルカードのキラ・レアキラの立ち絵の光の中心(84-screen-card-battle.jsx の cardKiraBodyOf)
const ART_BODY_CENTERS = {
  "monsters/SNEGUROCHKA.PNG": [0.452, 0.394, 0.219, 0.096, 0.643, 0.741],
  "monsters/SNEGUROCHKA_AWAKENED.PNG": [0.471, 0.432, 0.258, 0.139, 0.661, 0.761],
  "monsters/ark.png": [0.536, 0.555, 0.138, 0.317, 0.879, 0.779],
  "monsters/arrowhead.png": [0.504, 0.675, 0, 0.272, 1, 0.985],
  "monsters/bq-blackband-conductor-dye-mask.PNG": [0.464, 0.578, 0.111, 0.232, 0.864, 0.839],
  "monsters/bq-blackband-conductor.png": [0.464, 0.578, 0.111, 0.236, 0.864, 0.839],
  "monsters/bq-blackband-member-dye-mask.PNG": [0.439, 0.363, 0.239, 0.056, 0.632, 0.932],
  "monsters/bq-blackband-member.png": [0.439, 0.361, 0.239, 0.056, 0.632, 0.798],
  "monsters/bq-mimic-dye-mask.PNG": [0.447, 0.468, 0.12, 0.058, 0.842, 0.855],
  "monsters/bq-mimic.png": [0.447, 0.468, 0.121, 0.054, 0.846, 0.854],
  "monsters/bq-noise-dye-mask.PNG": [0.547, 0.562, 0.201, 0.184, 0.837, 0.954],
  "monsters/bq-noise.png": [0.547, 0.562, 0.201, 0.184, 0.837, 0.953],
  "monsters/bq-organ-dye-mask.PNG": [0.5, 0.429, 0.09, 0.078, 0.91, 0.951],
  "monsters/bq-organ.png": [0.499, 0.429, 0.09, 0.082, 0.91, 0.947],
  "monsters/bq-score-avatar-dye-mask.PNG": [0.481, 0.358, 0.276, 0.059, 0.766, 0.837],
  "monsters/bq-score-avatar.png": [0.481, 0.357, 0.276, 0.059, 0.662, 0.837],
  "monsters/bq-tsukumo-drum-dye-mask.PNG": [0.497, 0.556, 0.152, 0.235, 0.848, 0.882],
  "monsters/bq-tsukumo-drum.png": [0.497, 0.556, 0.152, 0.235, 0.848, 0.882],
  "monsters/bq-tsukumo-harp-dye-mask.PNG": [0.579, 0.36, 0.37, 0.07, 0.767, 0.88],
  "monsters/bq-tsukumo-harp.png": [0.58, 0.359, 0.371, 0.071, 0.767, 0.879],
  "monsters/bq-tsukumo-trumpet-dye-mask.PNG": [0.557, 0.642, 0.066, 0.378, 0.818, 0.951],
  "monsters/bq-tsukumo-trumpet.png": [0.559, 0.642, 0.066, 0.378, 0.818, 0.951],
  "monsters/bq3-hermit-crab.png": [0.545, 0.584, 0.161, 0.223, 0.852, 0.856],
  "monsters/bq3-nest-bird.png": [0.438, 0.64, 0.082, 0.387, 0.905, 0.93],
  "monsters/bq3-sand-crab.png": [0.486, 0.65, 0.153, 0.382, 0.931, 0.935],
  "monsters/bq3-tag-serpent.png": [0.457, 0.662, 0.086, 0.115, 0.869, 0.952],
  "monsters/bq6-sand-shelf-crab.png": [0.4, 0.738, 0.131, 0.477, 0.919, 0.948],
  "monsters/c010.png": [0.404, 0.464, 0.085, 0.121, 0.946, 0.834],
  "monsters/c011.png": [0.499, 0.429, 0, 0, 1, 1],
  "monsters/c012.png": [0.498, 0.413, 0, 0, 1, 0.831],
  "monsters/c013.png": [0.498, 0.323, 0.068, 0, 0.925, 0.997],
  "monsters/c014.png": [0.379, 0.492, 0.002, 0, 0.796, 0.832],
  "monsters/c015.png": [0.5, 0.587, 0.002, 0.034, 1, 1],
  "monsters/c016.png": [0.5, 0.38, 0.038, 0.074, 0.962, 0.626],
  "monsters/c017.png": [0.501, 0.534, 0.081, 0.022, 0.919, 0.878],
  "monsters/c018.png": [0.5, 0.484, 0.003, 0.143, 0.997, 0.832],
  "monsters/c019.png": [0.504, 0.61, 0.024, 0.016, 0.976, 1],
  "monsters/c020.png": [0.502, 0.474, 0.028, 0, 0.972, 0.977],
  "monsters/c032.png": [0.501, 0.443, 0, 0, 1, 1],
  "monsters/c033.png": [0.503, 0.386, 0.052, 0.087, 0.948, 0.676],
  "monsters/c034.png": [0.38, 0.49, 0, 0, 0.827, 0.832],
  "monsters/c035.png": [0.5, 0.477, 0.045, 0, 0.955, 0.955],
  "monsters/c036.png": [0.499, 0.699, 0.01, 0, 0.985, 1],
  "monsters/c037.png": [0.5, 0.5, 0, 0, 1, 1],
  "monsters/c038.png": [0.503, 0.411, 0.022, 0, 0.978, 0.752],
  "monsters/c039.png": [0.38, 0.389, 0.015, 0.037, 0.747, 1],
  "monsters/c040.png": [0.498, 0.654, 0.128, 0.051, 0.872, 0.93],
  "monsters/c041.png": [0.499, 0.619, 0.079, 0.123, 0.921, 1],
  "monsters/c042.png": [0.506, 0.446, 0.03, 0.071, 0.97, 0.996],
  "monsters/c043.png": [0.375, 0.464, 0, 0.063, 0.942, 1],
  "monsters/c044.png": [0.411, 0.418, 0.084, 0.005, 0.979, 0.987],
  "monsters/c045.png": [0.509, 0.412, 0.044, 0.011, 0.956, 0.985],
  "monsters/c051.png": [0.428, 0.393, 0.056, 0.002, 0.956, 0.782],
  "monsters/c052.png": [0.5, 0.57, 0.021, 0.046, 0.979, 0.971],
  "monsters/c053.png": [0.497, 0.378, 0.102, 0, 0.894, 0.794],
  "monsters/c054.png": [0.496, 0.64, 0.17, 0.019, 0.857, 1],
  "monsters/c055.png": [0.502, 0.607, 0.001, 0.038, 0.999, 1],
  "monsters/c056.png": [0.499, 0.484, 0.031, 0.009, 0.982, 0.925],
  "monsters/c057.png": [0.508, 0.69, 0.012, 0, 0.988, 1],
  "monsters/c058.png": [0.5, 0.5, 0, 0, 1, 1],
  "monsters/c059.png": [0.501, 0.605, 0.047, 0.326, 0.953, 0.829],
  "monsters/c060.png": [0.514, 0.458, 0.104, 0.059, 1, 0.995],
  "monsters/c061.png": [0.507, 0.601, 0.055, 0.026, 0.962, 0.944],
  "monsters/c062.png": [0.5, 0.64, 0.07, 0.132, 0.93, 1],
  "monsters/c063.png": [0.524, 0.425, 0.087, 0.022, 0.967, 0.973],
  "monsters/c064.png": [0.584, 0.479, 0.039, 0.136, 1, 1],
  "monsters/c065.png": [0.512, 0.514, 0.096, 0.022, 0.925, 0.969],
  "monsters/c068.png": [0.416, 0.572, 0.006, 0.134, 0.87, 0.995],
  "monsters/centaur.png": [0.567, 0.58, 0.283, 0.226, 0.865, 0.795],
  "monsters/colorpandora.png": [0.499, 0.409, 0, 0, 1, 0.886],
  "monsters/dino.png": [0.368, 0.49, 0.004, 0, 0.785, 0.843],
  "monsters/dragon.png": [0.507, 0.441, 0.056, 0.037, 0.948, 0.993],
  "monsters/dreamy-dye-mask.PNG": [0.427, 0.512, 0.006, 0, 0.81, 1],
  "monsters/dreamy.png": [0.436, 0.459, 0.006, 0, 0.81, 1],
  "monsters/durahan.png": [0.4, 0.481, 0, 0.113, 0.917, 1],
  "monsters/eiki-dye-mask.PNG": [0.498, 0.543, 0, 0.051, 0.999, 1],
  "monsters/eiki.png": [0.497, 0.514, 0.018, 0.049, 0.996, 0.939],
  "monsters/floriel-base-dye-mask.PNG": [0.499, 0.641, 0.045, 0.216, 0.955, 0.921],
  "monsters/floriel-base.png": [0.499, 0.58, 0.045, 0.216, 0.955, 0.921],
  "monsters/floriel-dye-mask.PNG": [0.501, 0.464, 0.191, 0.249, 0.809, 0.964],
  "monsters/floriel.png": [0.5, 0.594, 0.195, 0.241, 0.805, 0.988],
  "monsters/gali.png": [0.5, 0.545, 0.049, 0.021, 0.951, 0.904],
  "monsters/ghost-dye-mask.PNG": [0.5, 0.445, 0.122, 0, 0.89, 1],
  "monsters/ghost.png": [0.498, 0.425, 0.16, 0, 0.865, 1],
  "monsters/golem-dye-mask.PNG": [0.501, 0.417, 0.132, 0.153, 0.868, 0.905],
  "monsters/golem.png": [0.501, 0.409, 0.132, 0.053, 0.872, 0.901],
  "monsters/ham.png": [0.512, 0.604, 0.244, 0.119, 0.76, 0.948],
  "monsters/henger.png": [0.5, 0.421, 0.028, 0, 0.972, 0.767],
  "monsters/iblis.png": [0.511, 0.493, 0.164, 0.197, 0.824, 0.774],
  "monsters/illumine-dye-mask.PNG": [0.498, 0.494, 0.053, 0.096, 0.952, 0.854],
  "monsters/illumine.png": [0.498, 0.493, 0.053, 0.096, 0.952, 0.85],
  "monsters/jell.png": [0.501, 0.692, 0.01, 0, 0.98, 1],
  "monsters/joker.png": [0.516, 0.553, 0.136, 0.215, 0.895, 0.94],
  "monsters/kenshi-mocchi-dye-mask.PNG": [0.495, 0.53, 0.207, 0.074, 0.868, 0.951],
  "monsters/kenshi-mocchi.png": [0.499, 0.504, 0.185, 0.077, 0.811, 0.861],
  "monsters/kuromy-dye-mask.PNG": [0.521, 0.564, 0.028, 0.025, 1, 1],
  "monsters/kuromy.png": [0.531, 0.646, 0.037, 0.019, 1, 1],
  "monsters/kyubi-dye-mask.PNG": [0.532, 0.626, 0.119, 0.282, 0.973, 0.901],
  "monsters/kyubi.png": [0.526, 0.545, 0.149, 0.095, 0.923, 0.896],
  "monsters/mel-whip-dye-mask.PNG": [0.477, 0.47, 0.01, 0.007, 1, 0.955],
  "monsters/mel-whip.png": [0.518, 0.639, 0.036, 0.008, 1, 1],
  "monsters/melody-dye-mask.PNG": [0.487, 0.649, 0, 0.008, 0.944, 1],
  "monsters/melody.png": [0.488, 0.643, 0, 0, 0.946, 1],
  "monsters/metalner.png": [0.498, 0.412, 0.024, 0.074, 0.976, 0.651],
  "monsters/mew.png": [0.441, 0.403, 0.071, 0.038, 0.988, 1],
  "monsters/mia-wing-body.png": [0.501, 0.608, 0, 0, 1, 1],
  "monsters/mia-wing-left.png": [0.185, 0.423, 0.007, 0.321, 0.375, 0.508],
  "monsters/mia-wing-right.png": [0.816, 0.425, 0.625, 0.321, 0.993, 0.512],
  "monsters/mia.PNG": [0.501, 0.383, 0.042, 0.086, 0.958, 0.885],
  "monsters/mitarashi.png": [0.501, 0.493, 0.189, 0.064, 0.815, 0.911],
  "monsters/mocchi-dye-mask.PNG": [0.519, 0.527, 0.191, 0.05, 0.821, 0.925],
  "monsters/mocchi.png": [0.502, 0.481, 0.198, 0.048, 0.81, 0.906],
  "monsters/monol.png": [0.499, 0.501, 0.201, 0.042, 0.799, 0.958],
  "monsters/naga.png": [0.502, 0.625, 0.055, 0.023, 0.945, 1],
  "monsters/oboro.png": [0.508, 0.614, 0.072, 0.109, 0.941, 0.887],
  "monsters/orihime-dye-mask.PNG": [0.6, 0.506, 0.192, 0.083, 0.981, 0.921],
  "monsters/orihime.png": [0.571, 0.48, 0.223, 0.077, 0.94, 0.894],
  "monsters/pandora-angel-dye-mask.PNG": [0.659, 0.367, 0.305, 0.045, 0.951, 0.963],
  "monsters/pandora-angel.PNG": [0.532, 0.351, 0.3, 0.046, 0.95, 0.958],
  "monsters/pandora-devil-dye-mask.PNG": [0.446, 0.403, 0.072, 0.052, 0.74, 0.964],
  "monsters/pandora-devil.PNG": [0.502, 0.353, 0.11, 0.061, 0.734, 0.96],
  "monsters/pandora-dye-mask.PNG": [0.549, 0.385, 0.094, 0.063, 0.95, 0.966],
  "monsters/pandora-shadow.png": [0.506, 0.34, 0.101, 0.059, 0.937, 0.666],
  "monsters/pandora.PNG": [0.506, 0.34, 0.101, 0.059, 0.937, 0.666],
  "monsters/phoenix.png": [0.494, 0.475, 0.029, 0.111, 0.924, 0.864],
  "monsters/pixie-dye-mask.PNG": [0.498, 0.444, 0.297, 0.13, 0.691, 0.949],
  "monsters/pixie.png": [0.497, 0.393, 0.304, 0.137, 0.683, 0.625],
  "monsters/plant-dye-mask.PNG": [0.498, 0.523, 0.078, 0.149, 0.922, 0.818],
  "monsters/plant.PNG": [0.5, 0.59, 0.096, 0.155, 0.908, 0.82],
  "monsters/snegurochka.png": [0.496, 0.407, 0.309, 0.051, 0.649, 0.828],
  "monsters/spooky-dye-mask.PNG": [0.441, 0.493, 0.077, 0, 0.853, 1],
  "monsters/spooky.png": [0.441, 0.45, 0.095, 0, 0.806, 1],
  "monsters/suezo-dye-mask.PNG": [0.501, 0.519, 0.248, 0.223, 0.747, 0.897],
  "monsters/suezo.png": [0.501, 0.478, 0.243, 0.222, 0.762, 0.757],
  "monsters/tiger-dye-mask.PNG": [0.583, 0.516, 0.3, 0.146, 0.933, 0.879],
  "monsters/tiger.PNG": [0.524, 0.437, 0.299, 0.145, 0.926, 0.721],
  "monsters/tiger.png": [0.48, 0.447, 0.233, 0.133, 0.905, 0.73],
  "monsters/undine-dye-mask.PNG": [0.492, 0.411, 0.237, 0.008, 0.744, 0.779],
  "monsters/undine.PNG": [0.489, 0.374, 0.239, 0.005, 0.743, 0.778],
  "monsters/worm.png": [0.5, 0.63, 0.083, 0.13, 0.918, 1],
  "monsters/yaobikuni-dye-mask2.PNG": [0.5, 0.412, 0.248, 0, 0.764, 0.818],
  "monsters/yaobikuni.PNG": [0.497, 0.374, 0.249, 0, 0.758, 0.818],
  "monsters/yggdrasil-dye-mask.PNG": [0.502, 0.664, 0.013, 0, 0.987, 1],
  "monsters/yggdrasil.png": [0.502, 0.659, 0.024, 0.174, 0.981, 0.98],
  "monsters/zan.png": [0.499, 0.428, 0.074, 0.107, 0.926, 0.834],
  "monsters/zilla.png": [0.422, 0.508, 0, 0, 0.873, 0.991],
};
// </art-body-centers>

// <art-body-axis>
// 立ち絵の「体の真ん中」の横の位置(絵の幅に対する割合)。1枚1行。2026-12-22 社長「ライガーが尻尾をみてセンターライン決めてる」
// 尻尾・片側の提灯や武器を数えず、顔・胴・足の軸を目で決めた値(上の ART_BODY_CENTERS は太い尻尾に引っぱられるので、位置合わせには使わない)。
// ここに無い絵は 0.5(絵の真ん中がそのまま体の真ん中)。使う所: 15-dye-and-art.jsx の monsterArtPlacementOf・ビートクエストの BEAT_QUEST_BODY_ANCHORS
// 絵を足した・差し替えたら node tools/image/art-body-axis-check.js --sheet <png> で目盛りつきの一覧を見て決める
const ART_BODY_AXIS = Object.freeze({
  "monsters/tiger.PNG": 0.49,      // ライガー(胸と前足)
  "monsters/ghost.png": 0.47,      // ゴースト(帽子と胴)
  "monsters/spooky.png": 0.45,     // スプーキー(顔と胴。右の枝の尻尾は数えない)
  "monsters/kyubi.png": 0.53,      // キュービ(顔と胴。左の提灯は数えない)
  "monsters/orihime.png": 0.565,   // オリヒメ(顔と胴。左の飾りは数えない)
  "monsters/dreamy.png": 0.455,    // ドリーミィ(顔と足)
  "monsters/kuromy.png": 0.55,     // クロミー(下の子の顔と胴)
  "monsters/mel-whip.png": 0.53,   // メルホイップ(顔とケーキ)
  "monsters/undine.PNG": 0.47,     // ウンディーネ(顔と胴)
  "monsters/yaobikuni.PNG": 0.47,  // ヤオビクニ(顔と胴)
  "monsters/iblis.png": 0.48,      // イブリース(顔と胴)
  "monsters/dino.png": 0.35,       // ディノ
  "monsters/durahan.png": 0.435,   // デュラハン
  "monsters/zilla.png": 0.42,      // グジラ
  "monsters/joker.png": 0.52,      // ジョーカー
  "monsters/mew.png": 0.425,       // ニャー
  "monsters/centaur.png": 0.545,   // ケンタウロス
  "monsters/c010.png": 0.365,      // ハムライガー
  "monsters/c014.png": 0.35,       // アンキロックス
  "monsters/c034.png": 0.36,       // カッチュウサウル
  "monsters/c039.png": 0.38,       // ママニャー
  "monsters/c043.png": 0.4,        // ベスビオス
  "monsters/c044.png": 0.4,        // ギンギライガー(斜め向き。顔と胴のあいだ)
  "monsters/c051.png": 0.38,       // バロン
  "monsters/c063.png": 0.52,       // アーマードラゴン
  "monsters/c064.png": 0.46,       // ケルマディクス
  "monsters/c065.png": 0.475,      // ギガロン
});
// </art-body-axis>

// <monster-battle-art>
// 戦いの盤面(画面で 85px 以下)で使うモンスターの絵。tools/image/make-monster-thumbs.js が作る(手で書かない)
const MONSTER_BATTLE_ART = {
  "Ark": "images/monster-battle/ark.png?v=baa176cb3309",
  "Dreamy": "images/monster-battle/dreamy.png?v=53c3ff096771",
  "Eiki": "images/monster-battle/eiki.png?v=6e1fe67f22de",
  "Floriel": "images/monster-battle/floriel.png?v=6957c8a99634",
  "Floriel:after": "images/monster-battle/floriel-after.png?v=b3cb5955e292",
  "Ghost": "images/monster-battle/ghost.png?v=061890f02973",
  "Golem": "images/monster-battle/golem.png?v=8cc98e451a80",
  "Ham": "images/monster-battle/ham.png?v=4d0cfadd09c6",
  "Iblis": "images/monster-battle/iblis.png?v=86d44d1f9520",
  "Illumine": "images/monster-battle/illumine.png?v=d62125480e0e",
  "KenshiMocchi": "images/monster-battle/kenshimocchi.png?v=35e65c9fbe61",
  "Kuromy": "images/monster-battle/kuromy.png?v=4c3b9df9c664",
  "Kyubi": "images/monster-battle/kyubi.png?v=bd09b9812a4e",
  "Melody": "images/monster-battle/melody.png?v=2647e09e9758",
  "MelWhip": "images/monster-battle/melwhip.png?v=daee5babf318",
  "Mia": "images/monster-battle/mia.png?v=aa4615863acb",
  "Mitarashi": "images/monster-battle/mitarashi.png?v=50bfbd1d59aa",
  "Mocchi": "images/monster-battle/mocchi.png?v=44864b9f6660",
  "Monol": "images/monster-battle/monol.png?v=85dcda9f72dd",
  "Oboro": "images/monster-battle/oboro.png?v=e2e447478764",
  "Orihime": "images/monster-battle/orihime.png?v=cd66e11f732f",
  "Pandora": "images/monster-battle/pandora.png?v=bcffd2f412a7",
  "Pixie": "images/monster-battle/pixie.png?v=c9564533690a",
  "Plant": "images/monster-battle/plant.png?v=2a47fa8b626e",
  "Snegurochka": "images/monster-battle/snegurochka.png?v=85bdac8f063d",
  "Spooky": "images/monster-battle/spooky.png?v=034f06db774e",
  "Suezo": "images/monster-battle/suezo.png?v=24e57a28a685",
  "Tiger": "images/monster-battle/tiger.png?v=c6e10f4a221f",
  "Undine": "images/monster-battle/undine.png?v=bcdb3c5518f3",
  "Yaobikuni": "images/monster-battle/yaobikuni.png?v=c4d490a66646",
  "Yggdrasil": "images/monster-battle/yggdrasil.png?v=1d859035809c",
  "Zan": "images/monster-battle/zan.png?v=ea588c26e17d",
};
// </monster-battle-art>
