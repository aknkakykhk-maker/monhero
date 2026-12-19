# 戦いの再現・照合

対象は main `d8363a4581e37228e26c950fc4a1e24c2ef1e344`。ゲームのルートで Node 24、Playwright 1.62.1 と対応する WebKit 26.5 を使用。D はこの資料のフォルダの絶対パス。ブラウザが標準の場所にない場合は環境変数 WK に実行ファイルを指定する。出力先を別にしたいときは資料一式を作業用の場所にコピーして指定する。

```sh
git apply --check --whitespace=error "$D"/motion.patch "$D"/prediction.patch "$D"/ko-test.patch
node "$D/prediction-check.cjs" --checks
for o in tall wide
do
  for v in base trial
  do
    KO=guard node "$D/battle.cjs" "$v" "$o" > "$D/$v-$o.json"
  done
done
node "$D/compare.cjs"
```

- [battle.cjs](battle.cjs) は `tools/mode/beat-quest-route-measure.js` のテスト用初期状態、模擬 Supabase とローカル素材だけを使う。HTTP を横取りし外部宛は中断、WebSocket と Service Worker も遮断。1走ごとにブラウザを新しくし、iPhone 13 設定、DPR 3、縦390×844と横844×390。HOME → モンヒロビート → 拠点 → ビートクエストまで進む。
- 試験用に `beatQuestRunStart` の2段、seed 7、Mocchi・Tiger・Pixie、先頭の味方を最初の手番にし、曲は evans、敵 BqNoise の残りHPを1に固定。1手で結果まで到達させる。攻撃を押して実際の短い譜面を playbot の iOS 入力で演奏し、撃破の演出 → 合計ダメージ → 結果を4.2秒見届ける。長期戦・負け・連戦や実際の指の反応時間は対象外。
- KO=guard は比較する両方に [ko-test.patch](ko-test.patch) と同じルールを一時追加。trial だけ [variant.cjs](variant.cjs) で [motion.patch](motion.patch) と同じ変更を配信JSの応答に施す。各置換を1箇所と検査。生成物を作り直す必要はない。予告の変更は [別の模擬検査](prediction.md)。
- [compare.cjs](compare.cjs) は4走の記録についてエラー・素材の欠落・勝利表示・対象要素の寸法と透明度を照合する。画面になった最初のフレームから1秒以降、演出中は加えて2.15秒以降で採取。Web Animations API で取得できる名前が bqv または mhqs で始まる CSS アニメーションのうち、playState が finished のものを数える。
- コマ間隔は requestAnimationFrame 内で取った performance.now() の差を ms に丸めて集計。画面が変わるときの待ち時間も移動先に含めた。p95 は短い順に並べて件数の95%を切り上げた順位の値。画像などは Resource Timing 上の初出パスを1回だけ、ローカルファイルの長さで合算。攻撃を押してから演奏を離れるまでを演奏、その直後のつなぎから合計表示の直前までを演出に含める。実通信量や展開後のメモリ量とは異なる。
- [縦・比較元](base-tall.json) ／ [縦・試作](trial-tall.json) ／ [横・比較元](base-wide.json) ／ [横・試作](trial-wide.json)。MEM_HELD はゲーム内の項目別概算。音声の heldAudioMB とは重なるので足さない。画像の先読みや自動入力の成績、各処理が終わるタイミングは走行によって変わる。

## ページ終了の切り分け

```sh
KO=normal node "$D/battle.cjs" base tall
KO=normal node "$D/battle.cjs" base wide
node "$D/isolate.cjs"
CSS='.mhqs .foe img.art{filter:none!important}' node "$D/isolate.cjs"
```

変更前の予備走行では縦で演奏に入った時刻が計測開始から4,058 ms、演出13,287 ms、横で3,894 ms、13,334 ms。両方で演出に入った後に Playwright が Target crashed を返した。最終版には途中の状態をログに残す処理を追加した。

[演出だけの確認](isolate.cjs) はゲームの初回描画を計測用ページ内で差し替え、Pixie の「レイ」、敵HP1、会心なしで戦いの部品を直接表示する。縦で無変更と数字の字体だけを変えた回は終了。敵の絵の filter を外した回は勝利まで進んだ。一方で、この条件では使わない会心の技の印を非表示にした回も完走した。明滅の関与、描画エンジン固有の現象、負荷などを切り分けるには反復が必要。iPhone での再現やメモリ不足は確認していない。
