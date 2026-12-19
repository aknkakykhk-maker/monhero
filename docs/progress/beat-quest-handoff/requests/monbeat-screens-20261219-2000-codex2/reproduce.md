# 計測と確認の手順

基準は main の `9760b2692a434a8a90dcfbfad1ad4859db523b13`。Linux、Node 24、Playwright 1.62.1、WebKit 26.5、iPhone 13 の設定、縦 390×844、DPR 3。各条件は別のブラウザで順番に1回ずつ。並走した予備試験では結果の最初の8秒で2コマしか来ず、クリアも揃わなかったため比較から除いた。iPhone 実機、実回線、実際の対戦中の計測はしていない。

### 何を測ったか

- 初出 B は操作後に初めて要求したローカル素材のファイルサイズを、クエリを除くパスごとに1回数えた値。モードと曲は Playwright の要求から、ダンジョン・フリー・結果は Resource Timing に現れたものから計算。先読みを含み、起動済みの素材や再取得は含まない。HTTP の圧縮量・通信回数・復号後の大きさとは異なる。
- 保持は8秒付近の `MEM_HELD.list()` の各項目を足した MiB の目安。曲と画像、演奏の光と文字など前の画面からの持ち越しを含む。音の別計 `Audio_.heldAudioMB()` は重なるので加えない。JS の譜面、DOM、GPU やプロセス全体の消費は含まれない。異なる起動間の保持の差には助手、背景、別の音などが混ざる。
- 1コマは `requestAnimationFrame` コールバックの間隔。並べて下から95%の順位を切り上げた値が p95。34 ms 超の件数と標本数、最長も併記する。CPU 処理時間やタッチの遅れそのものは測れない。間隔の終端で最初の3秒とその後を分ける。
- モードと曲はボタンを押す直前の rAF から8秒を越える最初の rAF まで。ダンジョンとフリーはボタンを押す直前から8秒未満。いずれも最初の rAF までを含む。結果だけは演奏終了後に結果の DOM が現れてから測り、最初の rAF までを別に記録して、以降8秒未満に終わる間隔を集計する。結果の演出開始前にかかった時間は含まない。画面が違うと測り始めも違うため、わずかな時差は順位の根拠にしていない。
- 各スクリプトはローカルファイルと模擬 Supabase で応答。外部 HTTP・WebSocket・サービスワーカーを遮断する。試作の該当箇所だけ、既存の配信 JS の応答をメモリ内で置換した。生成物は作り直していない。

### 再現

基準版のゲームのルートから実行する。D は引き継ぎ枝から取り出したこのフォルダの絶対パス。必要なら WK に WebKit の実行ファイルを指定する。付属の JSON で一覧を表示するだけなら最初のコマンドだけでよい。

```sh
node "$D/compare.cjs"
git apply --check "$D"/light-*/*.patch
node "$D/light-song/check.cjs"
node "$D/light-picker/summary.cjs"
node "$D/light-lobby/lobby-check.cjs" "$D/light-lobby/dungeon.patch" "$D/light-lobby/free.patch" --checks
node "$D/light-result/number-check.cjs"
node "$D/light-result/prefetch-check.cjs"
```

下記はブラウザで再計測する場合の例。実測の順番で、比較は同時に実行しない。結果ファイルを手元に残す場合は標準出力を別ファイルに取る。背景の検査結果は標準エラーの `backdrop` に続けて出る。

```sh
for v in base trial
do
  node "$D/light-picker/measure.cjs" "$v"
done
for screen in dungeon free
do
  for v in base trial
  do
    node "$D/light-lobby/lobby.cjs" "$screen" "$v"
  done
done
for v in base trial
do
  node "$D/light-result/result.cjs" "$v" --backdrop
done
node "$D/light-picker/measure.cjs" mode
node "$D/light-result/result.cjs" defer
```

- `light-picker` の trial は一覧の変更だけ、mode はモード選びの先読みの変更だけ。HOME で7秒待ってモード、続いてソロライブへ進む。[曲の詳細](light-picker/note.md)と [モードの追加実験](light-song/mode.json) を参照。
- `light-lobby` はモードに入りボタンが出てから8.2秒待ち、ダンジョン入口か空のフリーマッチ募集画面を開く。試作ごとに1つだけ差し替え。既存の `rhythm-dungeon-check`、`rhythm-dungeon-effects-check`、`rhythm-multi-room-list-check` をソース差し替えで検査した。SQL は文字列照合だけ。
- `light-result` はソロで toriko HARD（116ノーツ）を自動演奏。trial は数字だけ、defer は自動取得の待機だけ。演奏結果は毎回ずれるので、得点の表示一致は固定値の別試験で確認する。背景の比較は最初の8秒とは別の4秒ずつで行い、比較後は元へ戻す。
