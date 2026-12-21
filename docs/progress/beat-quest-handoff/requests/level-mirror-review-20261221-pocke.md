# モンヒロビート｜左右反転の難易度差・全690譜面の再試算

## 結論
- 全115曲・690譜面を本番と同じMIRROR処理で検証し、**左右どちらの向きから測っても丸め前から同じ値になる試算**を確認。保留0。HELL v4の別診断も空中あり114件で一致。ゲーム本体・配信Lv・判定・スコア・ランキングは未変更。
- 現表示に対する差：**+1が58、−1が13、据え置き619**。54曲・71譜面。前回の同時押し順だけの試算との比較は上47・下10・同633。速度演出Aとスカイの重み変更は含めていない。
- [変動した71譜面](level-mirror-review-20261221-pocke/changes.md)・[全690譜面の三列表](level-mirror-review-20261221-pocke/all-690.csv)。これは反転に偏らない比較用の暫定値。実際の指の動きを計る式自体が直ったことや、体感の値が正しいことを意味しない。ナオシ係へ本体採用を依頼する内容ではない。

| 難易度 | +1 | −1 | 据え置き |
|---|---:|---:|---:|
| EASY | 2 | 1 | 112 |
| NORMAL | 2 | 2 | 111 |
| HARD | 3 | 2 | 110 |
| EXPERT | 19 | 0 | 96 |
| MASTER | 14 | 3 | 98 |
| HELL | 18 | 5 | 92 |
| 合計 | 58 | 13 | 619 |

固定23と企画意図のある3y3s HELLの計24件を維持。曲別の表示順も守り、`departure!`はEASYとNORMALが同じ値になったため全6段を保留して元表示。ROSE shortは今回の補正で前回の曲内同値が解消。Sheriruth HELLは当初保留だったが例外を解消し、試算・現行とも51。

## どこに歪みがあったか
1. [交差の見積もり](https://github.com/aknkakykhk-maker/monhero/blob/abf394698f705d8e6ac8beb6835e97ead9ef0a39/tools/mode/rhythm-chart-level.js#L365-L374)は長押し中心の分け目を横座標2に置くが、レーンの中心は3。境目だけ2→3に変えても、地上の左右で異なる整数は36→30、HELL v3は24→22、v4は17→17。交差の内訳自体が左右で異なる譜面は301→308。中央を片側へ固定するなど他の偏りが残る。
2. [採点補助の帯の中心](https://github.com/aknkakykhk-maker/monhero/blob/abf394698f705d8e6ac8beb6835e97ead9ef0a39/tools/mode/rhythm-chart-hand-rules.js)と[ゲームの描画・入力の中心](https://github.com/aknkakykhk-maker/monhero/blob/abf394698f705d8e6ac8beb6835e97ead9ef0a39/monster-hero/data/rhythm-mode.js)を分けて確認。幅4のスライドと幅2のスライドがゲーム上は交わらないのに、採点側だけ一方の向きで交差扱いになる人工例を再現。配信の実描画は646,965点の左右反転で最大誤差2.22e-16。ゲーム側に「鏡が壊れている」とは言えない。
3. Sheriruth HELLは元譜面を二度反転すると、4つのSLIDEの横座標で最大4.44e-16の浮動小数差。106.771秒・107.339秒からの帯では、たとえば横差0.010000000000000009と0.009999999999999787が0.01の閾値をまたぎ、採点だけ変わる。計算用コピーの横座標を1e−9にそろえた結果、通常向きの丸め前値に影響0/690、平均後の整数にも影響0/690。元の曲・ノーツ・画面・操作には触れない。

## 試作の条件・今後
- 固定main `abf394698f705d8e6ac8beb6835e97ead9ef0a39`。譜面blob `7b1709de77ff8a2d3422e96d434907ecc1ac67d8` で前回と同じ。公開115曲×6難易度。公式の反転を採点用コピーに呼び、完全同時の入力順をそろえて元と鏡の**丸め前の難易度を等しく平均し、最後に一度だけ丸める**。上下の有無・持続・手の色・フリック方向は正式な反転に沿い、曲時刻・刻み・速度演出を変えない。固定値等を除き現表示に新旧式の整数差を足した比較。
- 全690件を別担当と別の再計算手順で照合し、候補の丸め前値が全件一致。原と鏡を起点にする比較、二回／三回反転、同時押しの順替えを点検。演奏中に採点計算を増やしていない。人の実プレイは未確認、既存の集計はMIRRORを集計対象外としている。平均で理不尽な配置を消さず、両向きの安全性検査は別に残す。
- 一番先に直すなら、難易度の測り方を**ゲームと同じ帯の中心・実際の補間・手ごとの直前位置**に合わせ、中央ぴったりを一方へ強制しない。左右平均は順序と鏡の好みをなくす比較用手段であり、幾何や手の動きを直す代わりに採用しない。
- 表示だけを将来反映する場合も、[ダンジョンの出曲順](https://github.com/aknkakykhk-maker/monhero/blob/abf394698f705d8e6ac8beb6835e97ead9ef0a39/monster-hero/src/parts/39-rhythm-dungeon.jsx#L782-L807)が現行で表示用の`chart.level`を読む。判定用Lv、刻み、相棒、ダンジョン・回廊の選曲帯、旧記録、HELL解放を別々に守る確認と承認が必要。

再現：[鏡試算](level-mirror-review-20261221-pocke/mirror-score.cjs)・[全曲ランナー](level-mirror-review-20261221-pocke/run-mirror-stable.cjs)・[三列比較](level-mirror-review-20261221-pocke/compare-mirror.cjs)。[前回の正規化モジュール](level-chord-order-20261221-pocke/score-module.cjs)と[前回の集計CLI](level-chord-order-20261221-pocke/chart-variation.cjs)は同じ作業フォルダへ。固定mainと[旧A全件表](level-scrollfx-proposal-20261221-pocke/all-levels.csv)を使い `node run-mirror-stable.cjs CHECKOUT ./mirror-score.cjs ./score-module.cjs PRIOR_A_CSV > mirror.json`。比較CLIは同じデータblobを確認した上で同基点として揃えた前回canonical・公開基準 JSONを入力する。ゲームへの書込みなし。
