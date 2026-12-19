# 追試手順

本体は main の `94b1d3385f028af23b424cde74b4f123eaa14db6`（16:08 版）に固定。引き継ぎ枝と別に用意し、以下はそのルートから実行する。D にこの資料を置いたディレクトリの絶対パス、O に空の一時出力先を指定する。Node 24.22.3、Playwright 1.62.1。Chromium は CHROME（既定 /usr/bin/chromium）、WebKit は通常の Playwright インストールか WK で実行ファイルを指定。Linux でヘッドレス実行。各走は他のブラウザを並走させない。

```sh
node tools/mode/rhythm-lazy-notes-check.js
node tools/mode/rhythm-frame-diag-check.js
git apply --check "$D/delay.patch"
git apply --check "$D/hud.patch"
node "$D/boot-count.cjs"
node "$D/hud-test.cjs"
node "$D/measure.cjs" chromium base "$O/c1"
node "$D/measure.cjs" webkit base "$O/w3"
SHORT=20 node "$D/measure.cjs" chromium delay-count-trace-miss "$O/c2"
SHORT=20 node "$D/measure.cjs" chromium delay-count-hud-miss "$O/c3"
SHORT=12 node "$D/measure.cjs" webkit delay-count "$O/w2"
node "$D/summary.cjs" "$O"/{c1,w3,c2,c3,w2}.json > "$O/summary.json"
node "$D/compare.cjs" "$O/c1.json" "$O/c2.json"
node "$D/compare.cjs" "$O/w3.json" "$O/w2.json"
```

- `measure.cjs` は tools/playbot の架空セーブ、偽 Supabase、演奏ボットを使用。ブラウザ側でゲーム資材をローカルから返す。外部 HTTP 通信は拒否し、Service Worker は遮断。初回の案内を閉じて HOME、モード選び、ソロ、トリコ、HARD、決定。現行版は結果の文字列を端末出力でも確認。各 JSON はローカルの診断用で、共有するのは集計だけ。
- `base` は件数を数える呼び出しの回数・所要時間だけ観測。ほかは応答をメモリ内で変更。`delay` は delay.patch 相当、`count` は数え直しを避ける試作、`trace` は座標再計測回数、`hud` はその計測＋hud.patch 相当。`miss` はコンボの消失を調べるためにボットが確率35%で入力を休む（seed 7）。SHORT は曲の冒頭からの観測秒数。試作と現行の演奏成績や演奏時間を比較しない。PICK_ONLY=1 なら選曲まで。
- `boot-count.cjs` は VM 内で全701本の元データについてダミーで求めた数と実体の長さを照合。初期化で実体を使う12本を除いた689本に count を入れる。base・count・catalog の順と逆順を交互に実行し、各1回の予熱後に5回の中央値を取る。catalog は関数を別置きするときのサイズ模型で、譜面の実行はできない。画面には使わない。
- `hud-test.cjs` は配信用 JS から参照の着脱、判定条件を抜き、React の順序等を模擬。実際の Layout の回数は測らない。対象ソースの差分がずれたら対応する文字列を見直す。配信 JS のファイルを編集しない。
- 計測範囲はこの導線で到達した素材。JS・絵・音はローカルの非圧縮 HTTP 本文（画像・音源はファイルそのまま）。パス単位で初出の区間だけに入れる。別クエリ・再要求・プリフェッチの重複を除外。公開サーバーの転送量、常連の差分取得量、待ち時間ではない。時刻で背景の先読み先や区間が変わるため、選曲までの合計で比較。
- 1コマは rAF のコールバック開始間隔。最初の rAF より前は含まない。33.33ms超は60Hzの2周期超の間隔の個数。50ms超の間隔とブラウザの Long Tasks API は別物。WebKit では後者が取得できない。入力は演奏面の pointerdown 捕捉から次の rAF コールバックまで。Chromium は TouchEvent も送る。WebKit は Touch を構築できず pointerType=touch の合成 PointerEvent だけ。実際の指から画面の発光・発音までの遅延ではない。dispatchP95 は同じイベントを捕捉してから次の microtask までの参考値。
- PSS は各区間の末尾で Linux の /proc にあるブラウザ子孫プロセスの smaps_rollup を合計した比例配分常駐メモリ。共有分を按分し、読み取れるものだけを含む。画面固有の消費、最大値や実機の上限とは違う。JS ヒープは Chromium のみ。音の展開量は Audio_.heldAudioMB()、内訳は MEM_HELD.list()。PSS に加算しない。

提出した集計の整合性は `node "$D/verify.cjs"` で検査する。元のブラウザ実行は c1 → WebKit 予備 → c2 → c3 → w2 → w3。WebKit 予備では助手の表情画像1枚が手元に未取得だったので数字から外し、素材を揃えて現行版を w3 として再走した。w3 は現行1曲、w2 は試作の冒頭12秒。Chromium の現行は c1、比較用は c2・c3。計測用のフックが時間を使う点、ブラウザの自動取得の順番や助手の表情が走ごとに変わる点に注意。試作の比較は機能検査・正式な速度検査の代替にはしない。
