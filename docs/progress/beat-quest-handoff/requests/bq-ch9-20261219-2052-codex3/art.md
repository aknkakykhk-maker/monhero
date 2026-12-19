# ♪ぽっけ♪へ　第9章「霧の墓所」の絵と修行

[第9章の台本](https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-quest-astra-2026-12-12/received/ch9-script-draft_v3.md)と[制作前一覧](../bq-ch4-plus-art-queue-20261219-0203.md)に合わせています。地図1枚、物語の背景13枠、修行の小窓4か所を仮置きしました。敵の新規候補は**第81話の門前の夜すずめ**です。

## 地図　灯籠をたどる道

左下の門から、灯籠が並ぶ小道と浅い池を渡ります。右手の花の墓列から折り返し、灯守りの休み所と石穴を経て、中央上の霧の舞台へ。奥の夜の城や墓の持ち主がわかる印は地図に入れず、数字、道の線、修行の印も画面で重ねます。

|左端|左寄り|中央|右寄り|右端|
|---|---|---|---|---|
| | |90 霧の舞台| | |
| |89 灯籠庭|（石穴の響き道）| |（白い花の小道）|
|（霧門の脇道）|88 楽団の台|87 石の響き穴|86 灯守り|85 花の墓列|
|81 石の門|82 石橋|83 休み所|84 露の池|（露の池のほとり）|

仮絵は `images/story-bg/bq2_bg_fog_bridge.jpg`。専用絵に替えるときは `BEAT_QUEST_MAPS[9].pic` と `BEAT_QUEST_MAP_CH9` の縦横14点を合わせ、灯りと道が画面の印で隠れないことを確かめて `BEAT_QUEST_MAP_STANDIN` の9を外します。

## 各話の背景と山場

`BEAT_QUEST_STORY_BG_CH9` の gate は `<mist_gate・仮>` です。「＝」の右は仮絵の名前。戦闘背景はその話の道中、山場、技の演出と結果で共用します。制作欄は敵の絵についてです。

|話|場面と今の絵|戦闘背景|山場／見た目|制作|
|---|---|---|---|---|
|81 石の門|gate 墓所入口の石の門＝bq_field_gate|gate|門前の夜すずめ／Pixie|**要新規**|
|82 後ろの勇者|bridge 灯籠の小道と石橋＝bq2_fog_bridge|bridge|石橋の灯の影／Spooky|既存|
|83 注文の多い灯|rest 門前の休み所＝bq2_harbor_inn、edge 休み所のそばの石の縁＝bq_great_rock|edge|かすれた名前の影／Ghost|既存|
|84 露の渡し|pond 浅い池と苔の石＝bq2_fog_bridge|pond|露の渡し守り／Snegurochka|既存|
|85 名のない花|flower 花の墓列と石の手すり＝bq3_herb_hill|flower|花を隠す白い尾／Kyubi|既存|
|86 おやすみの場所|door 墓守りの休み所と戸口＝bq2_inn_room_night、回想 誕生日の朝＝bq0_birthday_door（既存）|door|眠れない灯守り／Dreamy|既存|
|87 光の手前|stone 霧の下の石の響き穴＝bq_whisper_cave|stone|石穴のまもり手／Monol|既存|
|88 眠りの取り分|stand 歌の控え所と楽団の台＝bq3_storehouse|stand|黒い楽団の下っぱ隊長／BqBandMember|既存|
|89 静かな合図|garden 門前の灯籠庭＝bq_village_night|garden|灯籠の見守り／Spooky|既存|
|90 帰る子守歌|stage 墓所の奥の霧の舞台＝bq2_fog_bridge、dawn 歌が戻ったあと＝bq2_breakwater_dawn、castle 遠くに見える夜の城＝bq_watchtower|stage|ゴースト／Ghost|既存|

- 第81話の石の隙間に白い花。第82話は両側に二つずつの灯籠。第84話では同じ仮絵を使っていますが、苔の石が水面にのぞく低い道にします。橋、池、最後の舞台で地面の形を変えます。
- 第85話は母の墓でみゅあが語る場面です。名前や顔を先に絵で見せず、白い花と手すりを残します。第86話で父の足音を思い出すところは序章の誕生日の朝の絵を使います。
- 第87話は穴に響く音、第88話は台に残った古い荷札、第89話は少ない灯りを目印にします。第90話でゴーストに勝ってから、母の声が一小節だけ戻り、タクトが銀から光になります。dawn はその後だけ。castle は夜が明けない遠くの城で、第91話の門とつながります。

## 敵と話者

- 第81話は夜すずめが低く羽を広げて霧を押す姿。今の Pixie の技と曲は保ち、専用絵が来たら `look` で見た目を替えます。
- 第83・86話の幽霊 `npc_mist_spirit` と時計番は名前のみ。第90話のゴースト `npc_mist_ghost` は別の話者で、顔は `images/monster-icons/face/ghost.png`、全身は `images/monsters/ghost.png`。母の声が戻る前に全身の絵を消します。
- タクトの顔は既存の `images/story-guests/takt_face.png`。銀から光への変化は物語の文で伝えます。姿を描き分ける場合は、勝利後の切り替えを先に確かめてください。

## 修行の小窓

地図と案内で同じ絵を使います。`BEAT_QUEST_TRAIN_SPOTS[9]` の各 `pic` は `images/story-bg/` 以下です。小さくても霧門、池の水鏡、白い花、石穴の輪郭で区別します。実際に戦うのは主の1体だけです。

|修行の場|開く話|選べるLv|手下の設定|主|今の小窓|
|---|---:|---|---|---|---|
|霧門の脇道|81|82〜90|Pixie・Monol|霧門の主／Spooky|bq_field_gate.jpg|
|露の池のほとり|83|84〜92|Undine・Melody|水鏡の主／Orihime|bq2_bg_fog_bridge.jpg|
|白い花の小道|85|86〜94|Kyubi・Suezo|小道の主／MelWhip|bq3_bg_herb_hill.jpg|
|石穴の響き道|87|88〜96|Monol・Ark|こだまの主／Ghost|bq_whisper_cave.jpg|
