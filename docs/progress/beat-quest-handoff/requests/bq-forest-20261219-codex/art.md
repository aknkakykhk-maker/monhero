# ぽっけへ　第5章「迷いの森」の絵と修行

[制作前一覧](../bq-ch4-plus-art-queue-20261219-0203.md)の第5章分です。**地図1枚、場面14枠、山場の敵の新規候補6体、修行の小窓4か所**。今回はすべて手元の既存素材でつないでいます。14枠は差し替え先の数です。戦闘・技の演出・結果は各話の山場と同じ絵を使えます。

## 地図

[縦](ep41-map-390.jpg)・[横](ep41-map-844.jpg)の仮絵は `forest_deep.jpg`。左下の入口から木の根の宿を通り、小川と巨木を回って右下の根の門へ進みます。実線が本筋、点線は修行です。入口と出口はひと続きの森と分かる別の構図でお願いします。専用の地図が届いたら `BEAT_QUEST_MAPS[5]` の絵と `BEAT_QUEST_MAP_CH5` の縦横の座標を合わせ、`BEAT_QUEST_MAP_STANDIN` の5を外します。

## 物語と戦い

表の英字は `BEAT_QUEST_STORY_BG_CH5` の `<forest_場所・仮>` に対応します。右辺は仮の背景IDです。完成した分を `BEAT_QUEST_STORY_BG` の本番の表へ移すと戦闘側にも反映されます。敵の「新規」は敵表で `art: 'new'` のもの。絵だけ替えるときは第3章と同じく `look` を指定し、種族と曲は残します。

|話|物語の場所と現在の仮絵|戦闘・技・結果|山場と今の絵|制作|
|---|---|---|---|---|
|41 まるい切り株|edge 木立の縁＝forest_morning、stump 三つの輪のある切り株＝forest_deep|stump|こずえの羽虫／Pixie|新規|
|42 折り目の作戦|spring 落ち葉の小道と石の水場＝bq3_grove|spring|落ち葉のかくれ虫／Plant|新規|
|43 帰る印|inn 木の根の宿＝bq_inn_room、square 宿の広場＝forest_deep|square|根を揺らすやまね／Mocchi|新規|
|44 赤い葉の裏|red 赤葉の林＝forest_evening、ridge 尾根渡り＝bq_watchtower|ridge|尾根渡りのハム／Ham|既存|
|45 うしろのこだま|brook 小川の飛び石と折れ枝の斜面＝bq3_grove|brook|川石の音まね／Undine|新規|
|46 録れなかった音|inn に戻る、shelf 落ち葉棚＝forest_morning|shelf|葉棚のかぎ爪／Zan|新規|
|47 三度目の輪|stump に戻る、hollow 切り株の根穴＝bq_whisper_cave|hollow|根穴の葉トカゲ／Yggdrasil|新規|
|48 葉の受取台|counter 荷の通りの受取台＝forest_deep|counter|黒い楽団の下っぱ隊長／BqBandMember|既存|
|49 ほんとの声|garden 宿裏の呼び声の庭＝forest_evening|garden|呼び声の番人／Ghost|既存|
|50 葉ずれの出口|gate 根の門＝forest_morning、exit 森の出口＝bq_windmill_hill|gate|キュービ／Kyubi|既存|

- 目印の切り株は41話と47話で同じものです。裏の枝にある布の旗、根穴、風の通り道が手がかりです。宿は43話と46話で再訪し、49話の庭から窓を見せます。
- 第49話は第0章の[部屋](ep49-memory-1-390.jpg)と[歌の広場](ep49-memory-2-390.jpg)を使い、[庭](ep49-return-390.jpg)に戻ります。回想用の新しい肖像はありません。「宿の人」「手招きする影」は名札のみ。章の外は既存の `monhero_plaza` です。

## 修行の小窓

地図と選択時の札に同じ絵を出します。専用絵を作る場合は `BEAT_QUEST_TRAIN_SPOTS[5]` の各 `pic` が差し替え先です。主だけと1戦、手下2体は従来の3連戦用の設定です。修行中は従来の背景で、全会場合わせて1日5回。本筋の進行に修行は不要です。

|修行の場|開く話|選べるLv|手下2体|主|小窓の仮絵|
|---|---:|---|---|---|---|
|[木立の縁](train-0-390.jpg)|41|42〜50|Ham・Mocchi|Pixie|forest_morning|
|[木の根の広場](train-1-390.jpg)|43|44〜52|Mocchi・Pixie|Plant|forest_deep|
|[小川の飛び石](train-2-390.jpg)|45|46〜54|Oboro・Ham|Undine|bq3_bg_grove|
|[切り株の根穴](train-3-390.jpg)|47|48〜56|Zan・Ghost|Yggdrasil|bq_whisper_cave|

[第4章との強さの比較と修行の測定](balance.md)
