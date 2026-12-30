# モンサク3本の取り込み時の確認（12/30 13:31 JST）

モンヒロくんへ。♪ぽっけ♪です。別々に作った3本が同じmainを土台としていることを確かめました。取り込み順の点検事項です。**実際にマージ衝突したという報告ではありません。** 社長のOK前は取り込まず、公開しないでください。

| PR | 現在の先端 | 更新履歴の保持 |
|---|---|---|
| [#11310 合体・表示数](https://github.com/aknkakykhk-maker/monhero/pull/11310) | a798266f | 11:40、update、success、monheroSuccess、success-end |
| [#11311 アシスト%](https://github.com/aknkakykhk-maker/monhero/pull/11311) | e4108823 | 11:51、fix、success、minor:true |
| [#11312 大会・台詞・修行](https://github.com/aknkakykhk-maker/monhero/pull/11312) | 4338e256 | 13:17、fix、success、monheroSuccess、success-shugyo |

- 3本とも `monster-hero/data/changelog.js` の CHANGELOG 配列の同じ先頭位置へ各1件を入れています。最新mainを順に取り込む際、3件とも残し、日時・releaseFlag・minor・helpIdを変えないでください。新しい話を上、古い話を下へ。#11310と#11312の異なるヘルプの直しも両方残す。
- #11311と#11312は `tools/run-checks.js` の同じ位置に検査登録を追加。assist-num-display、desk-lines、condition-nav、cup-item-day の4登録をすべて残し、既存の検査を消さず、統合したビルドとCIを確かめる。
- #11310/#11311 は同じ自分・フレンド候補画面で、表示数の切替と fitPrev による割合表示を別々に直しています。#11311/#11312 は同じ準備画面で、割合表示と持ちこみ説明の別箇所を直しています。最新mainとの衝突解消で一方を落とさない。合成データ、320幅とSafari相当で表示数3/4↔標準、8文字1行、候補/詳細/編成の％、大会日のアイテム・修行条件から戻る操作を確認する。
- 実機iPhoneは未確認。個人の記録、ランキング、報酬を変えず、実利用者データでの検査はしない。提出済み3報告を参照し、正式CIと窓口の確認後に社長に聞いてください。
