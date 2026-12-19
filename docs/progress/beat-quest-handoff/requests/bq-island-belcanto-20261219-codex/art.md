# ぽっけへ　宝箱の島と炎の山の絵

[制作前一覧](../bq-ch4-plus-art-queue-20261219-0203.md)の順でお願いします。新しく描いたものはありません。戦闘・技の演出・結果は同じ場面を使うので、専用の戦闘背景を別に作る必要はありません。

## 第3章　宝箱の島

島の地図、背景9枚と山場の絵4体は既存のものを使用。第21〜30話の戦いは順に浜、林、鈴の通り、岬、薬草畑、荷揚げ場、倉庫、倉庫から荷揚げ場、浜、岬。色が戻った岬は勝利後の物語まで出しません。宿は会話用です。

進行に必須の不足なし。修行の小窓を第2章と同じ専用絵にする場合の候補は下の4点。今はそれぞれ浜、林、薬草畑、荷揚げ場を切り出して表示します。

## 第4章　炎の山 ベルカント城

**地図1枚、場面14枠、敵の新規絵候補5体**。場面数は差し替え先の数です。同じ構図で使える場所は共用できます。

- 地図は `bq_watchtower.jpg` で仮置き。ふもとから城門、城下、石運び場、排煙樋、鐘楼、回廊、鐘つき台、大鐘の間へ上る道。専用絵が届いたら `BEAT_QUEST_MAP_CH4` の縦と横の座標を合わせ、`BEAT_QUEST_MAP_STANDIN` の4を外します。[縦](ch4/ep31-map-390.jpg)・[横](ch4/ep31-map-844.jpg)
- 下の場所は `BEAT_QUEST_STORY_BG_CH4` の `<belcanto_場所・仮>`。絵が届いた分だけ `BEAT_QUEST_STORY_BG` の本番の表へ移すと戦いにも反映されます。第37話の回想は第0章の鐘楼を残します。手と綱の描写は地の文で補い、父の顔と声は出しません。第40話の影は台本の地の文とムーの名札のみ。展望台から森を見せる絵は大鐘の間と区別してください。
- 敵の「新規」は元の敵表で `art: 'new'` のもの。絵だけ替えるときは第3章と同様に `look` を使い、種族と曲を保ってください。

|話|物語の場所と仮の絵|戦闘・技・結果の場所|山場と今の絵|制作|
|---|---|---|---|---|
|31 朝が二度来る|gate 城門＝bq_field_gate|gate|火の粉かじり／Mitarashi|既存|
|32 片方の手袋|yard 坂・訓練庭＝bq0_town_morning|yard|熱石の見張り／Monol|既存|
|33 ぬるいスープ|inn 宿＝bq_inn_room、stairs 石段＝bq_watchtower|stairs|石段の火蜥蜴／Eiki|新規|
|34 空いた横の席|square 広場＝bq0_town_morning、quarry 石運び場＝bq_castle_cellar|quarry|炉端の石運び／Golem|既存|
|35 火の通る道|ledge 黒い岩棚＝bq_watchtower、flue 排煙樋＝bq_castle_cellar|flue|煙道の岩ヘビ／Spooky|新規|
|36 騎士の手袋|inn、hut 見習い小屋＝bq3_storehouse、tower 鐘つき台＝bq0_bell_tower|tower|火花のかぶと／Dreamy|新規|
|37 火の中の羽根|chains 鐘楼の足場・鎖の道＝bq0_bell_tower|chains|鎖を引く火トカゲ／Kuromy|新規|
|38 夕方の引換券|gallery 回廊・受取所＝bq_castle_hall|gallery|黒い楽団の下っぱ隊長／BqBandMember|既存|
|39 最後の火番|宿の前、鐘つき台|tower|鐘つき台の火番／Tiger|既存|
|40 夕鐘のゆくえ|bell 大鐘の間＝bq0_bell_tower、outlook 展望台＝bq0_town_silent|bell|ヒノトリ／Iblis|新規|

## 修行の小窓と強さ

地図の小窓と選択時の札を兼用します。戦いは第1・2章と同様に主だけと1戦、修行中の背景も従来のまま。最初の2体は手下の設定で、現行の1戦には登場しません。入口は各話の勝利後。修行をしなくても先に進めます。既存の1日5回を全会場で共用します。

|場所|開く話|選べるLv|手下2体|主|小窓の仮絵|
|---|---:|---|---|---|---|
|貝殻の砂浜|21|22〜30|Oboro・Ark|Undine|bq3_bg_beach|
|浜の林の奥|22|24〜32|Ham・Pixie|BqMimic|bq3_bg_grove|
|薬草畑の坂|25|26〜34|Ghost・Ham|Plant|bq3_bg_herb_hill|
|荷揚げ場の桟橋|26|28〜36|Yaobikuni・Illumine|Monol|bq3_bg_island_quay|
|城門の訓練庭|31|32〜40|Mitarashi・Ham|Tiger|bq_field_gate|
|灰の石段|33|34〜42|Monol・Mitarashi|Eiki|bq_watchtower|
|排煙樋のわき道|35|36〜44|Eiki・Ghost|Spooky|bq_castle_cellar|
|鐘楼の回廊|38|38〜46|Dreamy・Kuromy|BqTrumpet|bq_castle_hall|

第1・2章の強さはそのまま。第3・4章は各章内の山場の換算HP・攻撃係数を基準に、Lvが上がるたびにそれぞれ5.5%・3.5%伸びるように各話から逆算し、最も低い値に従来の82%・86%を掛けました。章末を超えた分は従来の延長式。第29話→30話で修行の主の攻撃係数が0.533→1.505と跳ねた試作を、0.533→0.552に変更しました。全16か所で選べるLvの両端、解放前後、隣り合うLvで強さが逆転しないことを検査しました。
