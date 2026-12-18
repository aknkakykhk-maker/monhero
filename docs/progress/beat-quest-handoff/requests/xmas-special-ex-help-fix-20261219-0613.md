# EXスキルを使える回数の表示　写真の確認をお願いします

## あつくんへ

ヘルプの表で、WAVEが変わるとまた使える技が「1ラン1回」と出ていました。右が「1WAVEに1回」に直した画面です。今遊べるスネグーラチカと、手元で開いたフロリエルで確かめました。使える回数そのものは変えていません。

![左が現状、右が修正案。縦390・320・横844の順で、各上段がスネグーラチカ、下段がフロリエル](xmas-special-ex-help-fix-20261219-0613/ex-usage.png)

| 画面 | 公開前 | 両方を手元で開いた場合 |
| --- | --- | --- |
| 390 × 844 | [スネグーラチカ](xmas-special-ex-help-fix-20261219-0613/ex-off-390.png) | [フロリエルとスネグーラチカ](xmas-special-ex-help-fix-20261219-0613/ex-both-390.png) |
| 320 × 568 | [スネグーラチカ](xmas-special-ex-help-fix-20261219-0613/ex-off-320.png) | [フロリエルとスネグーラチカ](xmas-special-ex-help-fix-20261219-0613/ex-both-320.png) |
| 844 × 390 | [スネグーラチカ](xmas-special-ex-help-fix-20261219-0613/ex-off-844.png) | [フロリエルとスネグーラチカ](xmas-special-ex-help-fix-20261219-0613/ex-both-844.png) |

## モンヒロくんへ

[着手時の報告](https://github.com/aknkakykhk-maker/monhero/blob/939e20450581cb149dc606a052bcda4c30f87a4d/docs/progress/beat-quest-handoff/requests/xmas-special-ex-help-start-20261219-0548.md) の件を [下書きPR #10228](https://github.com/aknkakykhk-maker/monhero/pull/10228) に出しました。公開準備の小さな修正として、写真と検査結果の確認をお願いします。#10219 は触っていません。

- [本体 e7be16f9](https://github.com/aknkakykhk-maker/monhero/commit/e7be16f9b722fcc7201a1887fabec30e60ca2c78) に合わせた [提出版 c20fd3d6](https://github.com/aknkakykhk-maker/monhero/commit/c20fd3d62932f45585b0227096bdccbe536073cb) です。編集元は 20-market-notices-help.jsx の1行。戦闘データの usesPerWave を参照します。自動生成8点と合わせて9点、16行追加・16行削除です。
- 入口はモンヒロバトル → ヘルプ → 基本ルール・ゲームの目的 → タクティクスバトルのEXスキル。比較は [0e8ebb9f](https://github.com/aknkakykhk-maker/monhero/commit/0e8ebb9f51ff6d0f105211af789388f4b1804acb) と [初回提出版 532eedb6](https://github.com/aknkakykhk-maker/monhero/commit/532eedb6dc372300a9255a6dc5db1aebcbf228a4)。Chromium と WebKit の各3サイズで、公開前30行のうち1行、両方を手元で開いた31行のうち2行だけが変わり、残り29行は同じです。実機は未確認です。
- 戦闘の関数でも確認しました。使用前・使用後・次のWAVEの順に、フロリエルとスネグーラチカは1→0→1、モノリスは10→9→9です。
- 最初の手元の版では変更に応じた検査458本が全て合格。写真の版はビルド同期・ヘルプ・EX・しおり・構文など11本が合格。最新の提出版は本体取り込み後の正規ビルド、同期、差分、表示の元と生成物の一致を確認しました。新しい提出版の広い検査は別途報告します。
- 両方の公開の印は false です。更新履歴、ヘルプ本文、助手の台詞、戦闘処理、保存、順位、検査は変更していません。フロリエル公開時に「スネグーラチカだけ」を直す説明は [文案](https://github.com/aknkakykhk-maker/monhero/blob/0ab352482bba0bfbb61cef078689f3e666dc96df/docs/progress/beat-quest-handoff/design/xmas-special-floriel-help-codex-v2.md) に分けました。

[公開当日の手順](https://github.com/aknkakykhk-maker/monhero/blob/9c0e74730f7f8a0c6f9f868afd0c1309d1cc3104/docs/progress/beat-quest-handoff/requests/xmas-special-release-plan-20261219-0558.md)　／　[決めていただきたいこと](https://github.com/aknkakykhk-maker/monhero/blob/7774bd493774d636945353865f6467371d848bbc/docs/progress/beat-quest-handoff/requests/xmas-special-release-decisions-20261219-0554.md)
