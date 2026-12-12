# ビートクエスト 第1章の絵の頼み文(チャッピー用・2026-12-12 ビート部 物語担当)

社長の答え(r1212-002): タクトの絵はチャッピーに頼む。体験版の背景は新しく描く(今ある絵で代えない)。村長はモッチーの絵に名札(頼まない)。
**1枚ずつ別の会話で頼む。** 下の枠の中をそのままコピーしてチャッピーへ貼る。全部で15枚(タクト1・背景14)。

できた絵の置き場所: タクトは `tools/art-sources/beat-quest/received/guests/takt/`、背景は `tools/art-sources/beat-quest/received/backgrounds/`。
受け取ったら、そのまま入れず `monster-hero/images/CLAUDE.md` の手順で入れる(背景は今のお話の背景と同じ 1080×1080 の JPEG にそろえる・縮めるのは形をそろえる分だけ)。
台本との対応は [`../data-plan.md`](../data-plan.md) §4・[`../ch1-script.md`](../ch1-script.md)。

## 0. タクト(しゃべるタクトの光)

使う所: 劇中の話し手「タクト」の顔の枠(お話の台詞の箱の顔)。第1章の全話

```
スマホのカードバトルゲーム「モンスターヒーロー」の音ゲー×RPGのモード「ビートクエスト」に出る、しゃべる指揮棒(タクト)の精の絵を1枚作ってください。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- 顔の枠に入る絵の手本(このゲームのお話の話し手の顔の絵): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-guests/kuroba_face.png
- 劇中の仲間の顔の手本: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-guests/ichika-bq/face/ichika_normal.PNG
  この2枚と同じ塗り・同じ線のアニメ調。顔の枠(正方形)に入れて、ほかの話し手と並べても浮かないこと
- 開けなかったら、作り始めずにそう言う

■描くもの: タクト
- 古い木の指揮棒(タクト)の先に、やさしく光る小さな光の玉が宿っている。光の玉には、点の目が2つだけ(口は無し)。光は温かい金色、まわりに小さなきらめきと音符が2〜3個
- 指揮棒は斜めに1本。持ち手に古い金の飾り。長く使いこまれた感じ(大事に使われてきた古い物)
- 人の手や顔は描かない。タクトと光の玉だけ

■絵(名前 takt)
- 正方形(1024×1024 くらい)。光の玉が真ん中より少し上に来るように置き、まわりに少し余白
- 背景は透明(透過 PNG)。白や単色で塗らない。文字は入れない

■絶対に守ること(1つでも外れたら作り直す)
- 手本と同じ絵の雰囲気(塗り・線)。写真風・3D風にしない
- 文字・ロゴ・サインを入れない。背景は透明
- 見せる前に「手本と同じ雰囲気か」「背景が透明か」「光の玉に目が2つあるか」を自分で確かめて一言そえる

■GitHubへ置く
描き直さず・縮めず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/beat-quest/received/guests/takt/
ファイル名: takt.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: ビートクエストの劇中の話し手 タクト(チャッピーで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、PNG をそのまま渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。ビートクエストの劇中の話し手「タクト」の絵を置きました。
置き場所: tools/art-sources/beat-quest/received/guests/takt/takt.png
コミット: (コミットのリンク)
お願い: 劇中の話し手 takt の顔の絵として入れてください。そのまま入れず monster-hero/images/CLAUDE.md の手順で、ほかの話し手の顔の絵と形・余白・透過をそろえてください。段取りは docs/progress/beat-quest-story-2026-12-11/data-plan.md §3。台帳に1行足してください。
---
```

## 1. 背景: {name}の部屋(朝)

使う所: 第1話の始まり

```
スマホのカードバトルゲーム「モンスターヒーロー」の音ゲー×RPGのモード「ビートクエスト」の、お話の場面の背景のイラストを1枚作ってください。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- 背景の雰囲気の手本(このゲームのお話の背景): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/monhero_plaza.jpg
- もう1枚の手本: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/desert_hall.jpg
  この2枚と同じ塗り・同じ明るさの、やわらかいアニメ調の背景画にする。並べても同じゲームの背景に見えること
- 開けなかったら、作り始めずにそう言う

■描く場面: {name}の部屋(朝)
- 城下町の小さな家の2階の部屋。朝の光。窓の外に城の鐘楼が見える。ベッドと机。歌が消えた世界なので、鐘は鳴っていない静かな朝
- 人物・モンスター・文字は描かない(背景だけ。あとで人物の絵を手前に重ねる)
- 大事な物は真ん中の縦長の範囲に寄せる(縦長のスマホの画面で左右が切れても分かるように)

■絵(名前 bq_bg_room)
- 正方形(1080×1080 くらい)。画面いっぱいの背景画
- PNG。文字・枠・ロゴは入れない

■絶対に守ること(1つでも外れたら作り直す)
- 手本と同じ絵の雰囲気(塗り・明るさ)。写真風・3D風にしない
- 人物・モンスター・文字を入れない
- 見せる前に「手本と同じ雰囲気か」「人物や文字が入っていないか」「大事な物が真ん中に寄っているか」を自分で確かめて一言そえる

■GitHubへ置く
描き直さず・縮めず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/beat-quest/received/backgrounds/
ファイル名: bq_bg_room.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: ビートクエストの背景 {name}の部屋(朝)(チャッピーで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、PNG をそのまま渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。ビートクエストの背景「{name}の部屋(朝)」を置きました。
置き場所: tools/art-sources/beat-quest/received/backgrounds/bq_bg_room.png
コミット: (コミットのリンク)
お願い: 第1章のお話の背景として入れてください(使う所: 第1話の始まり)。そのまま入れず monster-hero/images/CLAUDE.md の手順で、今のお話の背景(monster-hero/images/story-bg/)と同じ 1080×1080 の形にそろえてください。段取りは docs/progress/beat-quest-story-2026-12-11/data-plan.md §4。台帳に1行足してください。
---
```

## 2. 背景: ハーモニア城 王様の間

使う所: 第1話 王様の長話

```
スマホのカードバトルゲーム「モンスターヒーロー」の音ゲー×RPGのモード「ビートクエスト」の、お話の場面の背景のイラストを1枚作ってください。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- 背景の雰囲気の手本(このゲームのお話の背景): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/monhero_plaza.jpg
- もう1枚の手本: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/desert_hall.jpg
  この2枚と同じ塗り・同じ明るさの、やわらかいアニメ調の背景画にする。並べても同じゲームの背景に見えること
- 開けなかったら、作り始めずにそう言う

■描く場面: ハーモニア城 王様の間
- 玉座のある広間。赤い絨毯がまっすぐ玉座へ続く。柱、旗、ステンドグラスの窓。おとぎ話の王様の城のような、あたたかい色の石造り
- 人物・モンスター・文字は描かない(背景だけ。あとで人物の絵を手前に重ねる)
- 大事な物は真ん中の縦長の範囲に寄せる(縦長のスマホの画面で左右が切れても分かるように)

■絵(名前 bq_bg_castle_hall)
- 正方形(1080×1080 くらい)。画面いっぱいの背景画
- PNG。文字・枠・ロゴは入れない

■絶対に守ること(1つでも外れたら作り直す)
- 手本と同じ絵の雰囲気(塗り・明るさ)。写真風・3D風にしない
- 人物・モンスター・文字を入れない
- 見せる前に「手本と同じ雰囲気か」「人物や文字が入っていないか」「大事な物が真ん中に寄っているか」を自分で確かめて一言そえる

■GitHubへ置く
描き直さず・縮めず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/beat-quest/received/backgrounds/
ファイル名: bq_bg_castle_hall.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: ビートクエストの背景 ハーモニア城 王様の間(チャッピーで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、PNG をそのまま渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。ビートクエストの背景「ハーモニア城 王様の間」を置きました。
置き場所: tools/art-sources/beat-quest/received/backgrounds/bq_bg_castle_hall.png
コミット: (コミットのリンク)
お願い: 第1章のお話の背景として入れてください(使う所: 第1話 王様の長話)。そのまま入れず monster-hero/images/CLAUDE.md の手順で、今のお話の背景(monster-hero/images/story-bg/)と同じ 1080×1080 の形にそろえてください。段取りは docs/progress/beat-quest-story-2026-12-11/data-plan.md §4。台帳に1行足してください。
---
```

## 3. 背景: 城下町の道具屋

使う所: 第1話の寄り道

```
スマホのカードバトルゲーム「モンスターヒーロー」の音ゲー×RPGのモード「ビートクエスト」の、お話の場面の背景のイラストを1枚作ってください。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- 背景の雰囲気の手本(このゲームのお話の背景): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/monhero_plaza.jpg
- もう1枚の手本: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/desert_hall.jpg
  この2枚と同じ塗り・同じ明るさの、やわらかいアニメ調の背景画にする。並べても同じゲームの背景に見えること
- 開けなかったら、作り始めずにそう言う

■描く場面: 城下町の道具屋
- 小さな道具屋の中。木のカウンター、棚にはほとんど品物が無い(がらんとしている)。カウンターの上に木のタクトが1本だけ置いてある
- 人物・モンスター・文字は描かない(背景だけ。あとで人物の絵を手前に重ねる)
- 大事な物は真ん中の縦長の範囲に寄せる(縦長のスマホの画面で左右が切れても分かるように)

■絵(名前 bq_bg_town_shop)
- 正方形(1080×1080 くらい)。画面いっぱいの背景画
- PNG。文字・枠・ロゴは入れない

■絶対に守ること(1つでも外れたら作り直す)
- 手本と同じ絵の雰囲気(塗り・明るさ)。写真風・3D風にしない
- 人物・モンスター・文字を入れない
- 見せる前に「手本と同じ雰囲気か」「人物や文字が入っていないか」「大事な物が真ん中に寄っているか」を自分で確かめて一言そえる

■GitHubへ置く
描き直さず・縮めず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/beat-quest/received/backgrounds/
ファイル名: bq_bg_town_shop.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: ビートクエストの背景 城下町の道具屋(チャッピーで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、PNG をそのまま渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。ビートクエストの背景「城下町の道具屋」を置きました。
置き場所: tools/art-sources/beat-quest/received/backgrounds/bq_bg_town_shop.png
コミット: (コミットのリンク)
お願い: 第1章のお話の背景として入れてください(使う所: 第1話の寄り道)。そのまま入れず monster-hero/images/CLAUDE.md の手順で、今のお話の背景(monster-hero/images/story-bg/)と同じ 1080×1080 の形にそろえてください。段取りは docs/progress/beat-quest-story-2026-12-11/data-plan.md §4。台帳に1行足してください。
---
```

## 4. 背景: 城の地下

使う所: 第1話の山場(ねずみ退治)

```
スマホのカードバトルゲーム「モンスターヒーロー」の音ゲー×RPGのモード「ビートクエスト」の、お話の場面の背景のイラストを1枚作ってください。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- 背景の雰囲気の手本(このゲームのお話の背景): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/monhero_plaza.jpg
- もう1枚の手本: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/desert_hall.jpg
  この2枚と同じ塗り・同じ明るさの、やわらかいアニメ調の背景画にする。並べても同じゲームの背景に見えること
- 開けなかったら、作り始めずにそう言う

■描く場面: 城の地下
- 城の地下の倉庫。石の床、樽と木箱、ランプの明かり。床に、こぼれた音符(光る小さな音符の形)が少し散らばっている
- 人物・モンスター・文字は描かない(背景だけ。あとで人物の絵を手前に重ねる)
- 大事な物は真ん中の縦長の範囲に寄せる(縦長のスマホの画面で左右が切れても分かるように)

■絵(名前 bq_bg_castle_cellar)
- 正方形(1080×1080 くらい)。画面いっぱいの背景画
- PNG。文字・枠・ロゴは入れない

■絶対に守ること(1つでも外れたら作り直す)
- 手本と同じ絵の雰囲気(塗り・明るさ)。写真風・3D風にしない
- 人物・モンスター・文字を入れない
- 見せる前に「手本と同じ雰囲気か」「人物や文字が入っていないか」「大事な物が真ん中に寄っているか」を自分で確かめて一言そえる

■GitHubへ置く
描き直さず・縮めず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/beat-quest/received/backgrounds/
ファイル名: bq_bg_castle_cellar.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: ビートクエストの背景 城の地下(チャッピーで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、PNG をそのまま渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。ビートクエストの背景「城の地下」を置きました。
置き場所: tools/art-sources/beat-quest/received/backgrounds/bq_bg_castle_cellar.png
コミット: (コミットのリンク)
お願い: 第1章のお話の背景として入れてください(使う所: 第1話の山場(ねずみ退治))。そのまま入れず monster-hero/images/CLAUDE.md の手順で、今のお話の背景(monster-hero/images/story-bg/)と同じ 1080×1080 の形にそろえてください。段取りは docs/progress/beat-quest-story-2026-12-11/data-plan.md §4。台帳に1行足してください。
---
```

## 5. 背景: 城の門と色の抜けた草原

使う所: 第1話の終わり〜第2話

```
スマホのカードバトルゲーム「モンスターヒーロー」の音ゲー×RPGのモード「ビートクエスト」の、お話の場面の背景のイラストを1枚作ってください。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- 背景の雰囲気の手本(このゲームのお話の背景): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/monhero_plaza.jpg
- もう1枚の手本: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/desert_hall.jpg
  この2枚と同じ塗り・同じ明るさの、やわらかいアニメ調の背景画にする。並べても同じゲームの背景に見えること
- 開けなかったら、作り始めずにそう言う

■描く場面: 城の門と色の抜けた草原
- 城の門を出たところから見た、どこまでも続く草原と一本道。空と草の色が少し抜けて灰色がかっている(歌が消えた世界)
- 人物・モンスター・文字は描かない(背景だけ。あとで人物の絵を手前に重ねる)
- 大事な物は真ん中の縦長の範囲に寄せる(縦長のスマホの画面で左右が切れても分かるように)

■絵(名前 bq_bg_field_gate)
- 正方形(1080×1080 くらい)。画面いっぱいの背景画
- PNG。文字・枠・ロゴは入れない

■絶対に守ること(1つでも外れたら作り直す)
- 手本と同じ絵の雰囲気(塗り・明るさ)。写真風・3D風にしない
- 人物・モンスター・文字を入れない
- 見せる前に「手本と同じ雰囲気か」「人物や文字が入っていないか」「大事な物が真ん中に寄っているか」を自分で確かめて一言そえる

■GitHubへ置く
描き直さず・縮めず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/beat-quest/received/backgrounds/
ファイル名: bq_bg_field_gate.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: ビートクエストの背景 城の門と色の抜けた草原(チャッピーで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、PNG をそのまま渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。ビートクエストの背景「城の門と色の抜けた草原」を置きました。
置き場所: tools/art-sources/beat-quest/received/backgrounds/bq_bg_field_gate.png
コミット: (コミットのリンク)
お願い: 第1章のお話の背景として入れてください(使う所: 第1話の終わり〜第2話)。そのまま入れず monster-hero/images/CLAUDE.md の手順で、今のお話の背景(monster-hero/images/story-bg/)と同じ 1080×1080 の形にそろえてください。段取りは docs/progress/beat-quest-story-2026-12-11/data-plan.md §4。台帳に1行足してください。
---
```

## 6. 背景: タンバリン村(昼)

使う所: 第3話・第6話

```
スマホのカードバトルゲーム「モンスターヒーロー」の音ゲー×RPGのモード「ビートクエスト」の、お話の場面の背景のイラストを1枚作ってください。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- 背景の雰囲気の手本(このゲームのお話の背景): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/monhero_plaza.jpg
- もう1枚の手本: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/desert_hall.jpg
  この2枚と同じ塗り・同じ明るさの、やわらかいアニメ調の背景画にする。並べても同じゲームの背景に見えること
- 開けなかったら、作り始めずにそう言う

■描く場面: タンバリン村(昼)
- 草原の中の小さな村。赤い屋根の家、風車が遠くに見える。広場の真ん中に大きな太鼓(大太鼓)と、収穫祭の飾りの旗。人の姿は入れない
- 人物・モンスター・文字は描かない(背景だけ。あとで人物の絵を手前に重ねる)
- 大事な物は真ん中の縦長の範囲に寄せる(縦長のスマホの画面で左右が切れても分かるように)

■絵(名前 bq_bg_village_day)
- 正方形(1080×1080 くらい)。画面いっぱいの背景画
- PNG。文字・枠・ロゴは入れない

■絶対に守ること(1つでも外れたら作り直す)
- 手本と同じ絵の雰囲気(塗り・明るさ)。写真風・3D風にしない
- 人物・モンスター・文字を入れない
- 見せる前に「手本と同じ雰囲気か」「人物や文字が入っていないか」「大事な物が真ん中に寄っているか」を自分で確かめて一言そえる

■GitHubへ置く
描き直さず・縮めず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/beat-quest/received/backgrounds/
ファイル名: bq_bg_village_day.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: ビートクエストの背景 タンバリン村(昼)(チャッピーで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、PNG をそのまま渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。ビートクエストの背景「タンバリン村(昼)」を置きました。
置き場所: tools/art-sources/beat-quest/received/backgrounds/bq_bg_village_day.png
コミット: (コミットのリンク)
お願い: 第1章のお話の背景として入れてください(使う所: 第3話・第6話)。そのまま入れず monster-hero/images/CLAUDE.md の手順で、今のお話の背景(monster-hero/images/story-bg/)と同じ 1080×1080 の形にそろえてください。段取りは docs/progress/beat-quest-story-2026-12-11/data-plan.md §4。台帳に1行足してください。
---
```

## 7. 背景: タンバリン村(夜・前夜祭)

使う所: 第9話

```
スマホのカードバトルゲーム「モンスターヒーロー」の音ゲー×RPGのモード「ビートクエスト」の、お話の場面の背景のイラストを1枚作ってください。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- 背景の雰囲気の手本(このゲームのお話の背景): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/monhero_plaza.jpg
- もう1枚の手本: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/desert_hall.jpg
  この2枚と同じ塗り・同じ明るさの、やわらかいアニメ調の背景画にする。並べても同じゲームの背景に見えること
- 開けなかったら、作り始めずにそう言う

■描く場面: タンバリン村(夜・前夜祭)
- 同じ村の夜。広場に前夜祭の小さな灯りがたくさん。真ん中に大太鼓。木で組んだ力自慢大会の舞台。人の姿は入れない
- 人物・モンスター・文字は描かない(背景だけ。あとで人物の絵を手前に重ねる)
- 大事な物は真ん中の縦長の範囲に寄せる(縦長のスマホの画面で左右が切れても分かるように)

■絵(名前 bq_bg_village_night)
- 正方形(1080×1080 くらい)。画面いっぱいの背景画
- PNG。文字・枠・ロゴは入れない

■絶対に守ること(1つでも外れたら作り直す)
- 手本と同じ絵の雰囲気(塗り・明るさ)。写真風・3D風にしない
- 人物・モンスター・文字を入れない
- 見せる前に「手本と同じ雰囲気か」「人物や文字が入っていないか」「大事な物が真ん中に寄っているか」を自分で確かめて一言そえる

■GitHubへ置く
描き直さず・縮めず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/beat-quest/received/backgrounds/
ファイル名: bq_bg_village_night.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: ビートクエストの背景 タンバリン村(夜・前夜祭)(チャッピーで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、PNG をそのまま渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。ビートクエストの背景「タンバリン村(夜・前夜祭)」を置きました。
置き場所: tools/art-sources/beat-quest/received/backgrounds/bq_bg_village_night.png
コミット: (コミットのリンク)
お願い: 第1章のお話の背景として入れてください(使う所: 第9話)。そのまま入れず monster-hero/images/CLAUDE.md の手順で、今のお話の背景(monster-hero/images/story-bg/)と同じ 1080×1080 の形にそろえてください。段取りは docs/progress/beat-quest-story-2026-12-11/data-plan.md §4。台帳に1行足してください。
---
```

## 8. 背景: タンバリン村(収穫祭)

使う所: 第10話の終わり

```
スマホのカードバトルゲーム「モンスターヒーロー」の音ゲー×RPGのモード「ビートクエスト」の、お話の場面の背景のイラストを1枚作ってください。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- 背景の雰囲気の手本(このゲームのお話の背景): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/monhero_plaza.jpg
- もう1枚の手本: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/desert_hall.jpg
  この2枚と同じ塗り・同じ明るさの、やわらかいアニメ調の背景画にする。並べても同じゲームの背景に見えること
- 開けなかったら、作り始めずにそう言う

■描く場面: タンバリン村(収穫祭)
- 同じ村の昼の収穫祭。色鮮やか。旗と花、空にはためく飾り、真ん中の大太鼓。色が戻ったよろこびが伝わる明るさ。人の姿は入れない
- 人物・モンスター・文字は描かない(背景だけ。あとで人物の絵を手前に重ねる)
- 大事な物は真ん中の縦長の範囲に寄せる(縦長のスマホの画面で左右が切れても分かるように)

■絵(名前 bq_bg_village_festival)
- 正方形(1080×1080 くらい)。画面いっぱいの背景画
- PNG。文字・枠・ロゴは入れない

■絶対に守ること(1つでも外れたら作り直す)
- 手本と同じ絵の雰囲気(塗り・明るさ)。写真風・3D風にしない
- 人物・モンスター・文字を入れない
- 見せる前に「手本と同じ雰囲気か」「人物や文字が入っていないか」「大事な物が真ん中に寄っているか」を自分で確かめて一言そえる

■GitHubへ置く
描き直さず・縮めず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/beat-quest/received/backgrounds/
ファイル名: bq_bg_village_festival.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: ビートクエストの背景 タンバリン村(収穫祭)(チャッピーで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、PNG をそのまま渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。ビートクエストの背景「タンバリン村(収穫祭)」を置きました。
置き場所: tools/art-sources/beat-quest/received/backgrounds/bq_bg_village_festival.png
コミット: (コミットのリンク)
お願い: 第1章のお話の背景として入れてください(使う所: 第10話の終わり)。そのまま入れず monster-hero/images/CLAUDE.md の手順で、今のお話の背景(monster-hero/images/story-bg/)と同じ 1080×1080 の形にそろえてください。段取りは docs/progress/beat-quest-story-2026-12-11/data-plan.md §4。台帳に1行足してください。
---
```

## 9. 背景: 村の宿屋

使う所: 第3話・第6話・第9話

```
スマホのカードバトルゲーム「モンスターヒーロー」の音ゲー×RPGのモード「ビートクエスト」の、お話の場面の背景のイラストを1枚作ってください。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- 背景の雰囲気の手本(このゲームのお話の背景): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/monhero_plaza.jpg
- もう1枚の手本: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/desert_hall.jpg
  この2枚と同じ塗り・同じ明るさの、やわらかいアニメ調の背景画にする。並べても同じゲームの背景に見えること
- 開けなかったら、作り始めずにそう言う

■描く場面: 村の宿屋
- 村の宿屋の1階。暖炉、木のテーブル、受付のカウンター、2階への階段。夜のあたたかい明かり
- 人物・モンスター・文字は描かない(背景だけ。あとで人物の絵を手前に重ねる)
- 大事な物は真ん中の縦長の範囲に寄せる(縦長のスマホの画面で左右が切れても分かるように)

■絵(名前 bq_bg_inn_room)
- 正方形(1080×1080 くらい)。画面いっぱいの背景画
- PNG。文字・枠・ロゴは入れない

■絶対に守ること(1つでも外れたら作り直す)
- 手本と同じ絵の雰囲気(塗り・明るさ)。写真風・3D風にしない
- 人物・モンスター・文字を入れない
- 見せる前に「手本と同じ雰囲気か」「人物や文字が入っていないか」「大事な物が真ん中に寄っているか」を自分で確かめて一言そえる

■GitHubへ置く
描き直さず・縮めず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/beat-quest/received/backgrounds/
ファイル名: bq_bg_inn_room.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: ビートクエストの背景 村の宿屋(チャッピーで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、PNG をそのまま渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。ビートクエストの背景「村の宿屋」を置きました。
置き場所: tools/art-sources/beat-quest/received/backgrounds/bq_bg_inn_room.png
コミット: (コミットのリンク)
お願い: 第1章のお話の背景として入れてください(使う所: 第3話・第6話・第9話)。そのまま入れず monster-hero/images/CLAUDE.md の手順で、今のお話の背景(monster-hero/images/story-bg/)と同じ 1080×1080 の形にそろえてください。段取りは docs/progress/beat-quest-story-2026-12-11/data-plan.md §4。台帳に1行足してください。
---
```

## 10. 背景: 風車の丘

使う所: 第4話

```
スマホのカードバトルゲーム「モンスターヒーロー」の音ゲー×RPGのモード「ビートクエスト」の、お話の場面の背景のイラストを1枚作ってください。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- 背景の雰囲気の手本(このゲームのお話の背景): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/monhero_plaza.jpg
- もう1枚の手本: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/desert_hall.jpg
  この2枚と同じ塗り・同じ明るさの、やわらかいアニメ調の背景画にする。並べても同じゲームの背景に見えること
- 開けなかったら、作り始めずにそう言う

■描く場面: 風車の丘
- なだらかな丘の上に大きな木の風車が1つ。羽根は止まっている。まわりは麦畑と草原、青空
- 人物・モンスター・文字は描かない(背景だけ。あとで人物の絵を手前に重ねる)
- 大事な物は真ん中の縦長の範囲に寄せる(縦長のスマホの画面で左右が切れても分かるように)

■絵(名前 bq_bg_windmill_hill)
- 正方形(1080×1080 くらい)。画面いっぱいの背景画
- PNG。文字・枠・ロゴは入れない

■絶対に守ること(1つでも外れたら作り直す)
- 手本と同じ絵の雰囲気(塗り・明るさ)。写真風・3D風にしない
- 人物・モンスター・文字を入れない
- 見せる前に「手本と同じ雰囲気か」「人物や文字が入っていないか」「大事な物が真ん中に寄っているか」を自分で確かめて一言そえる

■GitHubへ置く
描き直さず・縮めず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/beat-quest/received/backgrounds/
ファイル名: bq_bg_windmill_hill.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: ビートクエストの背景 風車の丘(チャッピーで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、PNG をそのまま渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。ビートクエストの背景「風車の丘」を置きました。
置き場所: tools/art-sources/beat-quest/received/backgrounds/bq_bg_windmill_hill.png
コミット: (コミットのリンク)
お願い: 第1章のお話の背景として入れてください(使う所: 第4話)。そのまま入れず monster-hero/images/CLAUDE.md の手順で、今のお話の背景(monster-hero/images/story-bg/)と同じ 1080×1080 の形にそろえてください。段取りは docs/progress/beat-quest-story-2026-12-11/data-plan.md §4。台帳に1行足してください。
---
```

## 11. 背景: 麦畑の迷路

使う所: 第5話

```
スマホのカードバトルゲーム「モンスターヒーロー」の音ゲー×RPGのモード「ビートクエスト」の、お話の場面の背景のイラストを1枚作ってください。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- 背景の雰囲気の手本(このゲームのお話の背景): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/monhero_plaza.jpg
- もう1枚の手本: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/desert_hall.jpg
  この2枚と同じ塗り・同じ明るさの、やわらかいアニメ調の背景画にする。並べても同じゲームの背景に見えること
- 開けなかったら、作り始めずにそう言う

■描く場面: 麦畑の迷路
- 背の高い金色の麦が壁のように続く迷路。細い道が分かれている。道の角にかかしが1本立っている
- 人物・モンスター・文字は描かない(背景だけ。あとで人物の絵を手前に重ねる)
- 大事な物は真ん中の縦長の範囲に寄せる(縦長のスマホの画面で左右が切れても分かるように)

■絵(名前 bq_bg_wheat_maze)
- 正方形(1080×1080 くらい)。画面いっぱいの背景画
- PNG。文字・枠・ロゴは入れない

■絶対に守ること(1つでも外れたら作り直す)
- 手本と同じ絵の雰囲気(塗り・明るさ)。写真風・3D風にしない
- 人物・モンスター・文字を入れない
- 見せる前に「手本と同じ雰囲気か」「人物や文字が入っていないか」「大事な物が真ん中に寄っているか」を自分で確かめて一言そえる

■GitHubへ置く
描き直さず・縮めず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/beat-quest/received/backgrounds/
ファイル名: bq_bg_wheat_maze.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: ビートクエストの背景 麦畑の迷路(チャッピーで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、PNG をそのまま渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。ビートクエストの背景「麦畑の迷路」を置きました。
置き場所: tools/art-sources/beat-quest/received/backgrounds/bq_bg_wheat_maze.png
コミット: (コミットのリンク)
お願い: 第1章のお話の背景として入れてください(使う所: 第5話)。そのまま入れず monster-hero/images/CLAUDE.md の手順で、今のお話の背景(monster-hero/images/story-bg/)と同じ 1080×1080 の形にそろえてください。段取りは docs/progress/beat-quest-story-2026-12-11/data-plan.md §4。台帳に1行足してください。
---
```

## 12. 背景: ささやきの洞くつ

使う所: 第7話

```
スマホのカードバトルゲーム「モンスターヒーロー」の音ゲー×RPGのモード「ビートクエスト」の、お話の場面の背景のイラストを1枚作ってください。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- 背景の雰囲気の手本(このゲームのお話の背景): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/monhero_plaza.jpg
- もう1枚の手本: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/desert_hall.jpg
  この2枚と同じ塗り・同じ明るさの、やわらかいアニメ調の背景画にする。並べても同じゲームの背景に見えること
- 開けなかったら、作り始めずにそう言う

■描く場面: ささやきの洞くつ
- 岩の洞くつの中。奥へ続く暗い道。壁の岩に、太鼓のリズムのような細いひび割れが光って走っている。青っぽい暗さ
- 人物・モンスター・文字は描かない(背景だけ。あとで人物の絵を手前に重ねる)
- 大事な物は真ん中の縦長の範囲に寄せる(縦長のスマホの画面で左右が切れても分かるように)

■絵(名前 bq_bg_whisper_cave)
- 正方形(1080×1080 くらい)。画面いっぱいの背景画
- PNG。文字・枠・ロゴは入れない

■絶対に守ること(1つでも外れたら作り直す)
- 手本と同じ絵の雰囲気(塗り・明るさ)。写真風・3D風にしない
- 人物・モンスター・文字を入れない
- 見せる前に「手本と同じ雰囲気か」「人物や文字が入っていないか」「大事な物が真ん中に寄っているか」を自分で確かめて一言そえる

■GitHubへ置く
描き直さず・縮めず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/beat-quest/received/backgrounds/
ファイル名: bq_bg_whisper_cave.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: ビートクエストの背景 ささやきの洞くつ(チャッピーで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、PNG をそのまま渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。ビートクエストの背景「ささやきの洞くつ」を置きました。
置き場所: tools/art-sources/beat-quest/received/backgrounds/bq_bg_whisper_cave.png
コミット: (コミットのリンク)
お願い: 第1章のお話の背景として入れてください(使う所: 第7話)。そのまま入れず monster-hero/images/CLAUDE.md の手順で、今のお話の背景(monster-hero/images/story-bg/)と同じ 1080×1080 の形にそろえてください。段取りは docs/progress/beat-quest-story-2026-12-11/data-plan.md §4。台帳に1行足してください。
---
```

## 13. 背景: 岩の原と見張り塔

使う所: 第8話

```
スマホのカードバトルゲーム「モンスターヒーロー」の音ゲー×RPGのモード「ビートクエスト」の、お話の場面の背景のイラストを1枚作ってください。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- 背景の雰囲気の手本(このゲームのお話の背景): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/monhero_plaza.jpg
- もう1枚の手本: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/desert_hall.jpg
  この2枚と同じ塗り・同じ明るさの、やわらかいアニメ調の背景画にする。並べても同じゲームの背景に見えること
- 開けなかったら、作り始めずにそう言う

■描く場面: 岩の原と見張り塔
- 岩がごろごろした荒れた原っぱに、古い石の見張り塔が1本。塔のてっぺんから黒い五線譜のような煙が空へ伸びている
- 人物・モンスター・文字は描かない(背景だけ。あとで人物の絵を手前に重ねる)
- 大事な物は真ん中の縦長の範囲に寄せる(縦長のスマホの画面で左右が切れても分かるように)

■絵(名前 bq_bg_watchtower)
- 正方形(1080×1080 くらい)。画面いっぱいの背景画
- PNG。文字・枠・ロゴは入れない

■絶対に守ること(1つでも外れたら作り直す)
- 手本と同じ絵の雰囲気(塗り・明るさ)。写真風・3D風にしない
- 人物・モンスター・文字を入れない
- 見せる前に「手本と同じ雰囲気か」「人物や文字が入っていないか」「大事な物が真ん中に寄っているか」を自分で確かめて一言そえる

■GitHubへ置く
描き直さず・縮めず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/beat-quest/received/backgrounds/
ファイル名: bq_bg_watchtower.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: ビートクエストの背景 岩の原と見張り塔(チャッピーで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、PNG をそのまま渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。ビートクエストの背景「岩の原と見張り塔」を置きました。
置き場所: tools/art-sources/beat-quest/received/backgrounds/bq_bg_watchtower.png
コミット: (コミットのリンク)
お願い: 第1章のお話の背景として入れてください(使う所: 第8話)。そのまま入れず monster-hero/images/CLAUDE.md の手順で、今のお話の背景(monster-hero/images/story-bg/)と同じ 1080×1080 の形にそろえてください。段取りは docs/progress/beat-quest-story-2026-12-11/data-plan.md §4。台帳に1行足してください。
---
```

## 14. 背景: 草原の大岩

使う所: 第10話

```
スマホのカードバトルゲーム「モンスターヒーロー」の音ゲー×RPGのモード「ビートクエスト」の、お話の場面の背景のイラストを1枚作ってください。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- 背景の雰囲気の手本(このゲームのお話の背景): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/monhero_plaza.jpg
- もう1枚の手本: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/desert_hall.jpg
  この2枚と同じ塗り・同じ明るさの、やわらかいアニメ調の背景画にする。並べても同じゲームの背景に見えること
- 開けなかったら、作り始めずにそう言う

■描く場面: 草原の大岩
- 草原の真ん中に、苔むした大きな丸い岩(眠っている巨大なゴーレムにも見える)。まわりは広い草原と空
- 人物・モンスター・文字は描かない(背景だけ。あとで人物の絵を手前に重ねる)
- 大事な物は真ん中の縦長の範囲に寄せる(縦長のスマホの画面で左右が切れても分かるように)

■絵(名前 bq_bg_great_rock)
- 正方形(1080×1080 くらい)。画面いっぱいの背景画
- PNG。文字・枠・ロゴは入れない

■絶対に守ること(1つでも外れたら作り直す)
- 手本と同じ絵の雰囲気(塗り・明るさ)。写真風・3D風にしない
- 人物・モンスター・文字を入れない
- 見せる前に「手本と同じ雰囲気か」「人物や文字が入っていないか」「大事な物が真ん中に寄っているか」を自分で確かめて一言そえる

■GitHubへ置く
描き直さず・縮めず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/beat-quest/received/backgrounds/
ファイル名: bq_bg_great_rock.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: ビートクエストの背景 草原の大岩(チャッピーで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、PNG をそのまま渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。ビートクエストの背景「草原の大岩」を置きました。
置き場所: tools/art-sources/beat-quest/received/backgrounds/bq_bg_great_rock.png
コミット: (コミットのリンク)
お願い: 第1章のお話の背景として入れてください(使う所: 第10話)。そのまま入れず monster-hero/images/CLAUDE.md の手順で、今のお話の背景(monster-hero/images/story-bg/)と同じ 1080×1080 の形にそろえてください。段取りは docs/progress/beat-quest-story-2026-12-11/data-plan.md §4。台帳に1行足してください。
---
```

