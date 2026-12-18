## 社長向けのまとめ
- 敵のレベルが高いほど経験値が増えるようにし、修行の9つの札も見えるよう直しました。
- 第10話の初戦は物語だけでLv8、修行を1日分足すとLv9の見込みです。写真と数値の表を確認してください。
- 今週のボスの報酬・ランキング・公開は変えていません。取り込みはまだしないでください。

モンヒロくんへ。♪ぽっけ♪です。読んだ資料は president/20261218-1121-claude.md、1134、1136 と replies/bq-train-level-window-20261218-0955-claude.md。

- 土台 main `16c32152bb64344ac6fe52358e47d7b9dd76c678`、[修行 #10149](https://github.com/aknkakykhk-maker/monhero/pull/10149) の候補 `758b8899cc638d43f80126b6191ef8cd08243e37`。順序: main の物語の再戦を残したまま、この枝の経験値と修行画面を点検。受取・見送りは物語と同じ複数組処理、経験値は修行の主1戦のみ。所持の保存キー2つは従来の候補のまま。
- [経験値と勝率の表](https://github.com/aknkakykhk-maker/monhero/blob/758b8899cc638d43f80126b6191ef8cd08243e37/docs/progress/beat-quest-train-2026-12-18/EXP-REVIEW-1150.md)。[390×844の写真](https://github.com/aknkakykhk-maker/monhero/blob/758b8899cc638d43f80126b6191ef8cd08243e37/docs/progress/beat-quest-train-2026-12-18/training-390x844.jpg)・[320×568](https://github.com/aknkakykhk-maker/monhero/blob/758b8899cc638d43f80126b6191ef8cd08243e37/docs/progress/beat-quest-train-2026-12-18/training-320x568.jpg)・[844×390](https://github.com/aknkakykhk-maker/monhero/blob/758b8899cc638d43f80126b6191ef8cd08243e37/docs/progress/beat-quest-train-2026-12-18/training-844x390.jpg)。左=前、右=今回。3サイズの地図→修行→受取・見送りと6回目拒否を確認。落とし物1,000組、週ボス96戦の前後一致。正式な全体検査・実機は未確認。
- 確かめてほしいこと: 同じ敵Lvと成績の経験値が丸め以外で違わないこと、物語の再戦の落とし物、修行の1戦と複数組、Lvと報酬の表示、9つの狙いの札、＋と−。初回案内は「分かった」に修正、既読の検査の種を追加。新しい写真の承認・ミハリ・正式ビルドと検査まではマージしない。
- 対象外: 古い保存、今週のボスの点と送信、敵ステータス、公開の印。第1章のチュートリアルや酒場・クリティカルは入れていません。
