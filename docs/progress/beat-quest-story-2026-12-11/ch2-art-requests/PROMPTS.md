# ビートクエスト第2章「港町ミナトーン」の絵と曲の頼み文(チャッピー用・Suno 用・2026-12-13 ビート部)

社長(12/13): 「画像は用意する。プロンプトよろしく。ちゃんとまとめて保存させてクロードにプロンプト返すやり方で」。
**下の枠の中をそのままコピーして、まとまりごとに別の会話で貼る。** 人物は1人ずつ別の会話。全部で 5つの会話(絵5)。曲(F)は社長 12/14 の決めで使わない。
決まりの本文は `.claude/skills/monhero-image-generation/SKILL.md`「チャッピーに絵を頼むプロンプト」。検査 `node tools/art/chappy-prompt-check.js`。
できた絵の置き場所: `tools/art-sources/beat-quest-ch2/received/`(チャッピーが main へ直接コミット)。受け取ったら、そのまま入れず `monster-hero/images/CLAUDE.md` の手順で入れる。
台本は [`../ch2-script.md`](../ch2-script.md)。どの場面にどの絵を使うかは、第2章を入れる枝(claude/beat-quest-ch2-story)の `ch2-implement.md`。

| # | まとまり | 枚数 | ファイル |
| --- | --- | --- | --- |
| A | 背景その1(岩の橋の霧・灯台 昼/夜・宿の前・桟橋) | 5 | bq2_bg_fog_bridge.png・bq2_bg_lighthouse_day.png・bq2_bg_lighthouse_night.png・bq2_bg_harbor_inn.png・bq2_bg_pier.png |
| B | 背景その2(図書館・宿の夜の部屋・防波堤の明け方・海底通路・海底の広間) | 5 | bq2_bg_library.png・bq2_bg_inn_room_night.png・bq2_bg_breakwater_dawn.png・bq2_bg_undersea_passage.png・bq2_bg_undersea_hall.png |
| C | 地図と修行の場 | 5 | bq2_map_harbor.png・bq2_spot_breakwater.png・bq2_spot_pier_back.png・bq2_spot_night_reef.png・bq2_spot_undersea_cave.png |
| D | 顔: あつの父(透過) | 1 | bq2_face_atsu_father.png |
| E | 顔: 漁師(透過) | 1 | bq2_face_fisherman.png |
| F | 曲「海の旋律」(Suno) | 1 | 第10話で歌が戻る行の曲 |

## A. 背景その1(5枚)

```
スマホのカードバトルゲーム「モンスターヒーロー」の音ゲー×RPGのモード「ビートクエスト」の、第2章「港町ミナトーン」(霧に包まれた海辺の港町)のお話の場面の背景のイラストを5枚を作ってください。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- 第1章の背景(この塗り・明るさにそろえる): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/bq_village_day.jpg
- もう1枚: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/bq_watchtower.jpg
- もう1枚: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/bq_inn_room.jpg
  この3枚と同じ塗り・同じ明るさの、やわらかいアニメ調の背景画にする。5枚を並べても、第1章と同じゲームの背景に見えること
- 港町の話の流れ(台本): https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-quest-story-2026-12-11/ch2-script.md
- 開けなかったら、作り始めずにそう言う

■描く場面(5枚。1枚ずつ順に作って見せる)
1. bq2_bg_fog_bridge.png(名前 bq2_bg_fog_bridge): 岩の橋の霧(第1話): 大きな岩の背中のような石の橋を渡りきった先。港町が真っ白な霧に包まれ、建物の形がうっすら見えるだけ。遠くの高い所に灯台
2. bq2_bg_lighthouse_day.png(名前 bq2_bg_lighthouse_day): 灯台(昼・第2話と第6話): 海に突き出た岩場に立つ白い石の灯台。てっぺんの窓は大きなガラス。霧が少し残る昼。足もとに引き綱をつなぐ鉄の輪
3. bq2_bg_lighthouse_night.png(名前 bq2_bg_lighthouse_night): 灯台(夜・第7話): 上と同じ灯台の夜。てっぺんの窓から細い光の帯が海へのびる。沖に小さな船の明かりがいくつか
4. bq2_bg_harbor_inn.png(名前 bq2_bg_harbor_inn): 宿の前の港町(第3話): 波止場ぞいの2階建ての宿屋(木の看板・干した布団が見える)。石畳の道、向こうに海と停まった小舟
5. bq2_bg_pier.png(名前 bq2_bg_pier): 桟橋(第4話): 木の長い桟橋。漁の網が干してある。霧の向こうに沖の帆が並ぶ。桟橋のつけねに小さな漁師小屋
- 人物・モンスター・文字は描かない(背景だけ。あとで人物の絵を手前に重ねる)
- 大事な物は真ん中の縦長の範囲に寄せる(縦長のスマホの画面で左右が切れても分かるように)
- 5枚とも同じ港町に見えること(石畳・白い壁と青い屋根・灯台・霧の色をそろえる)

■絵
- どれも正方形(1080×1080 くらい)。画面いっぱいの背景画
- PNG。文字・枠・ロゴは入れない

■絶対に守ること(1つでも外れたら作り直す)
- 手本と同じ絵の雰囲気(塗り・明るさ)。写真風・3D風にしない
- 人物・モンスター・文字を入れない
- 見せる前に1枚ごとに「手本と同じ雰囲気か」「人物や文字が入っていないか」「大事な物が真ん中に寄っているか」を自分で確かめて一言そえる

■GitHubへ置く
描き直さず・縮めず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/beat-quest-ch2/received/
ファイル名: bq2_bg_fog_bridge.png、bq2_bg_lighthouse_day.png、bq2_bg_lighthouse_night.png、bq2_bg_harbor_inn.png、bq2_bg_pier.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: ビートクエスト第2章の背景 その1(チャッピーで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、PNG をそのまま渡す(何枚もあるときは ZIP にまとめる)。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。ビートクエスト第2章「港町ミナトーン」の背景(その1・5枚)を置きました。
置き場所:
  tools/art-sources/beat-quest-ch2/received/bq2_bg_fog_bridge.png
  tools/art-sources/beat-quest-ch2/received/bq2_bg_lighthouse_day.png
  tools/art-sources/beat-quest-ch2/received/bq2_bg_lighthouse_night.png
  tools/art-sources/beat-quest-ch2/received/bq2_bg_harbor_inn.png
  tools/art-sources/beat-quest-ch2/received/bq2_bg_pier.png
コミット: (コミットのリンク)
お願い: 第2章のお話の背景として、今のお話の背景(monster-hero/images/story-bg/)と同じ 1080×1080 にそろえて入れ、data/assistants.js の BEAT_QUEST_STORY_BG の第2章の仮の名前(<…・仮>)をこの絵へ差し替えてください。そのまま入れず monster-hero/images/CLAUDE.md の手順で、形だけそろえて入れてください(縮めるのは形をそろえる分だけ)。一覧は docs/progress/beat-quest-story-2026-12-11/ch2-art-requests/PROMPTS.md。台帳に1行足してください。
---
```

## B. 背景その2(5枚)

```
スマホのカードバトルゲーム「モンスターヒーロー」の音ゲー×RPGのモード「ビートクエスト」の、第2章「港町ミナトーン」(霧に包まれた海辺の港町)のお話の場面の背景のイラストを5枚を作ってください。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- 第1章の背景(この塗り・明るさにそろえる): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/bq_village_day.jpg
- もう1枚: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/bq_watchtower.jpg
- もう1枚: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/bq_inn_room.jpg
  この3枚と同じ塗り・同じ明るさの、やわらかいアニメ調の背景画にする。5枚を並べても、第1章と同じゲームの背景に見えること
- 港町の話の流れ(台本): https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-quest-story-2026-12-11/ch2-script.md
- 開けなかったら、作り始めずにそう言う

■描く場面(5枚。1枚ずつ順に作って見せる)
1. bq2_bg_library.png(名前 bq2_bg_library): 港の図書館(第4話・第5話): 背の高い本棚が並ぶ、明るい木の図書館。丸い窓から海が見える。受付のカウンター
2. bq2_bg_inn_room_night.png(名前 bq2_bg_inn_room_night): 宿の夜の部屋(第7話): 宿の2階の客室の夜。布団が並び、窓の外から灯台の細い光が部屋の中を行ったり来たり照らしている
3. bq2_bg_breakwater_dawn.png(名前 bq2_bg_breakwater_dawn): 防波堤の明け方(第8話): 石の防波堤の明け方。潮が引いて、岩場の下にガラス張りの通路の入り口が見えている。空は薄いピンクと水色
4. bq2_bg_undersea_passage.png(名前 bq2_bg_undersea_passage): 海底通路(第8話・第9話): 海の底を通るガラス張りのトンネル。天井のガラスの向こうに魚が泳ぎ、青い光がゆらぐ。足もとに潮だまり
5. bq2_bg_undersea_hall.png(名前 bq2_bg_undersea_hall): 海底の広間(第10話): 海の底の丸い大きな広間。天井はガラスの丸屋根で、その向こうに船ほどもある大きな影がうっすら映っている(影だけ。生き物の姿ははっきり描かない)
- 人物・モンスター・文字は描かない(背景だけ。あとで人物の絵を手前に重ねる)
- 大事な物は真ん中の縦長の範囲に寄せる(縦長のスマホの画面で左右が切れても分かるように)
- 5枚とも同じ港町に見えること(石畳・白い壁と青い屋根・灯台・霧の色をそろえる)

■絵
- どれも正方形(1080×1080 くらい)。画面いっぱいの背景画
- PNG。文字・枠・ロゴは入れない

■絶対に守ること(1つでも外れたら作り直す)
- 手本と同じ絵の雰囲気(塗り・明るさ)。写真風・3D風にしない
- 人物・モンスター・文字を入れない
- 見せる前に1枚ごとに「手本と同じ雰囲気か」「人物や文字が入っていないか」「大事な物が真ん中に寄っているか」を自分で確かめて一言そえる

■GitHubへ置く
描き直さず・縮めず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/beat-quest-ch2/received/
ファイル名: bq2_bg_library.png、bq2_bg_inn_room_night.png、bq2_bg_breakwater_dawn.png、bq2_bg_undersea_passage.png、bq2_bg_undersea_hall.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: ビートクエスト第2章の背景 その2(チャッピーで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、PNG をそのまま渡す(何枚もあるときは ZIP にまとめる)。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。ビートクエスト第2章「港町ミナトーン」の背景(その2・5枚)を置きました。
置き場所:
  tools/art-sources/beat-quest-ch2/received/bq2_bg_library.png
  tools/art-sources/beat-quest-ch2/received/bq2_bg_inn_room_night.png
  tools/art-sources/beat-quest-ch2/received/bq2_bg_breakwater_dawn.png
  tools/art-sources/beat-quest-ch2/received/bq2_bg_undersea_passage.png
  tools/art-sources/beat-quest-ch2/received/bq2_bg_undersea_hall.png
コミット: (コミットのリンク)
お願い: 第2章のお話の背景として、今のお話の背景(monster-hero/images/story-bg/)と同じ 1080×1080 にそろえて入れ、data/assistants.js の BEAT_QUEST_STORY_BG の第2章の仮の名前(<…・仮>)をこの絵へ差し替えてください。そのまま入れず monster-hero/images/CLAUDE.md の手順で、形だけそろえて入れてください(縮めるのは形をそろえる分だけ)。一覧は docs/progress/beat-quest-story-2026-12-11/ch2-art-requests/PROMPTS.md。台帳に1行足してください。
---
```

## C. 地図と修行の場(5枚)

```
スマホのカードバトルゲーム「モンスターヒーロー」の音ゲー×RPGのモード「ビートクエスト」の、第2章「港町ミナトーン」(霧に包まれた海辺の港町)の物語の地図の絵1枚と、修行の場の絵4枚を作ってください。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- 第1章の地図に使っている絵(この雰囲気・明るさにそろえる): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/bq_field_gate.jpg
- 第1章の修行の場の絵: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/bq_windmill_hill.jpg と https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/bq_whisper_cave.jpg
- 港町の話の流れ(台本): https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-quest-story-2026-12-11/ch2-script.md
- 開けなかったら、作り始めずにそう言う

■描く物(5枚。1枚ずつ順に作って見せる)
1. bq2_map_harbor.png(地図の地): 霧の港町ミナトーンを少し上から見た景色。手前の岩の橋 → 港町(宿・桟橋・図書館) → 海に突き出た灯台 → 沖の海、と奥へ続く。上に10個の丸い印と道を重ねるので、細かい物は置きすぎず、広い地面と海を残す
2. bq2_spot_breakwater.png(修行の場「霧の防波堤」): 霧の中の長い石の防波堤
3. bq2_spot_pier_back.png(修行の場「桟橋の裏」): 桟橋の下の、杭が並ぶ浅い水辺
4. bq2_spot_night_reef.png(修行の場「夜の岩場」): 夜の岩場。遠くに灯台の光
5. bq2_spot_undersea_cave.png(修行の場「海底のほら穴」): 青い光のさす海の底のほら穴
- 人物・モンスター・文字・印は描かない(地図の印はゲームが重ねる)
- 5枚とも同じ港町に見えること

■絵
- どれも正方形(1080×1080 くらい)。画面いっぱいの絵
- PNG。文字・枠・ロゴは入れない

■絶対に守ること(1つでも外れたら作り直す)
- 手本と同じ絵の雰囲気(塗り・明るさ)。写真風・3D風にしない
- 人物・モンスター・文字を入れない
- 見せる前に1枚ごとに「手本と同じ雰囲気か」「人物や文字が入っていないか」を自分で確かめて一言そえる

■GitHubへ置く
描き直さず・縮めず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/beat-quest-ch2/received/
ファイル名: bq2_map_harbor.png、bq2_spot_breakwater.png、bq2_spot_pier_back.png、bq2_spot_night_reef.png、bq2_spot_undersea_cave.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: ビートクエスト第2章の地図と修行の場の絵(チャッピーで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、PNG をそのまま渡す(何枚もあるときは ZIP にまとめる)。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。ビートクエスト第2章「港町ミナトーン」の地図の絵と修行の場の絵(5枚)を置きました。
置き場所:
  tools/art-sources/beat-quest-ch2/received/bq2_map_harbor.png
  tools/art-sources/beat-quest-ch2/received/bq2_spot_breakwater.png
  tools/art-sources/beat-quest-ch2/received/bq2_spot_pier_back.png
  tools/art-sources/beat-quest-ch2/received/bq2_spot_night_reef.png
  tools/art-sources/beat-quest-ch2/received/bq2_spot_undersea_cave.png
コミット: (コミットのリンク)
お願い: 地図の絵は第2章の地図の地(80-screen-rhythm-quest.jsx の BEAT_QUEST_MAPS の 2)、4枚は第2章の修行の場(BEAT_QUEST_TRAIN_SPOTS の 2 の pic)として入れてください。第1章と同じく小さい版も作ってください(tools/image/make-small-art.js)。そのまま入れず monster-hero/images/CLAUDE.md の手順で、形だけそろえて入れてください(縮めるのは形をそろえる分だけ)。一覧は docs/progress/beat-quest-story-2026-12-11/ch2-art-requests/PROMPTS.md。台帳に1行足してください。
---
```

## D. 顔: あつの父(1人・別の会話)

```
スマホのカードバトルゲーム「モンスターヒーロー」の音ゲー×RPGのモード「ビートクエスト」の、第2章「港町ミナトーン」(霧に包まれた海辺の港町)の登場人物「あつの父(宿のおやじ)」の顔の絵を1枚を作ってください。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- あつ(この人の息子・顔立ちをそろえる): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/assistant/face/atsu_normal.PNG
- あつ(笑った顔): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/assistant/face/atsu_happy.PNG
- ゲームの大人の男性の顔の描き方の手本: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-guests/kuroba_face.png
- 開けなかったら、作り始めずにそう言う

■描く人: あつの父(宿のおやじ)
- 港町の宿屋の主人。40代の明るくて豪快な父親。くだけた親父言葉で話す。白いエプロン、袖をまくった腕
- **あつの父親なので、手本のあつと並べてすぐ親子と分かる顔立ちにする**(髪の色・目の形・眉をあつに寄せ、大人の男らしく少し骨太に)
- 笑っている顔(ふだんの表情)

■絵(名前 bq2_face_atsu_father)
- 正方形(1024×1024 くらい)。胸から上。顔が真ん中で、頭の上に少し余白
- 背景は透明(透過 PNG)。白や単色で塗らない
- 文字・枠・ロゴは入れない

■絶対に守ること(1つでも外れたら作り直す)
- 手本の顔の絵と同じ描き方(塗り・線・目の描き方)。写真風・3D風にしない
- 背景を透明にする
- あつと親子に見えること(並べて確かめる)
- 見せる前に「手本と同じ描き方か」「背景が透明か」を自分で確かめて一言そえる

■GitHubへ置く
描き直さず・縮めず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/beat-quest-ch2/received/
ファイル名: bq2_face_atsu_father.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: ビートクエスト第2章の顔 あつの父(宿のおやじ)(チャッピーで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、PNG をそのまま渡す(何枚もあるときは ZIP にまとめる)。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。ビートクエスト第2章「港町ミナトーン」の顔の絵「あつの父(宿のおやじ)」を置きました。
置き場所:
  tools/art-sources/beat-quest-ch2/received/bq2_face_atsu_father.png
コミット: (コミットのリンク)
お願い: 第2章の話し手「あつの父(宿のおやじ)」(data/assistants.js の id npc_inn)の顔として、ほかの話し手の顔(monster-hero/images/story-guests/)と同じ寄り具合で入れてください。縁は原本のまま。そのまま入れず monster-hero/images/CLAUDE.md の手順で、形だけそろえて入れてください(縮めるのは形をそろえる分だけ)。一覧は docs/progress/beat-quest-story-2026-12-11/ch2-art-requests/PROMPTS.md。台帳に1行足してください。
---
```

## E. 顔: 漁師(1人・別の会話)

```
スマホのカードバトルゲーム「モンスターヒーロー」の音ゲー×RPGのモード「ビートクエスト」の、第2章「港町ミナトーン」(霧に包まれた海辺の港町)の登場人物「漁師」の顔の絵を1枚を作ってください。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- ゲームの年配の男性の顔の描き方の手本: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-guests/grandfather_face.png
- もう1枚(大人の男性の顔): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-guests/kuroba_face.png
- 開けなかったら、作り始めずにそう言う

■描く人: 漁師
- 港町の年配の漁師。日に焼けた肌、白いあごひげ、ねじりはちまきか毛糸の帽子。人のよさそうな目
- ふだんの落ち着いた顔

■絵(名前 bq2_face_fisherman)
- 正方形(1024×1024 くらい)。胸から上。顔が真ん中で、頭の上に少し余白
- 背景は透明(透過 PNG)。白や単色で塗らない
- 文字・枠・ロゴは入れない

■絶対に守ること(1つでも外れたら作り直す)
- 手本の顔の絵と同じ描き方(塗り・線・目の描き方)。写真風・3D風にしない
- 背景を透明にする
- 手本の人物にそっくりにしない(別の人に見えること)
- 見せる前に「手本と同じ描き方か」「背景が透明か」を自分で確かめて一言そえる

■GitHubへ置く
描き直さず・縮めず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/beat-quest-ch2/received/
ファイル名: bq2_face_fisherman.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: ビートクエスト第2章の顔 漁師(チャッピーで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、PNG をそのまま渡す(何枚もあるときは ZIP にまとめる)。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。ビートクエスト第2章「港町ミナトーン」の顔の絵「漁師」を置きました。
置き場所:
  tools/art-sources/beat-quest-ch2/received/bq2_face_fisherman.png
コミット: (コミットのリンク)
お願い: 第2章の話し手「漁師」(data/assistants.js の id npc_net)の顔として、ほかの話し手の顔(monster-hero/images/story-guests/)と同じ寄り具合で入れてください。縁は原本のまま。そのまま入れず monster-hero/images/CLAUDE.md の手順で、形だけそろえて入れてください(縮めるのは形をそろえる分だけ)。一覧は docs/progress/beat-quest-story-2026-12-11/ch2-art-requests/PROMPTS.md。台帳に1行足してください。
---
```

## F. 曲「海の旋律」(Suno)

> **使わない(2026-12-14 社長「曲は新規で作らないで、基本はありもので雰囲気に合うやつを使って」)。** 「海の旋律」は今ある曲「風がそよぐ場所」を正式に使う。下は控えとして残す。

使う所: 第2章第10話の終わり、歌姫ミーアの声が戻って港じゅうに歌が届く行(台本 `bgm:'<海の旋律・仮>'`)。そのあとの章の終わりまで流れる。
Suno では歌詞と曲の雰囲気を下の枠から貼る。2〜3曲できたら、いちばん合う1曲を選ぶ。

```
(Suno の「Style of Music」に貼る)
gentle J-pop ballad, female vocal, soft and warm, harbor town at dawn, accordion, acoustic guitar, light strings, waves, 3/4 waltz feel, hopeful, homecoming, 90 bpm

(「Lyrics」に貼る)
[Intro]
[Verse]
霧のむこうで 手をふるの
大きく 大きく ひと休み
とどかなくても 歌ってた
帰る舟を 呼ぶために

[Chorus]
おかえりなさい 海の旋律
ひと息ぶんの しずけさのあと
灯台の窓から 港じゅうへ
ただいまの声が かえってくる

[Outro]
おかえりなさい
```

**保存(社長の手で)**: できた曲の元のファイル(mp3 か wav・加工しない)を、リポジトリの `tools/art-sources/song-audio/bq_umi_no_senritsu/` に置いてコミットする(audio/CLAUDE.md「受け取った元の音源は加工せずに残す」)。置けないときは、ファイルをクロードの会話に渡す。
そのあと、下の引き継ぎ文をクロードへ貼る。

```
---
クロードへ。ビートクエスト第2章の曲「海の旋律」(Suno で作成)を置きました。
置き場所: tools/art-sources/song-audio/bq_umi_no_senritsu/(元のファイル・加工なし)
コミット: (コミットのリンク。会話に渡したときは「会話に添付」)
お願い: monster-hero/audio/CLAUDE.md の手順(44.1kHz / 128kbps・-14 LUFS / -1 dBTP・タグを落とす)で BGM として入れ、data/assistants.js の BEAT_QUEST_STORY_BGM_HOLD の '<海の旋律・仮>' をこの曲にしてください。台帳に1行足してください。
---
```
