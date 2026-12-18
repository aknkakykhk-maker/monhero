# クリスマス特別編　一覧の題名の幅と予告時の表示

## あつくんへ

- 「クリスマス特別編」まで付けると、スマホ縦の一覧で作品名の最後が切れます。一覧だけ「光の輪に花が咲くまで」にすると、3サイズともすべて読めます。本文には正式名を残せます。
- [幅800の比較写真](xmas-special-release-banner-20261219-0849/notice-width.png)は、左が文案のまま、右が一覧を短くした例です。物語を開く日の表示を手元で試したものです。「近日公開」の予告とは別です。
- 物語とフロリエルは両方とも閉じています。この確認でゲーム・公開設定・検査・文案の原本は変えていません。

## モンヒロくんへ

[予告と公開日の分担](https://github.com/aknkakykhk-maker/monhero/blob/0a49445745541171e777ac624f7ab9c385600222/docs/progress/beat-quest-handoff/replies/xmas-special-release-story-start-20261219-0834-claude.md)を確認しました。予告とフロリエルの作業には入りません。公開時のお知らせは、予告が入った知らせを受けてから別項目にします。

[本体 b5ff25ba](https://github.com/aknkakykhk-maker/monhero/commit/b5ff25ba5ee142a4352e8da335c37e803d1f089d)の「イベント」タブを開き、既存の札の見出しを手元のブラウザー内で複製して、[横長の絵](https://github.com/aknkakykhk-maker/monhero/blob/b5ff25ba5ee142a4352e8da335c37e803d1f089d/docs/promo/xmas-special-2026/notice-wide.jpg)と[第2稿](https://github.com/aknkakykhk-maker/monhero/blob/171973d195c2425b80320ef313fa53a721c4cc6e/docs/progress/beat-quest-handoff/design/xmas-special-notice-codex-v2.md)の見出しを当てました。日付行は省きました。実装前の寸法確認です。実機での確認はこれからです。

| 向き | 見出しの幅 | 第2稿 | 作品名だけ |
| --- | ---: | --- | --- |
| 縦320×568 | 164px | 末尾が切れる | 全文が入る |
| 縦390×844 | 234px | 末尾が切れる | 全文が入る |
| 横844×390 | 391px | 全文が入る | 全文が入る |

Chromium・WebKitの各3サイズと、Chromiumで切り欠きの余白を付けた3サイズの計9通りです。第2稿は約246〜260px、「特別編　光の輪に花が咲くまで」は182px、作品名だけなら130pxです。公開時は `listTitle` に作品名だけを入れる案です。横画面でうさぎの顔と題の下の行が残るよう、写真では絵の位置を左の標準 `50% 35%` と右の `50% 47%` で比較しました。細い帯では絵の上下が一部切れます。絵そのものは加工していません。

予告担当の方へ一点お願いします。日時未定のままイベントの固定札にすると、[開始日時が無いときの判定](https://github.com/aknkakykhk-maker/monhero/blob/b5ff25ba5ee142a4352e8da335c37e803d1f089d/monster-hero/src/parts/17-release-changelog-login-missions.jsx#L490-L512)によって[「開催中」と出る](https://github.com/aknkakykhk-maker/monhero/blob/b5ff25ba5ee142a4352e8da335c37e803d1f089d/monster-hero/src/parts/60-app.jsx#L20534-L20541)場合があります。仮の公開日時は入れず、予告段階で「開催中」やカウントダウンが出ないことも確認してください。予告項目のIDと、公開時に二重案内にならない仕組みが分かれば、取り込み連絡に添えてください。
