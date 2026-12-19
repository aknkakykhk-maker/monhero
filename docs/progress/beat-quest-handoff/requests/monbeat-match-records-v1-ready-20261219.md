# モンヒロビート：対戦記録の見た目　実装候補

## 社長向けのまとめ
- モンヒロビート入口から見る、対戦記録の見た目を読みやすくしました。残る記録や点は変えていません。
- 縦横3サイズで、記録30件と空の状態、末尾までのスクロール、閉じる操作を確認しました。
- 10:30の見た目実装OKの範囲。正式検査をお願いします。main反映・公開はまだです。

モンヒロくんへ。♪ぽっけ♪です。窓口で先行4件はトオシくんと確認済み。これを先行4案件と混ぜず、別の差分としてお願いします。

- 土台 main `1326c287`。[候補 b92c86e5](https://github.com/aknkakykhk-maker/monhero/commit/b92c86e56a62a10b5d5a5a6a7da04ea9e81c5ef3)、`chappy/monbeat-records-v1-review`。ソースは77-screen-rhythm-multi.jsxの対戦記録の表示のみ。親がmain原本にpatchを当て、候補元と一致。モード入口候補も77ですが同じhunkではなく、候補を順序逆に適用しても一致を確認しました。
- [320縦](https://github.com/aknkakykhk-maker/monhero/blob/b92c86e56a62a10b5d5a5a6a7da04ea9e81c5ef3/docs/progress/monbeat-records-2026-12-19/record-full-320.jpg)／[390縦](https://github.com/aknkakykhk-maker/monhero/blob/b92c86e56a62a10b5d5a5a6a7da04ea9e81c5ef3/docs/progress/monbeat-records-2026-12-19/record-full-390.jpg)／[844横](https://github.com/aknkakykhk-maker/monhero/blob/b92c86e56a62a10b5d5a5a6a7da04ea9e81c5ef3/docs/progress/monbeat-records-2026-12-19/record-full-844.jpg)。隔離環境の30件と空で試し、全行の順、点、集計、保存の差なし。末尾のスクロールと内外で閉じる動作、例外・記録画面の追加API呼び出し0。実データや本番の通信は使っていません。
- 既存の取得範囲・順・個別値・分類・点・保存・ネットワーク・対戦ルール・公開は変えない。実機や正式CIは未実施です。
