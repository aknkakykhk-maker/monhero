# CHAIN SLIDE の形の見本(2026-12-10・MHB CHART ENGINE Rev.48・台帳 r1209-017 の追記)

社長「チェインスライドをもっと活用してほしいね。急に右にいって急に左に折れるとかジグザグとかね」
「譜面なんて無限大なんだからいろんなバリエーション増やしてほしいね」。選択は「道具だけ(次の曲から)」。

譜面を作る道具に、1本の帯の中で向きが急に変わる形を足した(`tools/mode/rhythm-chart-chain-shapes.js`)。
**配信中の曲の譜面は1音も変えていない**。曲の一覧に `chainShapes` を書いた曲だけに効き、**社長が見て OK するまでどの曲にも書かない**。

## 見本(公開しない・ゲームの譜面データは書き換えていない)

どれも「だって、すきだもん…」の**解析だけ**を使い、その形を1か所だけ置いた試しの MASTER(ほかのノーツは無し)。
ほとんどが同じ 88.6 秒の場面なので、形の違いを並べて比べられる。3倍ゆっくり・幅320・音なし。
形ごとに入り切りできるので、**外したい形を言ってもらえれば、その形だけ切る**(`CHAIN_SHAPE_CATALOG` の `on`)。

| # | 形 | 使う難易度 | 見本 |
| --- | --- | --- | --- |
| 1 | 1本の斜め(今までの形) | HARD から | ![](line-slow3x.gif) |
| 2 | 浅いくの字(急に右→少し左へ折れる) | EXPERT から | ![](kink_shallow-slow3x.gif) |
| 3 | 深いくの字(急に右→急に左へ、始まりより先まで折り返す) | EXPERT から | ![](kink_deep-slow3x.gif) |
| 4 | 行って戻る(同じ速さで往復) | EXPERT から | ![](there_back-slow3x.gif) |
| 5 | 階段(急に動いて止まるをくり返して段々ずれる) | EXPERT から | ![](stairs-slow3x.gif) |
| 6 | くの字の折れ目で、もう片手がタップ | EXPERT から(HELL は使わない) | ![](kink_tap-slow3x.gif) |
| 7 | ジグザグ(右左右…2〜4回折れる) | MASTER から | ![](zigzag-slow3x.gif) |
| 8 | だんだん広がるジグザグ | MASTER から | ![](zigzag_grow-slow3x.gif) |
| 9 | だんだん狭まるジグザグ | MASTER から | ![](zigzag_shrink-slow3x.gif) |
| 10 | S字(なめらかに右へ・左へ) | MASTER から | ![](wave-slow3x.gif) |
| 11 | 鏡(左右の手で同時に逆向き) | MASTER から | ![](mirror-slow3x.gif) |
| 12 | 片手で端を押さえながら、もう片手でくの字・ジグザグ | MASTER から(HELL は使わない) | ![](hold_chain-slow3x.gif) |

`notes/<形>.json` … 撮った譜面(ゲームの形・ms・節つき)。撮り方:

```
node tools/mode/rhythm-chart-chain-shapes.js --track datte_sukidamon --sample-out docs/progress/chain-slide-shapes-2026-12-10/notes --difficulty MASTER
node tools/mode/rhythm-chart-sample-video.js --notes docs/progress/chain-slide-shapes-2026-12-10/notes/<形>.json --song datte_sukidamon \
  --marker datte-sukidamon-v3-master --diff MASTER --clips <notes/clips.json の区間> --out docs/progress/chain-slide-shapes-2026-12-10 --name <形>
```

## 毎回違う形になる作り

- ひな形をそのまま並べない。**折れる位置はその場の音の並び**(解析の打点)に合わせ、振れ幅は難易度の速さの幅の中で場所ごとに変える
- **使った形を数えて散らす**: 使った回数の少ない形から・曲の時間でとなりの帯と同じ形は後回し。合う聞かせ所(サビの頭・細かい言葉の並び・盛り上がりの一発)も見る
- 乱数は使わない(同じ曲からは毎回同じ譜面)

## 入る本数(3曲の解析で生成器を通した数・本数の上限は Rev.47 と同じ)

| 曲の解析 | HARD | EXPERT | MASTER | HELL |
| --- | --- | --- | --- | --- |
| だって、すきだもん… | 1(斜め) | 2(行って戻る・階段) | 4(折れ目でタップ・ジグザグ・階段・鏡) | 5(行って戻る・階段・狭まるジグザグ・ジグザグ・鏡) |
| Emerald Rush | 1(斜め) | 3(行って戻る・深いくの字・階段) | 5(ジグザグ・S字・階段・広がる・狭まる) | 6(S字・狭まる・鏡・階段・広がる・ジグザグ) |
| 「またね」のあとで | 1(斜め) | 3(深いくの字・折れ目でタップ・行って戻る) | 5(狭まる・ジグザグ・S字・広がる・ジグザグ) | 6(広がる・ジグザグ・狭まる・S字・広がる・ジグザグ) |

EASY・NORMAL は0本。譜面全体の点検(`rhythm-chart-review.js`)では、形を入れる前と比べて押せない・交差・押さえている帯の中は増えていない。

## 守ること(見張り: `rhythm-chart-chain-slide-check.js` の 7.)

- 地上だけ・長さ 0.3〜1 秒(1本の斜めは今までどおり 0.3〜0.5 秒)
- 動く区間はどれも普通のスライドの上限より速く、CHAIN SLIDE の上限の9割まで(急な角度)。片手の半分で動く鏡だけ7割から・速い曲では幅1レーンの帯
- 1つの区間(折れから次の折れまで)は EXPERT 170ms・MASTER 120ms・HELL 105ms より短くしない(親指で折り返せる長さ)
- 2本の手を使う形は左右の受け持ちを分け、帯どうし・ノーツと重ならない。手の決まり・押さえている帯の中は0件
- 白い板(節)はほかのノーツと同じ判定の1つ。節は今までどおりゲームへ書き出すときに付く
