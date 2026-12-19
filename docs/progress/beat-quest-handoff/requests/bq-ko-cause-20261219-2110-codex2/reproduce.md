# 同じ条件での再現方法

main `d8363a4581e37228e26c950fc4a1e24c2ef1e344` のルートで Node 24 と Playwright 1.62.1 を使う。Linux 版 WebKit 26.5、iPhone 13 の設定、390×844と844×390、DPR 3。D に資料をコピーした作業用フォルダの絶対パスを指定する。独自の WebKit は WK に実行ファイルを指定。ページからの外部通信を遮断して実行。JSX・配信用JS・実サービスの記録は変更しない。

```sh
git apply --check --whitespace=error "$D/brightness.patch"
node "$D/tiny.cjs" 1 base guard knock ko shift identity > "$D/tiny.jsonl"
SAMPLE=1 node "$D/tiny.cjs" 1 base at60 identity at50 at80 passive flat > "$D/timing.jsonl"
SAMPLE=1 node "$D/tiny.cjs" 2 base at60 identity > "$D/repeat.jsonl"
for o in tall wide
do
  for v in base trial
  do
    node "$D/scene.cjs" "$v" "$o" > "$D/scene-$v-$o.json"
  done
  KO=normal node "$D/battle.cjs" trial "$o" > "$D/battle-trial-$o.json"
done
node "$D/results.cjs"
```

1. [敵1枚](tiny.cjs) は対象 JSX から2つのキーフレーム、敵の寸法とアニメーションの指定だけを抽出し、敵の画像をデータURLで置く。読み込み・展開を待ち、振れ幅1でクラスを切り替え、3.04秒（遅延試験だけ3.55秒）待った。試行ごとに別コンテキスト。[予備12走](tiny.jsonl) ではメモリを採らず、[切り分け14走](timing.jsonl) と [再試行12走](repeat.jsonl) では約80 msごとに採取した。配列 events の時刻はページ内のクラス変更直前から、crashMs は Node が変更を依頼する直前から Playwright に終了が通知されるまで。数十msのずれはあり得る。
2. [戦いの部品](scene.cjs) はブラウザに渡す応答の初回描画だけを置き換え、実際の手番処理を通した残りHP1の敵、味方3番目のピクシーのレイ、会心なし、達成率100%を描画。演出と音を含め、演奏・HOMEの画面遷移を除く。開始直前から6.3秒間、約100 msごとに計測。events は Node が開始を依頼してから各アニメーションの通知を受けるまでのms。[縦現行](scene-base-tall.json) ／ [縦試作](scene-trial-tall.json) ／ [横現行](scene-base-wide.json) ／ [横試作](scene-trial-wide.json)。
3. [演奏つき](battle.cjs) は [前報の1手で撃破する手順](../bq-battle-light-20261219-2058-codex2/reproduce.md) を使用。KO=normal で明滅を止める指定を外し、このフォルダの [variant.cjs](variant.cjs) で60%の1箇所だけ置換。前報の motion と予告の試作も入れない。模擬 Supabase とローカル素材だけで HOME から進み、演奏・撃破・合計・結果を確認。[縦試作](battle-trial-tall.json) ／ [横試作](battle-trial-wide.json)。

メモリ列は [開始からms, 対象プロセス数, PSS MiB, RSS MiB]。計測用 Node が起動したページ用のプロセスだけが対象。Linux の smaps_rollup から読み、共有ページを利用者数で按分した常駐量を PSS として集計した。GPU単独の使用量やOSのメモリ上限は測れない。終了直前の1サンプル未満の変化は捉えられない。演奏つきの held はゲーム側の概算値で、PSSと足さない。

[照合用スクリプト](results.cjs) は提出データの再集計用。今回と同じ再現結果、試作の撃破表示、素材の欠け・実行エラーがないことを検査する。異なる WebKit で現行が完走した場合は記録を保持し、版と環境を添えて比較する。
