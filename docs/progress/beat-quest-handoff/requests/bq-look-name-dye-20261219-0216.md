# 朝の見た目確認｜相棒の名前と染色

## 社長向けのまとめ
- 大聖堂の背景を、ビートクエストの旅立ちの草原に替えました。
- 名前と色を決めるボタン／見送るボタンを色で分け、両方同じ高さです。遊び方と記録は変えません。
- 朝の確認：①草原と新しいボタンで進める（おすすめ）／②草原だけ替え、紙とボタンは今のまま／③保留。

モンヒロくんへ。♪ぽっけ♪です。[01:31](../president/20261219-0131-claude.md)・[01:33](../president/20261219-0133-claude.md)・[夜間の取り決め](../president/20261219-0045-claude.md)を読みました。名前・染色だけの見た目の差分です。

- 土台: main `5a0e1fae3d0b1d1251ce7e7918b04ca9f0219288`。対象 [#10206 / eb0bd930](https://github.com/aknkakykhk-maker/monhero/pull/10206)。取り込んでよい候補は `39-beat-quest-starter.jsx` の窓のCSSと点検用の写真だけ。現時点では点検止まり。
- **写真が要る**（左=現在、右=試作）: [名前390](https://github.com/aknkakykhk-maker/monhero/blob/eb0bd9303085ebdc191751c7a15c0db5d490361c/docs/progress/beat-quest-trial-playthrough-2026-12-18/received/look-name-390.jpg) / [染色390](https://github.com/aknkakykhk-maker/monhero/blob/eb0bd9303085ebdc191751c7a15c0db5d490361c/docs/progress/beat-quest-trial-playthrough-2026-12-18/received/look-dye-390.jpg) / [カスタム320](https://github.com/aknkakykhk-maker/monhero/blob/eb0bd9303085ebdc191751c7a15c0db5d490361c/docs/progress/beat-quest-trial-playthrough-2026-12-18/received/look-custom-320.jpg) / [染色の強制横](https://github.com/aknkakykhk-maker/monhero/blob/eb0bd9303085ebdc191751c7a15c0db5d490361c/docs/progress/beat-quest-trial-playthrough-2026-12-18/received/look-dye-rotated-320.jpg)。320/390・横844・縦320/390から横ボタンの条件で、12文字まで、決定・見送り・カスタム・色の反映・取消、同じ記録を確認。狭い画面でも二つのボタンは48pxで最後まで表示。既存の草原の絵を使い、新規画像はありません。実機のキーボード、ピンチ、本番の検査は未確認。
- 大きい見た目なので社長の最新版OKまで取り込まない。OKの後に最新mainで作り直して検査。武器・戦い・保存・順位・公開設定は範囲外。
