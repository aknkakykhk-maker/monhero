# アストラ(チャッピー)に初めてコードを書かせる頼み文(2026-12-12 窓口)

社長「コード書かせてみたら？それを点検して問題なければ実装とか」→ 最初の1本は「譜面ツールの不具合」(社長の選択)。
**アストラは専用の枝に置いて PR を出すまで。main には入れない・マージしない。** こちらで枝を取り、build・検査・点検をしてからマージする。

```
スマホのカードバトルゲーム「モンスターヒーロー」の開発で、小さなコードの直しを1つお願いします。今回は、直したコードを「専用の枝」に置いて、プルリクエスト(PR)を出すところまでです。main には入れないでください。マージもしないでください(こちらで検査と点検をしてからマージします)。

■まず開いて読む(リポジトリ aknkakykhk-maker/monhero の main)
- 開発の決まり: https://github.com/aknkakykhk-maker/monhero/blob/main/CLAUDE.md
- 譜面ツールを触るときの決まり: https://github.com/aknkakykhk-maker/monhero/blob/main/tools/mode/CLAUDE.md
- 直す所: https://github.com/aknkakykhk-maker/monhero/blob/main/tools/mode/rhythm-chart-v3-candidates.js
- その検査: https://github.com/aknkakykhk-maker/monhero/blob/main/tools/mode/rhythm-chart-v3-candidates-check.js
- あなたが前に見つけた指摘: https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-quest-astra-2026-12-12/received/trial-checklist-and-chart-engine.md の「直す順の1」
- 開けなかったら、作り始めずにそう言う

■直すこと(1つだけ)
- rhythm-chart-v3-candidates.js は、譜面の候補をいくつか作って採点し、一番良い物を選ぶ道具です。今は、全部の候補に「押せない箇所」があっても(全部が失格でも)、並べ替えた先頭 scored[0] を勝ちにして、--write でそれを書き出してしまいます(80〜84行あたり)。また、採点できなかった難易度は平均の分母から外れます(66〜70行あたり)
- 直し方:
  1. 全部の候補が失格のときは、勝ちを決めず、理由(どの候補のどこが押せないか)を表示して、--write しても何も書き出さずに失敗で終わる(終了コード 1)
  2. 採点できなかった難易度があるときは、平均に黙って入れず、その候補を「測れなかった」として扱い、表示する
  3. 失格でない候補がある時の今の選び方と書き出しは、変えない(同じ入力なら今と同じ結果になること)
- rhythm-chart-v3-candidates-check.js に、「全部失格」「難易度が欠けた」の2つの場面の確かめを足す

■絶対に守ること
- 触ってよいファイルは rhythm-chart-v3-candidates.js と rhythm-chart-v3-candidates-check.js の2つだけ。ほかのファイルは変えない
- 配信中の曲の譜面(monster-hero/data/rhythm-mode.js)と、曲の解析ファイル(tools/mode/authoring/)は絶対に変えない・作り直さない
- 検査を消す・ゆるめる・飛ばすことはしない
- コードを動かせるなら node tools/mode/rhythm-chart-v3-candidates-check.js を回して結果を書く。動かせないなら「動かしていない」と正直に書く

■GitHubへ置く
- 新しい枝を main から作る。枝の名前: astra/chart-candidates-all-fail
- その枝にコミットする(main には直接コミットしない)。コミットメッセージ: 譜面ツール: 候補が全部失格のとき書き出さない・測れない難易度を表示する(アストラで作成)
- その枝から main へのプルリクエストを作る。題は同じ。説明に「何を直したか・変えていない所・確かめた事・確かめていない事」を書く
- マージはしない。PR のリンクを見せる
- 枝や PR が作れなかったときだけ、直した2つのファイルの全文をそのまま渡す

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。譜面ツールの直しを専用の枝に置き、PR を出しました(マージはしていません)。
枝: astra/chart-candidates-all-fail
PR: (PR のリンク)
お願い: 枝を取り、node tools/build.js と node tools/run-checks.js --changed と node tools/mode/rhythm-chart-v3-candidates-check.js を回し、コードを点検してください。問題が無ければマージ、問題があれば指摘を返してください。台帳に1行足してください。
---
```
