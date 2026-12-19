# ぽっけへ　第7章「雷の峠」の絵と修行

地図1枚、物語の背景17枠、山場の敵の新規候補4体、修行の小窓4か所です。すべて既存の絵で仮置きしました。第7章の地形は[制作前一覧](../bq-ch4-plus-art-queue-20261219-0203.md)の「細い稜線と沢を挟む高所の道」です。

## 地図

仮絵は `bq_great_rock.jpg`。左下の坂から茶屋と宿を回り、稲妻沢を渡ります。左手の鳴らない鐘から黒旗の稜線と送り樋をたどり、右上の峠の頂へ。実線が本筋、点線が修行です。専用絵が届いたら `BEAT_QUEST_MAPS[7]` の絵と `BEAT_QUEST_MAP_CH7` の縦横の座標を合わせ、`BEAT_QUEST_MAP_STANDIN` の7を外します。

## 物語と戦い

表の英字は `BEAT_QUEST_STORY_BG_CH7` の `<thunder_場所・仮>` に対応します。完成した場所から `BEAT_QUEST_STORY_BG` の本番用の表へ移すと、戦闘・技の演出・結果にも反映されます。敵表の `art: 'new'` が新規候補です。敵の絵だけを替える場合は `look` を指定し、種族と曲を残します。

|話|物語の場所と現在の仮絵|戦闘・技・結果|山場と今の絵|制作|
|---|---|---|---|---|
|61 坂の影|slope 砂の出口から山道へ＝bq_watchtower|slope|岩陰の雷ヤモリ／Kuromy|新規|
|62 のれんは内側|tea 峠の茶屋＝bq2_harbor_inn、shelter 雨よけ岩＝bq_great_rock|shelter|雨鳴りの大ムカデ／Zan|新規|
|63 石のしるし|inn 峠の宿＝bq_inn_room、path 標石のある道直し場＝bq_watchtower|path|標石かつぎ／Monol|既存|
|64 濡れない渡り|gorge 稲妻沢の一本橋＝bq2_fog_bridge|gorge|沢渡りの番人／Undine|既存|
|65 逆さの雷|bell 鳴らない鐘＝bq0_bell_tower、cliff 断崖の樋＝bq_watchtower|cliff|雷樋の走り獣／KenshiMocchi|既存|
|66 湯気の残る宿|inn に戻る、wood 宿裏の薪置き場＝bq3_storehouse|wood|薪置き場の火の玉／Mitarashi|新規|
|67 稜線の黒旗|ridge 黒旗の稜線＝bq_watchtower、chute 歌の送り樋＝bq2_fog_bridge|chute|脊の雷ツバメ／Pixie|新規|
|68 空へ送る札|dais 送り樋の通路と黒い台＝bq_castle_cellar、summit 峠の頂＝bq_watchtower|dais|黒い楽団の下っぱ隊長／BqBandMember|既存|
|69 椅子を二つ|doorstep 宿の軒下＝bq0_town_silent、cargo 荷降ろしの台＝bq3_island_quay、tea に戻る|cargo|峠の荷降ろし／Golem|既存|
|70 峠の鐘の下|summit 峠の頂、寄り道は bell、night 夜の峠の鐘の下＝bq2_lighthouse_night、dawn 夜明けの大時計の町＝bq0_town_morning|summit|ライガー／Tiger|既存|

- 62話で内側に向いた茶屋ののれん、69話で外に向いた「休み」の札が目印です。宿は63・66話で同じ場所に戻り、69話ではその軒下に椅子が二つ並びます。
- 65話と70話の鐘は同じものです。雷は地上から空へ走ります。68話の最後は頂を遠くから見る場面です。青い獣がいると分かるところまでに留めてください。70話のライガーは既存の顔 `images/monster-icons/face/tiger.png` と全身 `images/monsters/tiger.PNG` を使います。
- 70話の戦いのあと、ムーの姿を `images/enemies/moo.png` で初めて見せます。雲が閉じたあとの告白、夜のみゅあの隣に主人公が座る場面は、どちらも現在の出来事です。父の回想や新しい声は足しません。夜明けの窓に明かりが戻っても、大時計だけは止まったままです。

## 話し手の顔と名札

- 峠の宿の人（`npc_thunder_inn`）は名札のみです。タクト、ミーア、下っぱ隊長（`npc_minion_boss`）は既存の顔を使います。
- ライガー（`npc_liger`）とムー（`npc_mu_revealed`）は `STORY_GUEST_SPEAKERS` の `image` が台詞欄、`storyFigure` が場面中央の絵です。第4章のムー（`npc_mu`）は引き続き声だけです。章の外は `monhero_plaza` に戻ります。

## 修行の小窓

地図と選択時の札は `BEAT_QUEST_TRAIN_SPOTS[7]` の各 `pic` を使います。主だけと1戦です。手下2体は従来の3連戦用の設定です。修行は全会場を合わせて1日5回までで、本筋の進行には不要です。

|修行の場|開く話|選べるLv|手下2体|主|小窓の仮絵|
|---|---:|---|---|---|---|
|つづら折り|61|62〜70|Kuromy・Zan|岩棚の主／Monol|bq_great_rock|
|道直し場の石段|63|64〜72|Golem・Monol|石段の主／KenshiMocchi|bq_watchtower|
|稲妻沢の淵|65|66〜74|Undine・Pixie|沢の主／Mitarashi|bq2_bg_fog_bridge|
|黒旗の尾根|67|68〜76|Zan・Kuromy|尾根の主／Golem|bq_op_04_rock|
