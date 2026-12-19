# 星渡りの夜の取り込みと確認

基準は main の c04798663f51e7b461a2773d01ab15c654cd65c1。d3e76a2 でも対象の2ファイルは同一。[source.patch](source.patch) をリポジトリの根元から適用してください。生成物・公開の印は含みません。別提出の [iPhone 入力差分](../monbeat-tap-20261220-0013-codex2/iphone-tap.patch)は本差分の適用後にも git apply --check が通ります。両方を入れた実機試験は未実施です。

## 確認した範囲

- [11本の既存チェック](tests.txt)が全て成功。判定規則、公開譜面684件、演奏時ノーツの控えがある480件（未収録204件）、空中フリック、座標、レーン反応など。
- 端末幅390・320・844、HELL 6譜面、計28時点で[前後比較](verification.json)。ゲームの実際の描画に対しテスト用の時計と自動入力で同時刻に停止。判定したノーツの ID と評価、得点、コンボ、体力、判定・コンボの表示矩形などが一致。判定時差の差は最大約 2.91×10⁻¹¹ ms。
- [標本のピクセル比較](swatches.json)は形・配色32組×14種。標準の組み合わせの11種だけに差分。標準以外は全て同一。
- [Chromium](chromium.json)と[WebKit](webkit.json)で縦→横→縦、再表示、MV・クエスト用の属性を付け外しした際の背景と装飾の切り替えを確認。実機、マルチの実通信、MV・クエスト全編の通し確認は未実施。

## 描画計測

Chromium、390×844、DPR 2。HELL「天翔る翼」の11〜17秒を1コマずつ進め、ブラウザーの実際の描画コールバック間隔を測定。前→後→後→前の順。各360コマでヒット通知41回、得点推移とコンボ一致。[計測結果](perf.json)と[計測コード](perf.cjs)。

| 順 | Canvas 2D 命令 | コマ間隔の中央値 | 95パーセンタイル | 25 ms 超 | 処理時間の中央値 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 前1 | 124,198 | 16.7 ms | 16.8 ms | 7 | 1.5 ms |
| 後1 | 91,215 | 16.7 ms | 16.8 ms | 15 | 1.5 ms |
| 後2 | 91,214 | 16.7 ms | 16.8 ms | 17 | 1.7 ms |
| 前2 | 124,198 | 16.7 ms | 33.4 ms | 78 | 2.4 ms |

集計した Canvas 2D の9種の命令は約26.6%減。背景の SVG、ブラウザーの合成、GPU の仕事はこの数に含みません。長いコマの頻度は試行でばらつきます。実機での速度や入力遅延の改善は未確認です。

## 再現手順

元の本体とこの提出フォルダーを同じ作業用コピーに置き、Node.js、tools の依存関係と Playwright を用意。必要に応じて CHROME と WK に Chromium と WebKit の実行ファイルを指定してください。下記は作業用コピー内で変更前の2ファイルを退避してから差分を適用し、ローカルで写真と数値を再作成します。

```bash
set -e
R=docs/progress/beat-quest-handoff/requests/monbeat-night-20261220-0201-codex2
mkdir -p "$R/original/monster-hero/data"
cp monster-hero/data/rhythm-{mode,lane-svg}.js "$R/original/monster-hero/data/"
git apply --check "$R/source.patch"
git apply "$R/source.patch"
bash "$R/checks.sh"
for style in base facet; do
  for width in 390 320 844; do node "$R/capture.cjs" "$style" "$width" wings; done
  for clip in cross chord sweet duet dense; do node "$R/capture.cjs" "$style" 390 "$clip"; done
done
node "$R/verify.cjs"
node "$R/boards.cjs"
node "$R/swatches.cjs"
node "$R/state.cjs" chromium
node "$R/state.cjs" webkit
node "$R/perf.cjs"
```
