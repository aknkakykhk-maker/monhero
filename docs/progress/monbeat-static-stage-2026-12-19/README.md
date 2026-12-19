# モンヒロビート通常ソロ：静止舞台と、背景だけの裏処理を止める局所試作

公開・マージなし。本番分岐と別の検査用。GitHub main `f56d4d3711544ddaad71c76d7837c5425c2183eb` が基準。舞台が「おだやか」で背景の個別指定が全部「おまかせ」の通常ソロだけ。シンプル・軽量・マルチ・レイド・ビートクエスト・練習・鑑賞・デバッグ・明示的な背景指定は切り替えない。初期演出を高速化するためヒットを省く変更ではない。元のノーツとヒット演出を使う。

## 再現（PC・Linux・Node・Playwright + Chromium）
1. この版の正規リポジトリの読み取り用チェックアウトを用意し、通常の `tools/node_modules` を準備。Evans HELLの曲・ジャケット・画像・効果音を含む現行の資産を使う。ローカルの新規コンテキスト、偽のSupabaseのみ。実セーブは使わない。
2. 環境変数 `MONHERO_ROOT` にそのルートの絶対パスを、`CHROMIUM_PATH` にWebGLとSwiftShaderが動くChromium 141の実体を指定する（OSラッパーではない）。このフォルダで `mkdir -p overlay checkpoint; node build.cjs; node check-scope.cjs`。
3. `SEQ=ODDO node probe.cjs --to 12500 --draw webgl --raster 1 --gpu 0 > runs.jsonl` 。O=元、D=候補。各回独立ブラウザ、ABBA順、CPU絞りなし、390×844・DPR2、既定の高画質固定。余分な録画や他の計測をしない。SIMPLE対照は `SEQ=os`。曲を本当に選び、実音源・実譜面・実際のノーツ描画で再生。自動入力。12.5秒を超えたところで止めて通常のリザルトに進まない。
4. 元の30・60の配信用JSと、元ソースから再変換したJSがバイト一致してから候補を作る。不一致なら中止。検査用の背景の呼び出し数の加算は両方に同じ形で挿入。その他GLはステージ以外のGL描画で、すべてをヒット描画とは数えない。フレーム時間は画面のrAFの間隔で、GPUの実提示フレーム数ではない。描く側のCPUはソフトウェアGPUプロセスの/proc由来。
5. ソース2本だけの差分が `checkpoint/solo-stage.patch`、絵が `checkpoint/calm-matte.webp`（13,222 B）。別環境で採用候補を組む場合、絵は `monster-hero/images/rhythm-solo-stage/calm-matte.webp` に置く。`git apply --check` まで通した。差分は直接配信ファイルを書き換えず、正式取り込みには別途本来のビルド・全検査が必要。
6. 公開判断には実iPhone Safari／Android Chromeの同端末・同じ画質、実機指入力、3曲以上（Evans・Sheriruth・停止/逆走曲等）のABBA計測と正式6曲通し、シャドウ効果とジャケット表示、縦横、安全設定、発熱、フル曲後の復帰を追加。PC単曲短区間のデータだけで製品全体の高速化を宣言しない。

実測の追加手順：判定の発光を有効にした機能検査は、速度と切り分けて `SEQ=OD node probe-check.cjs --to 12500 --draw webgl --raster 1 --gpu 0 > burst.log`。通常設定のABBAを `measure.log` に、発光あり2走を `burst.log` に置き、`python3 summarize.py` で生値入りの結果JSONと日本語報告を再生成できる。
