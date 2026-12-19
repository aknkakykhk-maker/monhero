# iPhone の入力遅れを、複数指・画面端・処理待ちに分けて調べる

[queue 1](../../queue/codex2.md) の試作2。対象は [main 865a55a](https://github.com/aknkakykhk-maker/monhero/commit/865a55abca24dc0186a05a852781cbf724f207cf)。[試作1](../monbeat-iphone-20261219-1842-codex2.md) の光の柱の型とは別の処理を調べた。今回の試作は1ファイルの[差分](move-glow.patch)のみ。計測器やテストは配信物に含めない。

## 何が疑わしいか

1. **複数の指が触れているときにイベントの時刻が古くなる可能性。** [過去の実機調査](https://github.com/aknkakykhk-maker/monhero/blob/865a55a/docs/spec/RHYTHM_TOUCH_DIAG.md#L185-L205)では、iPhone 107曲・4台でほかの指が触れていたのは全体の23.5%、遅れたタッチの99.9%。取れた単押しではイベント時刻をそのまま使うと早い側にずれた。今回も複数指を調べる根拠になる。12月の集計で分かるのは multiAll 4,319件と3本以上触れた演奏14回まで。11月と同じ割合とは限らず、長い遅れや取れなかった入力への当てはめもできない。
2. **端に近い操作の影響。** 端でOS側の操作判断に時間がかかる可能性と、端のレーンで両手を使う機会が多い可能性を区別したい。記録の距離は上下左右の最短で、どの辺か、縦持ちか、何本指かは帯別集計から分からない。すでに演奏域は `touch-action:none`、選択・吹き出し抑止、演奏中の既定動作とジェスチャーの抑止が入っている。端の受付幅を広げたり、画面を内側へずらしたりする判断は保留。
3. **タッチより前にたまった仕事や、計測より先に走る処理。** [30-rhythm-play.jsx 3943〜3961行](https://github.com/aknkakykhk-maker/monhero/blob/865a55a/monster-hero/src/parts/30-rhythm-play.jsx#L3943-L3961) の `document` での計測値は `performance.now() - e.timeStamp`。[rhythm-mode.js 4042〜4051行](https://github.com/aknkakykhk-maker/monhero/blob/865a55a/monster-hero/data/rhythm-mode.js#L4042-L4051) が50 ms超、2,000 ms未満の指を lateDelivery に数える。ゲームの入力処理の前にも同じ capture 順で音の準備・位置の記録・接触幅の処理（4908〜4915、5094〜5159行）が先に走る。時刻の古さ、ブラウザから届くまでの待ち、ページ内の待ちが重なり得る。別の指の合図で初めて見えた lateStart、押してから画面が光るまでの時間、MISS とも別。

## 返信の数字を計算し直した結果

[直近7日の返信](../../replies/monbeat-iphone-20261219-1842-codex2-claude.md)から集計。[再計算コード](ratios.cjs)・[全数値](ratios.txt)。区切りは `edgeBucket` の CSS px。下端・左端などを合計し、各境界値は内側の帯に入る。

| iOSの距離 | 遅れ / その帯のタッチ | 遅れ率 | 遅れ641件に占める割合 |
|---|---:|---:|---:|
| 24未満 | 1 / 8 | 12.50% | 0.16% |
| 24以上60未満 | 81 / 771 | 10.51% | 12.64% |
| 60以上120未満 | 297 / 5,507 | 5.39% | 46.33% |
| 120以上 | 262 / 11,366 | 2.31% | 40.87% |

- 60未満は82/779、60以上は559/16,873。率の比は3.18倍。最も端の8件は少ない。60未満は遅れの12.79%で、既存の `tools/mode/rhythm-touch-diag.js` 366〜367行の「端に集中」の目安（全タッチ中の構成比の2倍以上かつ遅れの30%以上）の後半を満たさない。120未満に広げると379/6,286、120以上に対し2.62倍。端末・曲・設定の違いを含む記述値。
- iOS 34演奏で各演奏の最大値の中央値は434 ms、最大500 ms以上が13演奏（38.2%）。Android 62演奏では中央値26 ms、500 ms以上0演奏、遅れ1件。**13演奏のどの指で500 msを超えたか、計何件あったか、実際に処理が500 ms止まったかは未確定。**
- 前の報告で試験指標に挙げた `touchStarts` と、今回の返信の「入力」は分ける。iOSでは641/31,422＝1,000入力あたり20.40、距離を取れたタッチでは641/17,652＝1,000件あたり36.31。Androidも38,413と35,872で異なる。両方で帯別の遅れの合計は返信の遅れの総数に一致する。
- `stats.inputs` は入力処理の回数で指の幅から作る疑似タップを含み得る。同時押しが1回にまとまる場合もある（30-rhythm-play.jsx 1005、3768、3975行）。`touchStarts` には別の合図で見つけた指を距離なしで数える場合がある（3996行）。[過去の調査](https://github.com/aknkakykhk-maker/monhero/blob/865a55a/docs/spec/RHYTHM_TOUCH_DIAG.md#L303)でも入力数はiPhoneでタッチ数の1.7倍。今回の1.78倍と整合するが、返信側の分母の算出式を確認するまでは未確定。
- 別途、[既存の集計器](https://github.com/aknkakykhk-maker/monhero/blob/865a55a/tools/mode/rhythm-touch-diag.js#L56-L75)の既定 `aggregate` は `touchStarts + pointerOnly` を使い、ホーム画面からの起動以外では同じOS名が2回列挙される。[架空データ](aggregate-repro.cjs)で通常とホーム各1演奏が3演奏に数えられた（[再現結果](aggregate.txt)）。OS別の集計は `keysOf: row => [row.platform]` 等で1演奏1回に揃える。今回の返信でこの道具を使ったかは不明。

## 試作2で変える所

[move-glow.patch](move-glow.patch) は `monster-hero/data/rhythm-mode.js` の `RHYTHM_TOUCH_SPAN_RUNTIME.startOrMove` だけ。押さえた指が微動すると、新規入力がなくても `setTimeout(0)` で光の再確認を予約し、全接触と12本のサブレーンを見直していた。動かした指すべてについて光る段とサブレーンの配列が同一で、入力処理もなく、以前の表示要素がつながっているときだけ予約を省く。

位置・半径の記録は毎回更新。幅が縮む、地上と空中が変わる、要素を作り直す、離す、取り消す場合は従来の更新を残す。疑似タップの発生順と音の処理も維持する。点・判定・時刻補正・受付範囲・譜面・保存・送信には触れない。OSによる保留や古いイベント時刻自体はこの差分では直せない。動きの少ない単押しでは恩恵が少なく、変化を調べる比較の負担は増える。機種による分岐はないので Android も比較対象にする。

| 検査 | 現状 → 試作 | 不変を確認したもの |
|---|---|---|
| [Chromiumのゲーム画面](game.txt) | 2本指と3本指を各60回、左右に1 pxずつ揺らした際の光だけの予約120 → 0。全工程の接触幅処理の予約127 → 7 | 8時点の光と指の状態、通常3・疑似2の入力経路、縮小・離し・取消の予約各1回 |
| [Chromium・WebKitの独立した画面](compare.txt) | 光だけの予約281 → 12、入力等の予約9 → 9（両環境） | 各260時点の表示属性と指の座標・半径・レーン、疑似ポインタ4イベントの順番と座標・元時刻 |
| [観測器を追加したゲーム画面](probe-game.txt) | 各3タッチ。遅れ0で観測器と既存の数が一致 | 既存の入力経路、画面端集計、光の状態。人工入力のため実機の遅れは評価できない |

Linux、Node 24.22.3、Playwright 1.62.1、Chromium 156.0.8078.79、WebKit 26.5。ゲーム画面はChromium、iPhone 13の設定、縦390×844、DPR 3、トリコ HARD 116ノーツの冒頭、外側の2本は24〜60未満の帯。合成 TouchEvent を使用し、各条件1回、別に観測器ありでも各1回。ページ例外・ローカル素材欠け0。独立画面は実際の処理を読み込み、左・右・下・内側、幅の拡縮、空中と地上、レーン移動、表示要素の交換、予約の実行前に複数回動く場合を合成イベントで比較した。**測定したのは予約数。指が触れてから届くまでの時間や、演奏全体の負荷が同じ割合で下がるという意味はない。**

## 次に実機で確かめること

1. 窓口へ。返信と同じ34演奏で `inputs, touchStarts, pointerOnly, routes[3], lsByMove, lsByEnd` の合計と、`multiLate / multiAll`、`lateHist` を確認したい。可能なら「最大500 ms以上」と未満の演奏別で `frame.over50`、`timing.ageBacked / ageUnbacked`、非表示を含む回数を比較する。後者の時刻診断は対象イベントや閾値が異なるため lateDelivery と一対一には対応しない。個票・識別子は不要。
2. 手元の試験版では [observe.js](observe.js) をゲーム読込後、演奏前に開発者コンソールで一度だけ実行。曲ごとに `mhTouchTrial.reset()` で空にし、結果画面で `console.table(mhTouchTrial.rows())`。終わったら `mhTouchTrial.stop()` で元の処理に戻す。診断用に既存の関数を一時的に包み、同じ引数と返り値を使う。端の向き、距離、指の本数、直前50 msの移動の有無ごとの合計だけをページ内に持つ。個別座標や入力列は残さず、保存や送信も行わない。
3. `late` のうち `atWindow` は window の capture 時点ですでに50 ms超、`crossed` はその後に既存の計測点までで50 msを超えたもの、対応の取れないものは `unknown`。500 ms以上も `ms500, ms500Window, ms500Crossed` で分ける。`tickGap` と `ms500Gap` は最後のゲーム更新からの時間が遅れの6割以上だった数で、ほかの列と重なる。時刻の古さ、OSの保留、更新停止を個々に断定する値ではない。`recent=move` は指を問わず直前に touchmove があった群。動きがあっても表示が変わった場合などは今回の削減対象に入らない。
4. 同一機種・曲・難易度・向き・演出・省電力設定で、試作1の有無も揃え、現状→試作2→試作2→現状を複数組。端と内側で単指と複数指をそれぞれ試す。主指標は距離を取れたタッチ1,000件あたりの遅れと500 ms以上の件数。移動直後だけ改善するかを見る。移動なしでも複数指で `atWindow` が多く更新停止が少なければ、古い時刻かブラウザ側の待ちを優先する。同じ指の本数で特定の辺に偏れば、端の操作と持ち方を優先。`crossed` が多ければページ内の先行処理を調べる。観測器にも負荷があるので外した状態で最終比較する。キャンセル、判定内訳、点、光の消え残りが悪化したり遅れが改善しなければ採用は見送る。

## 追試

Dにこのフォルダの絶対パスを入れ、試作を当てる前の対象版ルートで実行する。必要に応じて CHROME と WK に各ブラウザの実行ファイルを指定。ブラウザの比較は [variant.cjs](variant.cjs) でメモリ上だけ変更し、ゲーム画面はSupabaseを模擬、外部HTTP・WebSocket・Service Workerを遮断した。

```sh
git apply --check "$D/move-glow.patch"
node "$D/ratios.cjs"
node "$D/aggregate-repro.cjs"
node "$D/observe-check.cjs"
node "$D/compare.cjs"
node "$D/game.cjs"
PROBE=1 node "$D/game.cjs"
```

[観測器の検査](observe-check.cjs)は境界24・60・120 pxと50・500・2,000 ms、複数指、直前の移動、フレーム間隔、計測欠け、解除、既存の集計と返り値の一致を確認。作業用コピーへの差分適用結果はメモリ内の変更とバイト単位で同一。後続の main dd1f639 でも対象ファイルは同じで適用確認済み。

既存の `tools/mode/rhythm-*-check.js` は差分適用済みの作業用コピーで次の11本が通過した。ブラウザ用2本は実行先のChromiumのパス、ループバック接続と外部通信遮断のみローカル検査用に調整。判定ルール固定38項目、入力突き合わせ43項目、iOSの操作ガード18項目を含む。生成物は作り直していない。取り込む場合はクロード側の通常ビルドで譜面件数表も更新し、正式検査を行う。

```sh
for k in mode-tap-width-input input-cost input-edge mode-multitouch mode-simultaneous-input mode-gesture judgment-rules-lock input-scenario lazy-notes ios-touch-guard touch-bridge; do
  node "tools/mode/rhythm-$k-check.js" || exit 1
done
```
