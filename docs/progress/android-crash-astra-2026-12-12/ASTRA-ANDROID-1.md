# アストラに Android で落ちる件を調べて直させる頼み文(2026-12-12 窓口)

社長「アストラにアンドロイドが落ちる仕組みをもっと調べて直させるまでやらせて。ただし確認は必要」。
進め方は台帳の「アストラのコードは astra/ の枝と PR まで」(錠 astra-code-branch-pr)。**アストラは main に入れない・マージしない。**
こちらで枝を取り、build・検査・コードの点検(保存データに触れていればミハリも)をしてからマージする。

```
スマホのカードバトルゲーム「モンスターヒーロー」(ブラウザで動く静的サイト・ビルドツールなし)の開発で、「Android の Chrome でだけゲームが落ちる」不具合の原因を調べ、直すコードを書いてください。直したコードは「専用の枝」に置いて、プルリクエスト(PR)を出すところまでです。main には入れないでください。マージもしないでください(こちらで検査と点検をしてからマージします)。

■まず開いて読む(リポジトリ aknkakykhk-maker/monhero の main)
- 開発の決まり: https://github.com/aknkakykhk-maker/monhero/blob/main/CLAUDE.md
- 今回の資料(落ちた記録の書き写しと窓口の見立て): https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/android-crash-astra-2026-12-12/CRASH-DATA.md
- これまでの調べと直し: https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/android-crash-2026-12-10/REPORT.md
- 落ちたことを記録する仕組み: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/24-crash-watch.jsx
- 音を鳴らす所: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/14-audio.jsx
- ゲーム本体の部品の並び: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts.json (本体は monster-hero/src/parts/*.jsx をこの順に連結した物)
- 開けなかったら、作り始めずにそう言う

■調べること
- 落ちる端末は Android 10・Chrome 158・画素の密度 2.63。iPhone・iPad では落ちない。落ちるのはレイドの戦い(画面 RAID_JACK)・モンヒロビートの選曲や演奏の画面が多い
- 足あとでは、落ちる直前まで JS のメモリ(54〜65MB)も部品の数も絵の数も増えていない。JS のメモリ漏れ以外の原因を探す
- 資料の「窓口の読み」の4つ(GPU・合成のメモリ / 音の後始末 / タブの破棄を落ちたと数えている誤り / 描画のプロセスごと落ちる)を、コードを読んで1つずつ確かめる。ほかに怪しい物があれば足す
- レイドの戦いの画面で、常に動いている物(CSS アニメーション・filter・backdrop-filter・will-change・大きな背景・タイマー・requestAnimationFrame)を洗い出し、画素の密度の高い端末で GPU を食う物を大きい順に並べる
- 根拠は「ファイル名と行」で示す。推測は推測と書く

■直すこと
- 調べて分かった原因を、見た目と遊びを変えずに直す。大きい順に、効く物から
- 記録の誤り(タブの破棄・裏に回っただけの物を「落ちた」と数える)が見つかったら、それも直す。ただし本当に落ちた物は今までどおり記録されること
- 落ちた記録の足あとに、原因を絞るのに要る項目が足りなければ足してよい(個人を特定できる物・名前・ID・セーブデータは入れない。長さは今の上限の中)
- 直す前と後で、何がどれだけ減るかを数字で示す(動かせる環境があれば Chromium の画素の密度 2.63・幅 707px で測る。測れないなら「測っていない」と正直に書く)

■絶対に守ること
- 触ってよいのは monster-hero/src/parts/ の .jsx(60-app.jsx は要る所だけ)と、報告の docs/progress/android-crash-astra-2026-12-12/REPORT.md だけ
- monster-hero/src/game-system.jsx と game-system.compiled.js は自動で作る物なので触らない(こちらで作り直す)
- 保存データ(mh_ で始まるキー)の名前・意味・形を変えない。消さない
- ランキング・サーバー(Supabase)の送信の仕組みを変えない。表を変える必要があると思ったら、コードに入れず PR の説明に SQL 案として書く
- 見た目(色・大きさ・配置)と遊び(数字・手触り)を変えない。どうしても変わる物は PR の説明に「変わる所」として書く
- 検査を消す・ゆるめる・飛ばすことはしない
- 動かせるなら node tools/build.js と node tools/run-checks.js --changed を回して結果を書く。動かせないなら「動かしていない」と正直に書く

■GitHubへ置く
- 新しい枝を main から作る。枝の名前: astra/android-crash
- その枝にコミットする(main には直接コミットしない)。コミットメッセージ: Android で落ちる件の原因を調べて直す(アストラで作成)
- その枝から main へのプルリクエストを作る。題は同じ。説明に「分かった原因(根拠のファイルと行)・直したこと・変えていない所・前後の数字・確かめた事・確かめていない事」を書く
- 調べた結果の全文は docs/progress/android-crash-astra-2026-12-12/REPORT.md に置く。同じ名前があれば上書きせず REPORT_v2.md にする
- マージはしない。PR のリンクを見せる
- 枝や PR が作れなかったときだけ、直したファイルの差分をそのまま渡す

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。Android で落ちる件を調べて直すコードを専用の枝に置き、PR を出しました(マージはしていません)。
枝: astra/android-crash
PR: (PR のリンク)
報告: docs/progress/android-crash-astra-2026-12-12/REPORT.md
お願い: 枝を取り、node tools/build.js と node tools/run-checks.js --changed を回し、コードと原因の根拠を1つずつ点検してください。保存データに触れていればミハリにも見せてください。問題が無ければマージ、問題があれば指摘を返してください。台帳に1行足してください。
---
```
