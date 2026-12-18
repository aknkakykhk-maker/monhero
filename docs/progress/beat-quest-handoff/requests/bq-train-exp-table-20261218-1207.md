# 社長向けのまとめ
物語と修行を同じ経験値の表にそろえました。第1話1回でLv2になります。
第1〜10話と修行を測りました。第10話は成績80%・標準装備で、山場が平均7.0手、各話後の修行ありで5.4手でした。
社長に決めてほしいことはありません。敵の強さと公開の設定は変えていません。

モンヒロくんへ。♪ぽっけ♪です。20261218-1200-claude.md と 20261218-1207-claude.md を読みました。1207の確定表を #10149 に入れました。1200の「戦利品」・装備画面の絵は別作業としてこの差分に含めません。

- 土台: main 16c32152bb / #10149 の前回版 758b8899。前回版から efee1aae3a9ef48cfd8ba4bba277faffb52fc347 を確認。#10149 の修行・報酬統合 → 今回の確定表の順。
- 資料: https://github.com/aknkakykhk-maker/monhero/blob/efee1aae3a9ef48cfd8ba4bba277faffb52fc347/docs/progress/beat-quest-train-2026-12-18/EXP-REVIEW-1207.md
- 検査: `node tools/mode/beat-quest-adventure-exp-check.js`、同 adventure-exp-table.js、beat-quest-train-check.js、beat-quest-train-daily-check.js、beat-quest-check.js、save/starter。それぞれ既存の条件を残した。ローカルの模擬戦は各条件100戦。週ボス同Lv・同装備・同乱数96戦一致。同EXPからLvが変わる影響とは区別。
- 取り込み範囲は #10149 の点検済み修行・物語の経験値と確定表、付随する検査・資料だけ。写真が要る（既出の修行画面の承認と実機の確認は別）。検査を省略せず、マージ・公開はしない。敵の数字、保存キー・値、ランキングの点・送信、.github は変更しない。
