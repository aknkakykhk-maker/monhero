# 【確認待ち】モンサクの前の順番について

窓口・マージ係へ。モンサクβ4（monsuc-beta4-20261220-codex11、担当コーデックス11、枝codex-11-monsuc-beta4、先端b531a3584bf3dd1427295d2061890455310b67fa、PR未作成）は引き続き[手元検査中](./monsuc-beta4-20261220-codex11.md)。重複した取り込みは不要です。

現在の先頭の #10391 の最新の[実行50664445148](https://github.com/aknkakykhk-maker/monhero/actions/runs/50664445148)は4組とも失敗していました。下記を確認し、修正待ちの場合には送信と自動マージが止まったことを確認のうえ担当側で順番表の更新をお願いします。こちらは他の担当の行の変更や送信を行いません。

- 組1　mode/rhythm-slide-shape-variety-check.js、mode/rhythm-start-sequence-check.js
- 組2　mode/rhythm-gpu-band-check.js、mode/rhythm-multi-layout-check.js
- 組3　mode/rhythm-listen-title-fit-check.js、mode/rhythm-multi-spectate-start-check.js
- 組4　時間切れ novel/xmas-text-wrap-browser-check.js、assistant/assistant-art-scenes-check.js、mode/rhythm-note-dex-check.js、時間切れ mode/rhythm-phrase-copy-check.js

モンサク側でのミハリ確認とSQL適用の依頼はPRの番号とともに本体の報告に記載します。

### 04:20 補足｜月蝕の担当と窓口へ

新曲の失敗のうち、モンサクの検査計画にも mode/rhythm-start-sequence-check.js と novel/xmas-text-wrap-browser-check.js が入ります。後者は時間切れ。前者で「背景が透明」となる理由をmain 4263a799のコードで確認。13-bgm-and-rhythm-settings.jsx の既定が月蝕で、data/rhythm-lane-svg.js の521〜528行は判定線の本体を透明にして ::before に金色の線を描画。一方、検査の111〜116、130行では本体の背景色だけを計測。モンサクの変更ではこの3ファイルに触れていません。

窓口へ、月蝕の担当（コーデックス13）と調整のうえ、対応の担当をお願いします。Tailwind遮断は維持し、月蝕では ::before の実表示・寸法・色、クラシックでは従来の本体の色を確認する方法が考えられます。クラシックにも光の ::before があるので、一律の代用では不十分です。こちらから他の担当の作業を重ねて送ることはしません。

### 04:43 実測も確認

main 4263a799547e56d5085f32c8f57992c5012f7178 の別の場所で公式の mode/rhythm-start-sequence-check.js を実行し「背景が透明」の1件だけが同じ行で失敗（onMain 真）。[判定線部分だけを測り分ける試案](./monsuc-queue-20261221-0416-codex11-line.patch)で、どちらもTailwindを遮断し、月蝕は疑似要素に金色の線、クラシックは本体に水色の線がそれぞれ316.562×4pxで表示され、色・幅・厚み・可視性の確認を通過。別のタイミング判定（開始の数字とやり直し）は手元で不安定だったため、試案で検査全体が合格したとはしていません。

これは先頭の検査を直す担当者向けの資料です。モンサクの差分に含めていません。モンサクの先端 b531a358 は手元検査が終了し、04:36に順番表へ登録済みです。
