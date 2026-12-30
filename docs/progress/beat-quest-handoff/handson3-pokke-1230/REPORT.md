# 武器・強化の「やってみる」第3便（2026-12-30）

- [下書きPR #11318](https://github.com/aknkakykhk-maker/monhero/pull/11318) ／ 先端 `fee39c8bf574dd62ba30500907ca1298a0ceb36f`、基点 main `6da6d4ea7c9aff084ad56955485a8b57ac66a266`。
- ローカル確定 `6f73e40d553ad35b2dccb8f65aa97cc02720f93c` とGitツリー `fa0e8f1001c0bf81a6f8aa559b169c6b83fc97da` 完全一致。7ファイルのみ。旧枝、武器/技本体、保存・報酬・費用・ランキングは変更なし。
- 実装、独立監査、実操作動画を3担当で分離。窓口の前回修正を最初から守り、監査後に2行表示、周回かけら合算、実際のおすすめ、2話からの入口、作業中の案内非表示を調整。現行mainにない武器技部品名を参照しない。

## 動画（同一最終Gitツリー）

| | 縦390×664 | 横844×390 |
|---|---|---|
| 武器 | [20.5秒](weapon-390x664.mp4) ／ [写真](weapon-390x664-contact.jpg) | [22.5秒](weapon-844x390.mp4) ／ [写真](weapon-844x390-contact.jpg) |
| 強化 | [成功24.7秒](upgrade-390x664.mp4) ／ [写真](upgrade-390x664-contact.jpg) | [失敗29.2秒](upgrade-844x390.mp4) ／ [写真](upgrade-844x390-contact.jpg) |

[出た段の順・実画面の全文・実測値・各JSON](MEDIA-REPORT.md)。全4本を最終ローカルソースで再録画。H264・24fps・無音、全フレームデコード成功と寸法・SHA256を統括者も確認。実iPhoneについては未確認、実操作はChromium隔離データのみ。

- 武器：2本目を空き枠に装備、実名「桜もちの宴」、選べる技＋1。数・名前は現行画面の値。既に選択されているものを押し直さない。弱くなる候補は出さない、戻し方1行。所持2本・かけら78・経験値不変。
- 強化：縦は消費2、かけら78→76、+0→+1、攻撃+0%→+2%。横は自然抽選で実際の失敗、消費20、78→58、武器+9のまま。2行の失敗表示と次の段の実数、押す前の費用と不可逆の説明あり。博士の作業中それぞれ8観測で枠なし、横矢印非表示。完了印・入口復帰まで。

## 独立点検

[AUDIT.md](AUDIT.md)。現行2話後320の本物のおすすめ武器23/23、あとで→再読込→再開18/18、横の失敗52/52（農場かけらのみ12→0、+5不変、作業中26観測案内なし）。[失敗](6f-fail-done-upgrade-result.png)・[実残量](6f-fail-done-upgrade-shards-result.png)、[第2話](6f-ep2-long-weapon-result.png)。縦横回転30項目は937130で合格、最終変更は実作業絵検出追加だけ。

## 新武器との統合（隔離のみ）

#11315 `76747fe4` と最終6f73を一時結合、現行の別枝へは入れていない。独立36/36：通常新規＋1、伝説新規＋2の[1つ目](6f-double-weapon-result.png)・[2つ目](6f-double-weapon-name2-result.png)、戦闘の4枠は4のまま、同名候補は二重に数えない。実際の候補と選択済み枠を区別。統合mainで窓口が再確認。新武器側の変更は一切同梱しない。

## 指定8本の手元検査（個別に実行・12分36秒）

| 検査 | 結果 |
|---|---|
| undefined-reference-check | 合格 2件（最終再検査も合格） |
| viewport-height-check | 合格 13件 |
| mode/beat-quest-handson-check | 合格 10件（最終再検査も合格、既存6件維持） |
| mode/beat-quest-howto-check | **35/36、320×568で属性見本の絵が切れる1件NG**。前回手元ログと同じ文、該当属性絵は変更していない。前回正式CIは通過、今回の正式CI待ち。検査を消したり緩めたりしていない。 |
| mode/beat-quest-ep1-flow-check | 22件すべて合格 |
| mode/beat-quest-orient-check --part tate | 初回時間切れ（125秒、browserContext.close）、単独再試行 **72件合格** |
| mode/beat-quest-orient-check --part yoko | 70件合格 |
| mode/beat-quest-orient-check --part rot | 88件合格 |

[正式CI52752789189](https://github.com/aknkakykhk-maker/monhero/actions/runs/52752789189) 待ち。未確認の実機・正式検査・統合main確認は別に扱う。窓口が点検・マージ・公開。次の2案内（もう一度戦う、週替わりの相手）とデータ切替は未着手。
