# 曲のファイルを1つ足す

ゲーム用の曲情報と全難易度の譜面は `monster-hero/rhythm-charts/<曲ID>.js` が正本です。
同じ曲の難易度は同じファイルに置きます。配信中の曲のIDと譜面を変えないでください。

## 新曲

ジャケットの縮小版は `node tools/build.js` が作ります。初回と元画像の更新時は手元に `sharp` が必要です。
新曲専用の画像では `thumbHash` が曲ファイルに自動で入ります。短辺288未満のため縮小しないときは先頭に `-` が付きます。
旧曲の一覧と共通の指紋ファイルは変わりません。曲のファイルと画像・音源を一緒に提出してください。

音源・ジャケット・解析・譜面の仕上げ・公開の確認は [新曲の手順](../../../.claude/skills/rhythm-song-add/SKILL.md) を使います。
曲のファイルを作るときだけ、次のような曲情報を手元の一時ファイルに用意します。数字は説明用です。
実際には解析結果と、依頼で決めた難易度を使います。

```json
{
  "order": 20261220181500,
  "displayName": "曲名",
  "bgmTrackId": "melo_example",
  "audio": {"src":"audio/bgm-example.mp3", "creator":"作者名", "gain":1},
  "artwork": "images/song-art/example.jpg",
  "durationMs": 105000,
  "beats": [500, 125, 4],
  "levels": {"EASY":1, "NORMAL":1, "HARD":1, "EXPERT":1, "MASTER":1, "HELL":1},
  "climax": [],
  "hell": {"variant":0}
}
```

- `order` は追加順を決める整数です。日本時間の年月日時分秒など、すでに使われた値と重ならないものにします。
- `beats` の順は1拍の長さ、拍の頭、1小節の拍数です。時間はすべてミリ秒です。
- `trackId` は解析に使うIDが曲IDと違うときに書きます。`bgmTrackId` はゲーム側の音源IDです。登録済みの音源を使うときは `audio` を省きます。
- 歌詞カードは `"lyricCards":["images/song-lyrics/example-1.jpg"]`、副題は `"subtitle":"short ver."`、別の版のまとめ先は `"version":{"original":"元の曲ID","label":"short ver."}` です。画像の版はビルドで付きます。
- `judgeLevels`(判定用の Lv.)は `collect` がいまの Lv. から書く。公開後は変えない(点が変わる)。公開前に Lv. が変わったら消して `collect` し直す。公開する PR で `node tools/mode/rhythm-judge-level-lock-check.js --update`。
- ボス曲の印は `"genreTags":["boss"]`。HELL の開発用の説明は `"debugDescription":"説明文"` です。
- `levels` に HELL があれば、その入れ物と確認用の枠も作ります。HELL 固有の配置の設定は `hell` にまとめます。

```sh
node tools/mode/song-files/author.js new example /tmp/example.json
node tools/mode/rhythm-chart-v3-pipeline.js --track example --release
node tools/mode/rhythm-song-climax.js --write
node tools/mode/rhythm-chart-level.js --write
node tools/mode/rhythm-hell-mix.js --song example --write
node tools/mode/song-files/author.js collect example
node tools/build.js
node tools/build.js --check
node tools/mode/rhythm-song-files-check.js
node tools/mode/rhythm-song-addition-check.js
node tools/run-checks.js --changed
```

`new` は正本を新規作成し、譜面を入れる空の枠を全曲版にも作ります。既存のファイルには上書きできません。
`--write` や `--release` の結果は、いつもどおり全曲版に入ります。**ビルドの前に `collect` を実行**して対象曲に戻します。
別の曲や共通処理にも変更があると、全曲版を再現できないため書き出しを止めます。差分を調べてからやり直してください。
HELL がない曲は HELL の生成だけ不要です。調整で再度書き出した場合も同様に対象曲に戻します。

## 変更を確認する場所

| 場所 | 用途 |
| --- | --- |
| `monster-hero/rhythm-charts/` | 1曲につき1ファイル。既存曲は元の関数名、新曲は難易度名が鍵 |
| `tools/mode/song-files/common.txt` | 既存の曲順・共通処理。譜面の位置に `mhSongPart` がある |
| `monster-hero/data/rhythm-list.js` | 起動用の一覧と共通処理。ビルドで生成 |
| `monster-hero/data/rhythm-mode.js` | 検査と従来の譜面作成ツール用の全曲版。ゲームの起動時には読み込まない |
| `monster-hero/asset-manifest.json` | 「ビート」「全部」のダウンロードで取得する曲別ファイルの大きさと版 |

作業者が新たに書く曲データは最初の1ファイルです。音源・絵・解析の素材や、依頼に応じたお知らせと公開手続きは従来どおりです。
一覧・全曲版・配信用の生成物は提出不要です。新曲の音源一覧と音源の版は連結時だけ加えます。共通の部品に追記せず、曲ファイルを直して作り直します。
配信中の曲は元の関数の文字列をそのまま戻して照合できます。全曲版を直接編集した古い枝を取り込むときは、
全曲版と一覧の指紋が一致しないかぎり自動では解決しません。両方の譜面を残したうえで、公開済みの曲の検査を通します。
