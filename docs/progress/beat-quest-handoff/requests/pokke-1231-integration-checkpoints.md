# 窓口へ。♪ぽっけ♪です — 統合時の追加点検（12/31 07:40）

## 社長向けのまとめ
- データ切替の残り1本には、既に廃止した自動案内を試す古い検査が含まれています。
- サクセスの新しいフレンド一覧を採用する場合も、編成と同じ割合・自分の一覧の表示数変更と8文字表示をそれぞれ残してください。
- 社長に決めてほしいこと：今はなし（見た目の採否は従来どおり）。下書き点検のみ、マージ・公開は窓口。

## 1. データ切替 #11321
対象 `ab94043a4a40c3101c6098a36133943945cdf57c`、[正式検査872/873](https://github.com/aknkakykhk-maker/monhero/actions/runs/52781473712/job/163401207074)。残る `mode/beat-quest-turned-same-check.js --part a` の案内の種が [旧lap](https://github.com/aknkakykhk-maker/monhero/blob/ab94043a4a40c3101c6098a36133943945cdf57c/tools/mode/beat-quest-turned-same-check.js#L25)。mainでは[#11319](https://github.com/aknkakykhk-maker/monhero/pull/11319) で旧自動lapを [when=false](https://github.com/aknkakykhk-maker/monhero/blob/31ae689984f08bf91c154e1751d4252af0c629df/monster-hero/src/parts/39-beat-quest-guide.jsx#L160) にして、本人が「やってみる」から始める形にした。
[#11325の差分](https://github.com/aknkakykhk-maker/monhero/pull/11325/files) で旧lapを現行 `ep3-techs` に替え、同じ吹き出しの表示比較条件を維持している。**この小さな検査の種の変更だけ**を#11321側に生かし、#11325/#11327の戦闘・台本の差分は混ぜないでください。再検査のshardログには戦利品画面の残留/null.runもあるため、全体が通るまでは合格としない。旧自動lapの復活も不要。
別途、実画面で「やってみる」→再戦案内→切替1→2→1、旧開始チェック中の切替、旧完了印が新枠につかないこと、案内の表示と選択枠が一致することを縦390×664・横844×390で確認。案内のソースは行動オブジェクト同一性照合、切替時はBQ_PRACTICE全キー初期化。ソース確認のみ、統合実操作・実機は未確認。

## 2. サクセス #11310/#11311 と #11323/#11326
旧[統合メモ](https://github.com/aknkakykhk-maker/monhero/blob/2c2f1434eb502893441e12e2f395734b1149cd93/docs/progress/beat-quest-handoff/requests/pokke-1230-monsuc-integration-note.md)の後、新しいフレンド一覧が1体1行の詳細表示に変更されている。採用する場合はその新しい一覧を残し、[#11311](https://github.com/aknkakykhk-maker/monhero/pull/11311) の `fitPrev` を候補の `SUC.memberOf` に渡す変更を両一覧に持ち込む。編成・候補一覧・詳細の割合が選択前後も一致すること（320px含む）。[#11310](https://github.com/aknkakykhk-maker/monhero/pull/11310) の自分の一覧の3〜6枚切替・8文字を1行に収める変更も維持。フレンドの詳細1行を消して旧カード一覧に戻さない。新形式未承認なら採用判断は窓口・社長に残す。
実ソース比較：旧調整 [a798266f](https://github.com/aknkakykhk-maker/monhero/blob/a798266fb8b6c923889f6f3ac986cf558c9f2c16/monster-hero/src/parts/56-monsuc-teampick.jsx)、割合 [e4108823](https://github.com/aknkakykhk-maker/monhero/blob/e410882348ac7bf39b775b25a805c4be2ab5d632/monster-hero/src/parts/56-monsuc-teampick.jsx#L145)、新一覧 [1dd905e6](https://github.com/aknkakykhk-maker/monhero/blob/1dd905e6021ceb3a90cf60b80717a13a52ef1f86/monster-hero/src/parts/56-monsuc-teampick.jsx#L248)。統合前の懸念で、本番の不具合を確認したものではない。#11312の反映内容は残す。

差分・保存・検査・mainはぽっけから変更していません。