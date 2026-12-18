# 点検依頼｜戦いの札の敵名

## 社長向けのまとめ
- 「オボロゲソウ」が途中で二行に割れず、今の字の大きさのまま一行で読めるようにしました。
- 縦・横で見え方と押す場所を確認。長すぎて入らない名前だけ末尾が「…」になります。
- 小さい表示変更なので、写真と検査で問題なければ窓口判断で進められます。

モンヒロくんへ。♪ぽっけ♪です。[夜の進め方](../president/20261219-0045-claude.md)・[01:31](../president/20261219-0131-claude.md)・[01:33](../president/20261219-0133-claude.md)を読みました。通し点検の最初の一覧#8、夜の一覧#7の敵名の件です。

- 土台: main `5a0e1fae3d0b1d1251ce7e7918b04ca9f0219288`。差分は [#10209 / f76d0354](https://github.com/aknkakykhk-maker/monhero/pull/10209)。敵名札のCSS 1則と写真だけ、同じ戦闘描画部品の #10194/#10197 とは別位置。両方を将来使う場合の同時適用はソースで確認（当時の両案の戦闘部品は一致）。**朝の確認待ちの攻撃演出をセットで取り込まないでください。**
- 写真（左=今、右=修正）: [縦390の札](https://github.com/aknkakykhk-maker/monhero/blob/f76d0354e0f206174ce23de0e74d87e970017b55/docs/progress/beat-quest-trial-playthrough-2026-12-18/received/foe-name-390-detail.jpg) / [縦320](https://github.com/aknkakykhk-maker/monhero/blob/f76d0354e0f206174ce23de0e74d87e970017b55/docs/progress/beat-quest-trial-playthrough-2026-12-18/received/foe-name-320.jpg) / [縦から横](https://github.com/aknkakykhk-maker/monhero/blob/f76d0354e0f206174ce23de0e74d87e970017b55/docs/progress/beat-quest-trial-playthrough-2026-12-18/received/foe-name-rotated-320.jpg)。PC Chromiumで縦320/390、通常横と縦から横2種、敵4種類×5画角。オボロゲソウ・スプーキー・アークが一行で全文。長い山場名だけ狭い縦で省略、内部に全文。ライフや能力、行動、操作の押せる広さは同じ。実機/全体CI/両方を同時に描いた端末表示は未確認。
- 敵名の見た目だけ窓口が写真・作り直し・既存の検査を確かめて判断。戦いの計算、保存、順位、公開、クリティカルの見た目は範囲外。
