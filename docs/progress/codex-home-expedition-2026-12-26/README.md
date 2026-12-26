# ホームの「遠征」　3案から選ぶ

**おすすめは案3の方位磁針です。** 赤い針で旅、金貨でごほうびを表しました。数字の位置が決まっているので、ひと目で何周たまったか分かります。

- **案1　旅の道**　遠征で最初に通る門と赤い旗。旅に出る楽しさを前に出しました。
- **案2　旅かばん**　ミッションやギフトと同じ金の台座と赤茶の石枠。受け取れる物の仲間だと伝わります。
- **案3　方位磁針**　深緑の石に金の縁。1,000周から数字の背景だけ金色に変わります。点滅はありません。

絵と数字のどちらを押しても、これまでと同じ遠征が開きます。**ホームに置くのはどの案がよいですか？**

![今と3案を3,260周で比較](compare.webp)

## ホーム全体

| 画面 | 今 | 案1 | 案2 | 案3 |
| --- | --- | --- | --- | --- |
| 390×844 | [今](shots/before-390x844.webp) | [道](shots/road-390x844.webp) | [かばん](shots/bag-390x844.webp) | [方位磁針](shots/compass-390x844.webp) |
| 320×568 | [今](shots/before-320x568.webp) | [道](shots/road-320x568.webp) | [かばん](shots/bag-320x568.webp) | [方位磁針](shots/compass-320x568.webp) |
| 844×390 | [今](shots/before-844x390.webp) | [道](shots/road-844x390.webp) | [かばん](shots/bag-844x390.webp) | [方位磁針](shots/compass-844x390.webp) |
| 1000×1240 | [今](shots/before-1000x1240.webp) | [道](shots/road-1000x1240.webp) | [かばん](shots/bag-1000x1240.webp) | [方位磁針](shots/compass-1000x1240.webp) |

![方位磁針を置いたホーム](shots/compass-390x844.webp)

## たまり具合の見え方

![未開始、NEW、0周、36周、3,260周、88,888周、NEWと5桁の併記](states.webp)

「始める」は速さが決まる前の入口です。NEW は案内の印なので、周回数と一緒に出ることもあります。0周は白、1周からは黄、1,000周からは金の帯に濃い数字。5桁まで区切り付きの実数、10万周以上は「万」などの短い表示です。読み上げには実数が残ります。

[案3から開いた受け取り画面（3,260周ぶん）](receipt.webp)

## 枝での試し方

1. 作業枝で `node tools/build.js` を実行し、手元でリポジトリを配信。外部への接続を止めたテスト用ブラウザで `/monster-hero/index.html` を開きます。
2. 初期設定を終えたホームで案3を押すと、開始前は遠征の案内、出発後は受け取り画面が開きます。
3. 助手のコメントを開閉したり端末の向きを変えたりして、入口と吹き出しの距離を確認できます。

写真は CSS ピクセル表記で、撮影倍率は2倍です。「今」は main の `c07b11b38` をビルドした画面。案1・2は撮影中だけ絵と枠を差し替えた見本、案3はゲーム内の表示です。クリスマス開催中に助手の台詞を出した状態でそろえました。変更前の320×568と844×390では、台詞やレイドで場所が埋まり遠征が隠れています。案3では台詞の開閉時にも空きを確かめます。

## 絵と実装

| 絵 | 透明PNG 1024×1024 | 透明WebP 128×128 |
| --- | --- | --- |
| 旅の道 | [原本](../../../tools/art-sources/home-expedition/received/road.png) | [7,962 B](../../../tools/art-sources/home-expedition/webp/road.webp) |
| 旅かばん | [原本](../../../tools/art-sources/home-expedition/received/bag.png) | [8,250 B](../../../tools/art-sources/home-expedition/webp/bag.webp) |
| 方位磁針 | [原本](../../../tools/art-sources/home-expedition/received/compass.png) | [7,586 B](../../../monster-hero/images/home-expedition/compass.webp) |

ホームの絵を参考に3点を新規作成。文字はゲーム側で描画。ゲームに加えた絵は方位磁針1枚で、枠には既存の石の質感を使いました。入口は96×44px。常時アニメーションはなく、動きを減らす設定では押したときの沈み込みも止まります。

- `60-app.jsx` と `69-screen-home.jsx` で絵、名前、周回数、NEW を表示。
- `69-home-talk.jsx` で縦画面の入口を空け、`45-quick-anywhere-float.jsx` で横画面のレイドと重なる場合に別の空きを確認。
- 遠征の加算、受け取り、保存キー、公開設定に変更はありません。生成物はコミット対象外です。

## 確認したこと

- 基準は着手時の [main の c07b11b38](https://github.com/aknkakykhk-maker/monhero/commit/c07b11b3834eca82080c9da1db9f8aed7ff2425f)。Chromium の外部通信を止め、手元のサーバーとテスト用の保存データで確認しました。ランキング関係の検査は模擬応答を使い、本番への書き込みはありません。
- 4サイズで案3の押せる範囲は96×44px。ボタンの中央を押せて、他の操作や助手の吹き出しと重ならないことを測りました。320×568では「動きを減らす」も確認。320×568と844×390で助手の台詞を開閉し、3,260周と88,888周のデータで受け取り画面への移動を確認しました。
- `node tools/build.js`、`node tools/build.js --check`、`node tools/run/expedition-core-check.js` は通過。追加の `node tools/run/expedition-core-check.js --browser` も58項目すべて通過しました。ブラウザでの加算、連打しても1回だけ受け取れること、保存失敗時に残高が減らないことを含みます。原本3点とWebP3点の寸法と透過、ホーム全体の写真16枚の寸法、資料内の画像リンクを確認しました。
- 指定名の検査はこの版では `tools/browser/` 内にないため、実体の `node tools/home-layout-check.js` を実行。155項目が通り、768×1024、1024×768、690×700で「バトル」「サクセス」の文字が札の下端を越える判定が3件ありました。新ホーム用の `tools/ui/home-refresh-layout-check.js` でも同じ3件です。
  同じ測り方で変更前と案3を比較しました。上記3サイズと1000×1240で、文字範囲の下端はどちらの版も「バトル」が約1.58px、「サクセス」が約1.84pxだけボタンの下に出ています。検査の許容値は1pxです。遠征以外の題字と検査は変更していません。
- `node tools/run-checks.js --changed --fresh` は手元494本中、488本通過、5本NG、1本時間切れでした。資料をそろえた後の `--changed --plan` で増えた `boot/debug-menu-layout-check.js` も個別に実行して通過しました。GitHubのCIに回る132本の一括実行はしていません。

| 一括検査で残った6本 | 再確認の結果 |
| --- | --- |
| `audio/ui-se-kind-check.js` | 外部通信遮断でTone.jsを読めず失敗。ゲーム指定の14.8.49を手元に用意し、ゲームに記載の完全性検証値と一致することを確かめてから、ブラウザの通信を止めたままローカルで読み込むと全項目通過。 |
| `ui/rhythm-multi-play-guard-check.js` | 一括実行で600秒の時間切れ。画面を順に開くと8条件すべて通過。 |
| `ui/home-refresh-layout-check.js` | 上記の題字3件が未通過。 |
| `mode/rhythm-notch-screens-check.js` | 曲選びでジャケットを開けず失敗。画面を順に開く再検査ですべて通過。 |
| `ui/rhythm-multi-refresh-result-check.js` | 回転表示と横向きで、結果の「FULL COMBO」と名前が重なるなど4件が未通過。CIで使う版のChromiumと日本語フォントでも再現。 |
| `boot/asset-storage-check.js` | 並列実行で再生時間と音源の取得時間が基準を超過。他のブラウザを閉じた後、同じ検査を単独で実行して36項目すべて通過。 |

## 引き継ぎ用

```text
■窓口への引き継ぎ
枝　claude/codex-home-expedition-20261226（main未反映・PRなし）
実装と絵　https://github.com/aknkakykhk-maker/monhero/commit/d49367c80a52136e41ac301583c0d85e2ccc4c63
写真のコミット　https://github.com/aknkakykhk-maker/monhero/commit/dfe9911ae40f9bbae511f52bdf8811b3bd37b451
写真と説明　https://github.com/aknkakykhk-maker/monhero/tree/claude/codex-home-expedition-20261226/docs/progress/codex-home-expedition-2026-12-26
比較はcompare.webp、状態別はstates.webp、ホーム全体4サイズ×4種はshots/、受け取り画面はreceipt.webp。
社長に選んでほしいこと　案1「旅の道」、案2「旅かばん」、案3「方位磁針」のどれをホームに置くか。旅とごほうびがひと目で伝わる案3がおすすめです。
動く見本は案3。1,000周から数字の背景だけ金色にしました。案1・2は写真での見本です。加算・受け取り・保存キーは変更していません。
検査　ビルドと遠征専用58項目は通過。外部通信を切ったChromiumで4サイズ、NEWと5桁の併記、受け取り画面への移動を確認しました。
変更分の一括検査は494本中488本通過、5本NG、1本時間切れ。個別に再検査し、4本は通過しました（ボタン音は照合済みのTone.jsを手元から読み込み）。
未通過　ホーム配置は155項目通過、3件NG。タブレット縦横と折りたたみ画面で「バトル」「サクセス」の題字が枠を越えます。変更前のmainでも同じでした。リズムゲームの結果画面も「FULL COMBO」と名前の重なりなど4件NGです。
未確認　iPhone・Android実機、GitHubのCI、本番環境。本番データやランキングへの書き込みはありません。
```
