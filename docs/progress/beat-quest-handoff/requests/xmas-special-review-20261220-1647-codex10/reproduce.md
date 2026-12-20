# 『光の輪に花が咲くまで』再現方法

ゲームのルートで、`D` はこの資料のディレクトリの絶対パス、`OUT` は手元の空の出力先。Playwrightを読み込めるNode.js環境で `python3 tools/serve.py 8911` を別の端末で起動する。テストは毎回新しいブラウザーの保存領域を使う。外部の対戦、ランキング、アカウントの通信は行わない。対象は main 1c19dae82e80c3a80ae77e88ed75e8c5654bdd25、Chrome系は `CHROME` にChromiumの実行ファイルを渡す。通常のPlaywrightのWebKitは `WK=1`、実行ファイルを指定するときは `WK_BIN` も渡す。

```sh
node tools/xmas-special-check.js
export TONE_JS="$PWD/tools/node_modules/tone/build/Tone.js"
for w in 320 390 844
do
  W=$w MODE=probe OUT="$OUT/probe" node "$D/reader.cjs"
  W=$w MODE=edges OUT="$OUT/edges" node "$D/reader.cjs"
  W=$w MODE=whole CHECK_SCORE=1 OUT="$OUT/whole" node "$D/reader.cjs"
done
node "$D/summarize.cjs" "$OUT/whole" "$OUT/whole"
```

- `probe` はHOME案内→物語→目次→第1話→進む→前へ→絵を見る→イベント→タイトルから再開。案内は再表示せず同じしおりに戻る。
- `edges` は保存時の容量不足、復帰、中央タップでの絵の開閉、しおり位置から心の声の設定を切り替えたときの前後移動、台本取得が一度だけ503になってからの再開を確認。最後に端末内でのみ、予備枠へ既存の絵を一時的に返して表示と後片付けを確認する。実際の配信には含まれない。
- `whole` は初回の入口と各話の開始・終了、読了後の目次、前後移動、絵の切替に端末のタップを使う。連続する本文は同じ「次へ」ボタンをJavaScriptで押し、段落ごとにDOM確定を待って、台本と本文・話者・描画領域・操作面・画像を比較する。画面の真ん中と本文の真ん中から進めるか、上の操作に本文が重ならないかも点検。幅390はエピローグとエピソードゼロの両方、ほかの2サイズはエピソードゼロの後でイベントへ戻り、同じしおりで再開。
- `CHECK_SCORE=1` ではぽっけの選曲表と、各切替後のゲームの音楽キー・環境音の種類・音声機能の稼働状態を比較する。表紙15回を別に数える。ゲームと同じ Tone.js 14.8.49 を使い、ファイルの検証値をゲーム内の指定と照合する。ゲームの外から音楽を流す処理はない。表紙の曲と画面の切替を確認できても、実機での音量・聴き心地までは判定できない。
- `review.json` は幅別に集計した結果。音の `transition` は順に、話・0始まりの段落・選曲表の曲・同じく環境音・ゲームの曲・同じく環境音・音声有効・全体のピーク・環境音のメーター・観測時間（ミリ秒）。曲なしは null。数値は切替直後の短い時間だけの参考値。読み込みやフェード中に0でも、曲の最初から最後まで無音とは限らない。音の判定にピークの大小は使わない。
- このテストで本体のデータを修正する処理はない。更新前の `probe` と `edges` は外部のライブラリを遮断した状態でも進めるかを確認した。もう一度その条件にするときは `TONE_JS` と `CHECK_SCORE` を指定しない。

## 「NEW」だけの比較

同じ版から別の作業場を用意し、そこにだけ `git apply --check "$D/new-entry.patch"`、`git apply "$D/new-entry.patch"`、`node tools/build.js`、`node tools/build.js --check`、`git diff --check`、`node tools/xmas-special-check.js` を順に実行する。試作を `python3 tools/serve.py 8912` で配信し、元の作業場で `OUT="$OUT/trials" bash "$D/new-check.sh"`。本体と試作の両方で同じしおりを使い、手順以外の差をなくす。

1. エピローグの最後から表紙に戻ったら、エピソードゼロを開かずイベントへ戻る。
2. 同じところからエピソードゼロの先頭だけ開いてすぐに戻る。
3. 同じところからエピソードゼロ232段落を最後まで進めて戻り、さらに表紙を開いて閉じる。

`current` は現在の挙動を再現できたか、`proposal` は開かなかった場合だけNEWが残るかを検査する。一般の保存データには触れず、隔離したテストページで初回だけエピローグの最終行をしおりに入れる。リロードした過去の読了を推測する仕組みは加えない。

## 追試

```sh
W=390 MODE=whole CHECK_SCORE=1 MEASURE_OUTPUT=1 FAST=1 OUT="$OUT/output" node "$D/reader.cjs"
for w in 320 390 844
do
  TONE_JS= W=$w MODE=whole FAST=1 OUT="$OUT/final" node "$D/reader.cjs"
  TONE_JS= W=$w WK=1 MODE=whole FAST=1 REPLAY=off OUT="$OUT/wk-off" node "$D/reader.cjs"
done
OUT="$OUT" node "$D/proof.cjs" "$OUT"
```

- 1本目のみ同じTone.jsを使う。曲ありでは演奏中の曲が指定した1曲で全体のピークが正、環境音だけなら演奏中の曲なしで環境音のメーターが正、両方止める場面は両方の指定なしで演奏中の曲なしを確認。切替から約10秒を上限に待つ。無音指定でも効果音まで止まったとは判定しない。各転換の記録は [output.json](./output.json) に収録。
- 2本目は外部のライブラリを遮断した条件。3本目は同じ遮断条件でWebKitの全編を確認し、音の良否は判定しない。どちらも本番へのアクセスはない。
