# 光の輪に花が咲くまで

クリスマス特別編の告知用素材。確認用で、ゲームには表示していない。公開日や期間、特典、物語の結末は載せていない。

[音楽付きの紹介動画](xmas-special-30s.mp4)　／　[無音の紹介動画](xmas-special-30s-silent.mp4)　／　[8場面の見本](scenes.jpg)

[横長の告知絵](notice-wide.jpg)は本編の [横長の絵](https://github.com/aknkakykhk-maker/monhero/blob/355fa67b249f6b604bc9a70b95080e558d01a7d1/monster-hero/images/events/xmas-2026-open-wide.jpg)と同じ1000×500。[正方形の告知絵](notice-square.jpg)は本編の [お知らせの絵](https://github.com/aknkakykhk-maker/monhero/blob/355fa67b249f6b604bc9a70b95080e558d01a7d1/monster-hero/images/events/xmas-2026-notice.jpg)と同じ880×880。

![横長の告知絵。雪玉を囲むみゅあと白いうさぎ](notice-wide.jpg)

## 紹介動画の記録

| 弾 | 名前 | 長さ・形 | 置き場所 | 中身 |
| --- | --- | --- | --- | --- |
| 特別編紹介 | クリスマス特別編「光の輪に花が咲くまで」 | 30秒・縦1080×1920・30fps・H.264・AACステレオ版と無音版 | docs/promo/xmas-special-2026/ | 雪道の足跡から、みゅあと白いうさぎがお揃いの花の輪を着けるまで。「Dear Santa」の終盤に合わせた8場面。 |

[特別編の挿絵と立ち絵](https://github.com/aknkakykhk-maker/monhero/tree/78287ba3369ddb71777483f8c3546c64dc9bdd37/monster-hero/images/xmas-special-2026)と本編の雪道、雪原、ホールを使用。字幕は[台本](https://github.com/aknkakykhk-maker/monhero/blob/78287ba3369ddb71777483f8c3546c64dc9bdd37/monster-hero/data/xmas-special-2026.json)の文をつないだ。下記の段落は台本の各編の先頭を0と数えた番号。

|秒|場面|字幕の出所|
|---:|---|---|
|0.0|雪の上にうさぎの足跡が増えていく|第1話 1|
|4.8|白いうさぎが雪の中から姿を見せる|第2話 90、92|
|8.4|雪玉が転がる。第2話の挿絵|第2話 95|
|10.8|ゴーレムの手に小さな花。第4話の挿絵に、みゅあが花に気づく台詞を重ねる|第2話 305|
|14.4|光の輪に花を編みこむ|第5話 252|
|16.8|うさぎの頭にも花の輪|第5話 356|
|19.2|クリスマスツリーのそばでみゅあがうさぎを抱きしめる|第5話 366|
|24.0|告知絵と題字|作品名と紹介文|

[ゲームの曲の使用についての決め](https://github.com/aknkakykhk-maker/monhero/blob/666cafb8f7e6411d563736c6d9c89aea933ccd24/docs/progress/beat-quest-handoff/president/20261218-2109-claude.md)に沿って、特別編の表紙でも流れる「Dear Santa」を使った。元音源は `monster-hero/audio/bgm-dear-santa.mp3`。187.590秒から30秒間を使い、音量を1.3dB下げて頭と末尾を短くフェードした。小節の基準は `tools/mode/authoring/dear-santa-v3-audio.json` の200.01 BPM、拍の起点2.799秒、4拍子。25小節を30秒に収め、最後の5小節は作品名を見せる。映像のみの版に音を足しており、映像は同一。

## 元の絵と作り方

[横長の原画](source/notice-wide.png)と[正方形の原画](source/notice-square.png)は、第2話の挿絵 g01、表紙 t01、本編の告知絵を手本に画像生成でそれぞれ描いた。告知用の JPEG は原画を切らずに、ImageMagick の Lanczos、画質92、4:2:0 で書き出した。

動画を作り直すには、特別編の絵と台本があるチェックアウトで `tools` の通常の依存を入れ、Noto Serif CJK JP、FFmpeg、ffprobe を用意する。リポジトリのルートで次を実行する。書き出し先は空のフォルダを指定する。

```sh
p=docs/promo/xmas-special-2026
bash "$p/make/encode.sh" "$(mktemp -d)"
node "$p/make/check.cjs"
```

ゲームとは別に絵と台本を用意した場合は `XMAS_ART` を挿絵のあるフォルダ、`XMAS_SCRIPT` を台本ファイルの絶対パスにする。`make/render.cjs` が雪、足跡、雪玉、花の輪を1コマずつ描く。`make/check.cjs` はこのフォルダに置いた2本の動画、字幕と台本、告知用の絵と原画を検査する。[検査結果](check.json)に各ファイルの照合用の値を残した。
