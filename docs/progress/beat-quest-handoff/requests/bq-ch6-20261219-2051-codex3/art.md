# ♪ぽっけ♪へ　第6章「砂の楽市」の絵と修行

[第6章の台本](https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-quest-astra-2026-12-12/received/ch6-script-draft_v3.md)と[制作前一覧](../bq-ch4-plus-art-queue-20261219-0203.md)に合わせています。地図1枚、物語の背景12枠、修行の小窓4か所を既存の絵で仮置きしました。敵は**第53・54・55・57話の4体**を新規候補にしています。第51・56話のカニ2体は新規の印を残して第3章の絵を借りています。合わせて6体が確認待ちです。第60話はワームの既存絵を使います。

## 地図　地上の市から深砂へ

左下の布屋根の通りから右手の砂見台に上がります。井戸の奥の砂門から地下へ入り、左へ続く車輪の跡をたどると深砂です。日向の布屋根と陰になる岩棚で地上と地下を見分けられるようにします。話数、実線、点線、修行の印は画面で重ねます。

|左端|左寄り|中央|右寄り|右端|
|---|---|---|---|---|
|60 深砂の底| | |（荷道の風穴）| |
| |59 広場|58 積み込み場|57 古い荷道|56 井戸|
|（布屋根の横丁）| | |54 砂見台|55 風よけの脊|
|51 楽市の入口|52 値切り台|53 宿|（水差しの休み場）|（砂見台の岩場）|

仮絵は `images/story-bg/bq_town_shop.jpg`。専用絵に替えるときは `BEAT_QUEST_MAPS[6].pic` と `BEAT_QUEST_MAP_CH6` の縦横14点を合わせ、端で目印が切れないことを確認して `BEAT_QUEST_MAP_STANDIN` の6を外します。

## 各話の背景と山場

`BEAT_QUEST_STORY_BG_CH6` で表の左の記号を使っています。例として entrance は `<sand_entrance・仮>` です。「＝」の右は仮絵の名前。戦闘背景はその話の道中、山場、技の演出と結果で共用します。制作欄は敵の絵についてです。

|話|場面と今の絵|戦闘背景|山場／見た目|制作|
|---|---|---|---|---|
|51 声が揃わない|entrance 布屋根と楽市の入口＝bq_field_gate、market 楽市の通りと値切り台＝bq_town_shop|entrance|砂棚の小ガニ／BqSandCrab|カニを転用|
|52 値段を鳴らせ|market 楽市の通りと値切り台＝bq_town_shop|market|呼び込み名人／Spooky|既存|
|53 お茶が六つ|inn 屋根つきの宿と休み場＝bq_inn_room、entrance 布屋根と楽市の入口＝bq_field_gate|entrance|日除けの砂ヤモリ／Eiki|**要新規**|
|54 棒の値打ち|watch 砂見台と荷ほどき場＝bq_watchtower|watch|ひも食いの砂虫／Plant|**要新規**|
|55 砂の下の歌|ridge 風よけの脊と砂のくぼみ＝bq_great_rock、回想 朝の鐘楼＝bq0_bell_tower（既存）|ridge|底鳴りの甲虫／Golem|**要新規**|
|56 分ける水|well 宿の井戸と水場＝bq_village_day、gate 砂門と風穴＝bq_field_gate|gate|井戸わきの砂カニ／BqSandCrab|カニを転用|
|57 地下の風穴|gate 砂門と風穴＝bq_field_gate、road 地下の古い荷道＝bq_whisper_cave|road|砂穴の三つ尾／Iblis|**要新規**|
|58 低音の荷車|cart 砂門裏の積み込み場＝bq3_storehouse|cart|黒い楽団の下っぱ隊長／BqBandMember|既存|
|59 息を合わせる|square 楽市の広場と砂押し台＝bq_village_day、slope 深砂へ続く車輪の跡と出口の坂＝bq_great_rock|square|荷の押し手／Golem|既存|
|60 砂の低音|deep 深砂の底と古いトンネル＝bq_whisper_cave、slope 深砂へ続く車輪の跡と出口の坂＝bq_great_rock|deep|ワーム／Worm|既存のワーム|

- 第51〜54話は風で動く布の端、並べた値切り台、日陰のお茶、台の上でひもを掛けた水袋が目印です。第53話に劇中で初めて登場するえるびんは既存の助手の絵です。背景には人を描き込みません。
- 第55話の低い「むー♪」の直後の回想には、序章の鐘楼をそのまま使います。第56話で井戸の綱をたどって砂門へ。第57話は足もとの風穴、第58話は木の車輪を目印にします。
- 第59話の車輪の跡が深砂に入るところと、第60話の出口から雷の峠を望むところは現在 slope を共用しています。見分けにくければ取り込み時に2場面に分けてください。第61話の坂と地形を合わせます。

## 敵と話者

- 第53話の砂ヤモリは日除けの支柱に跳びつく姿。第54話の砂虫はひもをかじる口、第55話の甲虫は砂に筋を引く体、第57話の三つ尾は三方向に広がる尾で見分けます。
- 第51話は布をはさむ小ガニ、第56話は綱を巻き取る砂カニです。今はどちらも `images/monsters/bq3-sand-crab.png`。別の絵を用意するときも元の種族は順に Yaobikuni、Monol のままにします。第60話の種族は Oboro。見た目のワームは `images/monsters/worm.png`、顔は `images/monster-icons/face/worm.png` です。
- 商人 `npc_sand_vendor` は役名のみです。ミーア、下っぱ隊長、タクトは既存の話者です。第56話でえるびんが同行し始めるまで、旅の仲間と一緒の絵を先に見せません。

## 修行の小窓

地図と案内で同じ絵を使います。`BEAT_QUEST_TRAIN_SPOTS[6]` の各 `pic` は `images/story-bg/` 以下です。地図では布屋根、水差し、岩場、風穴の一つずつを強く見せます。実際に戦うのは主の1体だけです。

|修行の場|開く話|選べるLv|手下の設定|主|今の小窓|
|---|---:|---|---|---|---|
|布屋根の横丁|51|52〜60|Suezo・Ham|横丁の主／Melody|bq_town_shop.jpg|
|水差しの休み場|53|54〜62|Pixie・Undine|日陰の主／Suezo|bq_inn_room.jpg|
|砂見台の岩場|55|56〜64|Monol・Ark|岩場の主／Golem|bq_great_rock.jpg|
|荷道の風穴|57|58〜66|Golem・Ghost|風穴の主／Spooky|bq_whisper_cave.jpg|
