# d48「こわくないもん砲」V8c｜窓口23:22の3指摘の再提出

**[横844×390の動画](844x390.mp4) ／ [縦390×844の動画](390x844.mp4) ／ [体験版d01の同寸20コマの比較](kurabe.jpg)**

- 1,234は横の後半に戻る2体の頭・帽子に重ならない。縦の寄りの間は下に固定し、次の画角に切り替わる時だけ上へ置く。[横連続比較](window2322-review/horizontal-number-compare-006.jpg)
- 冒頭の「砲」は敵の頭と離す。樽から覗くゴーストの帽子にも題字をかぶせない。[連続比較](window2322-review/horizontal-title-compare-000.jpg)
- 白い光が敵の胸に触れる→80msの停止と揺れ→石の体が「く」の字に折れる→白銀の爆ぜ→飛び退く。単発1,234・技名・効果は同じ。[着弾横連続](window2322-review/horizontal-hit-compare-006.jpg) ／ [縦](window2322-review/vertical-hit-compare-010.jpg)
- V8とV8bは途中候補。5倍で腰の薄片と縦の拳の端を見つけたのでV8cで原画の画素を所属する剛体に戻し、停止時の縦余白を確保。[腰の前](joints-x5-new/H-waist-206-before-x5.png)／[後](joints-x5-new/H-waist-206-after-x5.png)、[拳前](joints-x5-new/V-fist-201-before-x5.png)／[後](joints-x5-new/V-fist-201-after-x5.png)。[横6変化フレーム](horizontal-V8b-V8c-allchanged.jpg)、[縦9変化フレーム](vertical-V8b-V8c-allchanged.jpg)。石の顔/体を描き直していない。

|体|からみ|場所|顔|敵|終わり|
|---|---|---|---|---|---|
|○|○|○|○|○|○|

親と別の監査担当が画面・比較・5倍を確認。新3指摘、旧5指摘、6行・11項目は○。[独立検収](QA-v8c.md)に全結果。実コンポーネント横縦それぞれ362F、30fps、12.066667秒。固定ソースSHA256: 0f2df22d1c5caafaec19e7da4bc877baadefc5d37f34a7b7190fce4b229c4f52。実効果板[横](horizontal-board-QA.png)・[縦](vertical-board-QA.png)の2行/順次800ms・保持1500msも検収。実際のゲーム全体、iPhone/Safari、音声、全敵は未確認。

[性能2回・前候補2回の全表](PERF.md)。最終版のp95・最大・平均は2回ともd08以下、逆順2回目は中央値だけ3.9ms高い。全指標で軽いと断定しない。計測はモノリス・CPU4倍・同じ条件、filter0。

窓口がこの版を正式合格とするまで残りの動画は作らず待機。main・PR・公開・保存・ランキング・他組・共通部品は変更しない。
