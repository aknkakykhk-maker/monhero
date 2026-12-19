# 第3〜12章　正式な絵を待つ場所

## 社長向けのまとめ
- 第3章はすべてそろいました。第4〜12章で確認が必要なのは地図9か所、背景119か所、敵30体です。
- 158か所のうち、敵3体と背景2か所は今ある絵を生かせそうです。戦いと物語で同じ場所は一度だけ数えました。
- 修行の小窓40か所は今ある絵で遊べます。専用の絵が必要になったときのために別表にしました。

[全158件の一覧](missing.csv)には、話ごとの使い道、仮絵のファイル名、相談先も載せています。[修行の小窓40件](training.csv)は別です。いずれも第21〜120話の台本と山場、修行の敵まで照合しました。

|章|地図|背景|敵の新規候補|敵の転用候補|合計|
|---|---:|---:|---:|---:|---:|
|3 宝箱の島|0|0|0|0|0|
|4 炎の山 ベルカント城|1|14|4|1|20|
|5 迷いの森|1|14|6|0|21|
|6 砂の楽市|1|12|4|2|19|
|7 雷の峠|1|17|4|0|22|
|8 からくりの町|1|12|3|0|16|
|9 霧の墓所|1|13|1|0|15|
|10 夜の城|1|14|2|0|17|
|11 黒い楽団の本拠|1|10|2|0|13|
|12 天空の舞台|1|13|1|0|15|
|全章|9|119|27|3|158|

## 最初に確かめたい絵

- 第40話「ヒノトリ」は今は Iblis の姿です。既存の `images/monsters/phoenix.png` と `images/monster-icons/face/phoenix.png` が使えるか先に確かめます。
- 第51・56話は第3章のカニを仮に表示します。布をはさむ小ガニと綱を巻く砂カニで、専用の姿が必要かどうかを確認します。第60話は既存のワームでそろっています。
- 第120話の鐘楼と家の戸口は序章の絵を生かす候補です。ムーは最初の姿、覚醒した姿、最後の姿がそろい、`images/enemies/moo-final.png` も登録済みです。3つの姿とも表示名は「ムー」です。
- [第3章の完了報告](../bq-ch3-art-complete-20261219.md)にある地図、背景9枚、敵4体は今回の不足に含めません。第3章の場面名に残る「仮」の文字だけで未着と判断しないようにします。

## ♪ぽっけ♪と窓口へ

[制作前一覧](../bq-ch4-plus-art-queue-20261219-0203.md)に合わせ、まず第4〜6章の地図と各章の終盤から相談します。制作中かどうかは未確認です。集計は [main の画像](https://github.com/aknkakykhk-maker/monhero/tree/d8363a4581e37228e26c950fc4a1e24c2ef1e344/monster-hero/images) と今回の全章の統合案を突き合わせたものです。正式絵が未反映の場所を数えました。同じ場所の再訪、技の演出、戦闘結果、地図の縦横では枚数を増やしていません。

- 地図は `BEAT_QUEST_MAPS`。本編10か所と修行4か所を通れる構図にして、線や文字は画面で重ねます。
- 背景は章ごとの `BEAT_QUEST_STORY_BG_CH番号`。下の表では場面名の両端の `<` と `>` を省きました。戦闘にも使う話は一覧の最後の列で確認できます。
- 敵は `BEAT_QUEST_STORY_FOES[話数].look`。下の表では「敵」と略記します。見た目だけ替え、種族・譜面・曲を保ちます。

## 章ごとの置き場所

### 第4章　炎の山 ベルカント城

|話|種類|場面・名前|置き場所|今の絵|作り方|
|---|---|---|---|---|---|
|31〜40|地図|炎の山 ベルカント城|`BEAT_QUEST_MAPS[4].pic`|`bq_watchtower.jpg`|新規|
|31|背景|城門|`belcanto_gate・仮`|`bq_field_gate`|新規|
|32|背景|坂・訓練庭|`belcanto_yard・仮`|`bq0_town_morning`|新規|
|33・39|背景|宿|`belcanto_inn・仮`|`bq_inn_room`|新規|
|33|背景|石段|`belcanto_stairs・仮`|`bq_watchtower`|新規|
|34・36|背景|広場|`belcanto_square・仮`|`bq0_town_morning`|新規|
|34|背景|石運び場|`belcanto_quarry・仮`|`bq_castle_cellar`|新規|
|35|背景|黒い岩棚|`belcanto_ledge・仮`|`bq_watchtower`|新規|
|35|背景|排煙樋|`belcanto_flue・仮`|`bq_castle_cellar`|新規|
|36|背景|見習い小屋|`belcanto_hut・仮`|`bq3_storehouse`|新規|
|36・39|背景|鐘つき台|`belcanto_tower・仮`|`bq0_bell_tower`|新規|
|37|背景|鐘楼の足場・鎖の道|`belcanto_chains・仮`|`bq0_bell_tower`|新規|
|38|背景|回廊・受取所|`belcanto_gallery・仮`|`bq_castle_hall`|新規|
|40|背景|大鐘の間|`belcanto_bell・仮`|`bq0_bell_tower`|新規|
|40|背景|展望台|`belcanto_outlook・仮`|`bq0_town_silent`|新規|
|33|敵|石段の火蜥蜴（ぬるいスープ）|`敵[33].look`|`Eiki`|新規|
|35|敵|煙道の岩ヘビ（火の通る道）|`敵[35].look`|`Spooky`|新規|
|36|敵|火花のかぶと（騎士の手袋）|`敵[36].look`|`Dreamy`|新規|
|37|敵|鎖を引く火トカゲ（火の中の羽根）|`敵[37].look`|`Kuromy`|新規|
|40|敵|ヒノトリ（夕鐘のゆくえ）|`敵[40].look`|`Iblis`|転用候補|

### 第5章　迷いの森

|話|種類|場面・名前|置き場所|今の絵|作り方|
|---|---|---|---|---|---|
|41〜50|地図|迷いの森|`BEAT_QUEST_MAPS[5].pic`|`forest_deep.jpg`|新規|
|41|背景|木立の縁|`forest_edge・仮`|`forest_morning`|新規|
|41・47|背景|三つの輪のある切り株|`forest_stump・仮`|`forest_deep`|新規|
|42|背景|落ち葉の小道と石の水場|`forest_spring・仮`|`bq3_grove`|新規|
|43・46|背景|木の根の宿|`forest_inn・仮`|`bq_inn_room`|新規|
|43|背景|宿の広場|`forest_square・仮`|`forest_deep`|新規|
|44|背景|赤葉の林|`forest_red・仮`|`forest_evening`|新規|
|44|背景|尾根渡り|`forest_ridge・仮`|`bq_watchtower`|新規|
|45|背景|小川の飛び石と折れ枝の斜面|`forest_brook・仮`|`bq3_grove`|新規|
|46|背景|落ち葉棚|`forest_shelf・仮`|`forest_morning`|新規|
|47|背景|切り株の根穴|`forest_hollow・仮`|`bq_whisper_cave`|新規|
|48|背景|荷の通りの受取台|`forest_counter・仮`|`forest_deep`|新規|
|49|背景|宿裏の呼び声の庭|`forest_garden・仮`|`forest_evening`|新規|
|50|背景|根の門|`forest_gate・仮`|`forest_morning`|新規|
|50|背景|森の出口|`forest_exit・仮`|`bq_windmill_hill`|新規|
|41|敵|こずえの羽虫（まるい切り株）|`敵[41].look`|`Pixie`|新規|
|42|敵|落ち葉のかくれ虫（折り目の作戦）|`敵[42].look`|`Plant`|新規|
|43|敵|根を揺らすやまね（帰る印）|`敵[43].look`|`Mocchi`|新規|
|45|敵|川石の音まね（うしろのこだま）|`敵[45].look`|`Undine`|新規|
|46|敵|葉棚のかぎ爪（録れなかった音）|`敵[46].look`|`Zan`|新規|
|47|敵|根穴の葉トカゲ（三度目の輪）|`敵[47].look`|`Yggdrasil`|新規|

### 第6章　砂の楽市

|話|種類|場面・名前|置き場所|今の絵|作り方|
|---|---|---|---|---|---|
|51〜60|地図|砂の楽市|`BEAT_QUEST_MAPS[6].pic`|`bq_town_shop.jpg`|新規|
|51・53|背景|布屋根と楽市の入口|`sand_entrance・仮`|`bq_field_gate`|新規|
|51・52|背景|楽市の通りと値切り台|`sand_market・仮`|`bq_town_shop`|新規|
|53|背景|屋根つきの宿と休み場|`sand_inn・仮`|`bq_inn_room`|新規|
|54|背景|砂見台と荷ほどき場|`sand_watch・仮`|`bq_watchtower`|新規|
|55|背景|風よけの脊と砂のくぼみ|`sand_ridge・仮`|`bq_great_rock`|新規|
|56|背景|宿の井戸と水場|`sand_well・仮`|`bq_village_day`|新規|
|57|背景|地下の古い荷道|`sand_road・仮`|`bq_whisper_cave`|新規|
|58|背景|砂門裏の積み込み場|`sand_cart・仮`|`bq3_storehouse`|新規|
|59|背景|楽市の広場と砂押し台|`sand_square・仮`|`bq_village_day`|新規|
|60|背景|深砂の底と古いトンネル|`sand_deep・仮`|`bq_whisper_cave`|新規|
|56・57|背景|砂門と風穴|`sand_gate・仮`|`bq_field_gate`|新規|
|59・60|背景|深砂へ続く車輪の跡と出口の坂|`sand_slope・仮`|`bq_great_rock`|新規|
|51|敵|砂棚の小ガニ（声が揃わない）|`敵[51].look`|`BqSandCrab`|転用候補|
|53|敵|日除けの砂ヤモリ（お茶が六つ）|`敵[53].look`|`Eiki`|新規|
|54|敵|ひも食いの砂虫（棒の値打ち）|`敵[54].look`|`Plant`|新規|
|55|敵|底鳴りの甲虫（砂の下の歌）|`敵[55].look`|`Golem`|新規|
|56|敵|井戸わきの砂カニ（分ける水）|`敵[56].look`|`BqSandCrab`|転用候補|
|57|敵|砂穴の三つ尾（地下の風穴）|`敵[57].look`|`Iblis`|新規|

### 第7章　雷の峠

|話|種類|場面・名前|置き場所|今の絵|作り方|
|---|---|---|---|---|---|
|61〜70|地図|雷の峠|`BEAT_QUEST_MAPS[7].pic`|`bq_great_rock.jpg`|新規|
|61|背景|砂の出口から山道へ|`thunder_slope・仮`|`bq_watchtower`|新規|
|62・69|背景|峠の茶屋|`thunder_tea・仮`|`bq2_harbor_inn`|新規|
|62|背景|雨よけ岩|`thunder_shelter・仮`|`bq_great_rock`|新規|
|63・66|背景|峠の宿|`thunder_inn・仮`|`bq_inn_room`|新規|
|63|背景|標石のある道直し場|`thunder_path・仮`|`bq_watchtower`|新規|
|64|背景|稲妻沢の一本橋|`thunder_gorge・仮`|`bq2_fog_bridge`|新規|
|65・70|背景|鳴らない鐘|`thunder_bell・仮`|`bq0_bell_tower`|新規|
|65|背景|断崖の樋|`thunder_cliff・仮`|`bq_watchtower`|新規|
|66|背景|宿裏の薪置き場|`thunder_wood・仮`|`bq3_storehouse`|新規|
|67|背景|黒旗の稜線|`thunder_ridge・仮`|`bq_watchtower`|新規|
|67|背景|歌の送り樋|`thunder_chute・仮`|`bq2_fog_bridge`|新規|
|68|背景|送り樋の通路と黒い台|`thunder_dais・仮`|`bq_castle_cellar`|新規|
|68・70|背景|峠の頂|`thunder_summit・仮`|`bq_watchtower`|新規|
|69|背景|宿の軒下|`thunder_doorstep・仮`|`bq0_town_silent`|新規|
|69|背景|荷降ろしの台|`thunder_cargo・仮`|`bq3_island_quay`|新規|
|70|背景|夜の峠の鐘の下|`thunder_night・仮`|`bq2_lighthouse_night`|新規|
|70|背景|夜明けの大時計の町|`thunder_dawn・仮`|`bq0_town_morning`|新規|
|61|敵|岩陰の雷ヤモリ（坂の影）|`敵[61].look`|`Kuromy`|新規|
|62|敵|雨鳴りの大ムカデ（のれんは内側）|`敵[62].look`|`Zan`|新規|
|66|敵|薪置き場の火の玉（湯気の残る宿）|`敵[66].look`|`Mitarashi`|新規|
|67|敵|脊の雷ツバメ（稜線の黒旗）|`敵[67].look`|`Pixie`|新規|

### 第8章　からくりの町

|話|種類|場面・名前|置き場所|今の絵|作り方|
|---|---|---|---|---|---|
|71〜80|地図|からくりの町|`BEAT_QUEST_MAPS[8].pic`|`bq0_bell_tower.jpg`|新規|
|71|背景|導線橋|`clock_bridge・仮`|`bq2_fog_bridge`|新規|
|72|背景|時計通りの角|`clock_street・仮`|`bq3_bell_town`|新規|
|73・79|背景|時計町の宿|`clock_inn・仮`|`bq3_island_inn`|新規|
|73・75・78|背景|時計番の工房|`clock_workshop・仮`|`bq_town_shop`|新規|
|74|背景|歯車工場の検品台|`clock_factory・仮`|`bq3_storehouse`|新規|
|75|背景|工場裏の古い伝線路|`clock_wire・仮`|`bq_castle_cellar`|新規|
|76|背景|宿の長い卓|`clock_table・仮`|`bq2_harbor_inn`|新規|
|77|背景|大時計の足場と裏窓|`clock_window・仮`|`bq2_lighthouse_night`|新規|
|78|背景|大時計の裏側と黒い箱|`clock_box・仮`|`bq_castle_cellar`|新規|
|79|背景|工房のぜんまい台|`clock_spring・仮`|`bq_town_shop`|新規|
|80|背景|大時計の間|`clock_hall・仮`|`bq0_bell_tower`|新規|
|80|背景|霧の墓所の扉|`clock_gate・仮`|`bq2_undersea_passage`|新規|
|71|敵|導線のはぐれ歯車（息の止まる町）|`敵[71].look`|`Ark`|新規|
|72|敵|道しるべの歯車（角で三度）|`敵[72].look`|`KenshiMocchi`|新規|
|76|敵|紙巻きの案内車（書き込みの余白）|`敵[76].look`|`Monol`|新規|

### 第9章　霧の墓所

|話|種類|場面・名前|置き場所|今の絵|作り方|
|---|---|---|---|---|---|
|81〜90|地図|霧の墓所|`BEAT_QUEST_MAPS[9].pic`|`bq2_bg_fog_bridge.jpg`|新規|
|81|背景|墓所入口の石の門|`mist_gate・仮`|`bq_field_gate`|新規|
|82|背景|灯籠の小道と石橋|`mist_bridge・仮`|`bq2_fog_bridge`|新規|
|83|背景|門前の休み所|`mist_rest・仮`|`bq2_harbor_inn`|新規|
|84|背景|浅い池と苔の石|`mist_pond・仮`|`bq2_fog_bridge`|新規|
|85|背景|花の墓列と石の手すり|`mist_flower・仮`|`bq3_herb_hill`|新規|
|86|背景|墓守りの休み所と戸口|`mist_door・仮`|`bq2_inn_room_night`|新規|
|87|背景|霧の下の石の響き穴|`mist_stone・仮`|`bq_whisper_cave`|新規|
|88|背景|歌の控え所と楽団の台|`mist_stand・仮`|`bq3_storehouse`|新規|
|89|背景|門前の灯籠庭|`mist_garden・仮`|`bq_village_night`|新規|
|90|背景|墓所の奥の霧の舞台|`mist_stage・仮`|`bq2_fog_bridge`|新規|
|83|背景|休み所のそばの石の縁|`mist_edge・仮`|`bq_great_rock`|新規|
|90|背景|歌が戻ったあと|`mist_dawn・仮`|`bq2_breakwater_dawn`|新規|
|90|背景|遠くに見える夜の城|`mist_castle・仮`|`bq_watchtower`|新規|
|81|敵|門前の夜すずめ（石の門）|`敵[81].look`|`Pixie`|新規|

### 第10章　夜の城

|話|種類|場面・名前|置き場所|今の絵|作り方|
|---|---|---|---|---|---|
|91〜100|地図|夜の城|`BEAT_QUEST_MAPS[10].pic`|`bq_castle_hall.jpg`|新規|
|91|背景|城外の見張り門|`night_gate・仮`|`bq_field_gate`|新規|
|92|背景|石庭と回廊|`night_garden・仮`|`bq2_fog_bridge`|新規|
|93|背景|城の宿と窓辺|`night_inn・仮`|`bq2_inn_room_night`|新規|
|94|背景|古い厩と裏口|`night_stable・仮`|`bq3_storehouse`|新規|
|95|背景|大広間の高窓|`night_hall・仮`|`bq_castle_hall`|新規|
|96|背景|宿と荷物|`night_load・仮`|`bq2_inn_room_night`|新規|
|97|背景|上階の古い譜面棚|`night_frame・仮`|`bq2_library`|新規|
|98|背景|回廊と歌い手の台|`night_platform・仮`|`bq_castle_cellar`|新規|
|99|背景|宿の談話室|`night_parlor・仮`|`bq2_inn_room_night`|新規|
|100|背景|最上階の広間|`night_knight・仮`|`bq_castle_hall`|新規|
|91・93|背景|門から見える宿裏と動かない星|`night_star・仮`|`bq_village_night`|新規|
|96|背景|外通路と荷棚|`night_back・仮`|`bq_castle_cellar`|新規|
|99|背景|城門の交代場所|`night_watch・仮`|`bq2_lighthouse_night`|新規|
|100|背景|城から望む夜明け|`night_dawn・仮`|`bq2_breakwater_dawn`|新規|
|92|敵|石庭の夜鳥（待ち明かり）|`敵[92].look`|`Iblis`|新規|
|93|敵|宿裏の影ネズミ（小さな宿の歌）|`敵[93].look`|`Ham`|新規|

### 第11章　黒い楽団の本拠

|話|種類|場面・名前|置き場所|今の絵|作り方|
|---|---|---|---|---|---|
|101〜110|地図|黒い楽団の本拠|`BEAT_QUEST_MAPS[11].pic`|`bq_watchtower.jpg`|新規|
|101|背景|塔の入口と外梯子|`tower_ladder・仮`|`bq_watchtower`|新規|
|102|背景|稽古場と長い廊下|`tower_practice・仮`|`bq_castle_hall`|新規|
|103・109|背景|宿の連絡棚と卓|`tower_inn・仮`|`bq2_harbor_inn`|新規|
|104|背景|積み込み床と下りの足場|`tower_lift・仮`|`bq2_pier`|新規|
|105|背景|倉庫の保管棚|`tower_store・仮`|`bq3_storehouse`|新規|
|106|背景|宿の外の長椅子|`tower_bench・仮`|`bq_village_night`|新規|
|107|背景|送風室の奥の机|`tower_desk・仮`|`bq2_library`|新規|
|108|背景|塔の中枢と四天王の控え|`tower_core・仮`|`bq_castle_cellar`|新規|
|109|背景|上り口の広場|`tower_square・仮`|`bq3_bell_town`|新規|
|110|背景|塔の頂と空への上り口|`tower_summit・仮`|`bq0_bell_tower`|新規|
|103|敵|連絡棚の引き手（下りる名札）|`敵[103].look`|`Spooky`|新規|
|106|敵|宿口の黒栓（最後の宿屋）|`敵[106].look`|`Kuromy`|新規|

### 第12章　天空の舞台

|話|種類|場面・名前|置き場所|今の絵|作り方|
|---|---|---|---|---|---|
|111〜120|地図|天空の舞台|`BEAT_QUEST_MAPS[12].pic`|`bq0_bell_tower.jpg`|新規|
|111|背景|塔から続く上り口と前庭|`sky_stair・仮`|`bq2_breakwater_dawn`|新規|
|112|背景|曲の預かり棚|`sky_shelf・仮`|`bq2_library`|新規|
|113|背景|休憩所と渡り廊下|`sky_window・仮`|`bq2_inn_room_night`|新規|
|114|背景|空の回廊と足音の橋|`sky_bridge・仮`|`bq2_fog_bridge`|新規|
|115|背景|音返しの壁|`sky_wall・仮`|`bq_great_rock`|新規|
|116|背景|舞台裏の控えと通り|`sky_return・仮`|`bq_town_shop`|新規|
|117|背景|客席の下と幕の支え|`sky_seats・仮`|`bq_castle_hall`|新規|
|118|背景|楽屋の前と舞台への渡り|`sky_lights・仮`|`bq2_undersea_passage`|新規|
|119|背景|楽屋と舞台の袖|`sky_wings・仮`|`bq_castle_cellar`|新規|
|120|背景|天空の舞台|`sky_stage・仮`|`bq2_undersea_hall`|新規|
|120|背景|譜面が割れた舞台|`sky_release・仮`|`bq2_harbor_clear`|新規|
|120|背景|ハーモニア城の鐘楼|`sky_bell・仮`|`bq0_bell_tower`|転用候補|
|120|背景|主人公の家の戸口|`sky_door・仮`|`bq0_birthday_door`|転用候補|
|116|敵|戻り口の黒い紙（戻るための印）|`敵[116].look`|`Spooky`|新規|
