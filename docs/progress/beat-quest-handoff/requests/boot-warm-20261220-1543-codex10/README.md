# 2回目以降のHOMEまでの測り方

対象は main `3546f946`。Node.js 24、Playwright 1.62.1、Linux Chromium 156。試作の配布や本番への書き込みはしていません。

1. このフォルダを取得し、main のリポジトリのルートで、下の `Q` にこのフォルダの絶対パスを設定。Node.js から Playwright が読めるようにします。Chrome のパスが異なるときは `CHROME` を指定します。
2. `bench.cjs` はローカルで元の `index.html` と、そこから作る2つの案を切り替えます。試作のパッチを先に当てる必要はありません。外部の名前解決は止め、Supabase の問い合わせはテスト用の空配列にしています。CDN経由の音源ライブラリも使えない条件です。計測用のブラウザだけに既存プレイヤーの状態を作り、事前ダウンロードは手動、SWは有効とします。
3. 同じブラウザの同じオリジンで、まず現行の初回と、組み立てて保存する回を実行します。いずれも集計外です。その後は毎回ページを閉じ、次を開きます。各回の選択順は `RUNS`。a が現行、b が単純に先読みを省く案、c が保存済みの本体を script として先読みする案です。
4. 画面に「TAP TO START」、タイトルの開始ボタンが出たらそれぞれタップし、HOME のプレイヤー欄が描画されるまでを測ります。時間はページを開いてからの累計ミリ秒。タップや演出の待ちを含み、反応時間の個人差は含みません。速度の測定では時刻を動かし、撮影はしません。写真だけは同じ時刻・乱数でCSSアニメーションを止め、案内を閉じる前後を撮ります。撮影の時間は集計しません。
5. `report.cjs` は測定各回で SW と本体のキャッシュ、読み込み回数、読み込み量、サーバーからの本体再送なし、音量とHOMEの曲を確認します。`compare.py` は両方のPNGがバイト単位で同じこと、音量・曲が同じことを検査します。

```sh
Q=/path/to/boot-warm-20261220-1543-codex10
export OUT=tools/out/warm-codex10
LOG=order RUNS=abccbabcaacbcabbac node "$Q/bench.cjs"
LOG=cpu2 CPU=2 RUNS=accacaacaccacaac node "$Q/bench.cjs"
node "$Q/report.cjs" "$OUT/order.json" "$OUT/cpu2.json"
node "$Q/path-check.cjs" "$OUT/preload.html"
for w in 320 390 844; do
  PHOTOS=1 W=$w LOG=photos$w RUNS=ac node "$Q/bench.cjs"
done
python3 "$Q/compare.py" "$OUT"
```

回帰検査は別の作業ツリーで `git apply "$Q/prototype.patch"` の後に、`tools/boot/` の `game-chunks-browser-check.js`、`code-prefetch-check.js`、`boot-progress-check.js`、`boot-first-paint-check.js` を実行しました。ブラウザのパスを合わせる場合は `node -r "$Q/launch.cjs" tools/boot/game-chunks-browser-check.js` のようにします。

同じ版の本体を保存済みという返事がなければ、今までの取得方法を使います。返事の後にキャッシュが消えたときは、SW の組み立てか通常取得に戻ります。先読みの link が使えない場合にも script を追加する経路は残ります。変更は試作だけで、SW、保存キー、ランキング、設定、演出の時間には触れていません。
