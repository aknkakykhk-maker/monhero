# アストラにビートクエストの戦いの横画面を作らせる頼み文(2026-12-12 窓口)

社長「横画面少ししょぼく見える」「背景とかじゃなくてなんか無理矢理横にした感じ」→「アストラに横画面作らせよう」。
進め方は台帳の「アストラのコードは astra/ の枝と PR まで」(錠 astra-code-branch-pr)。**アストラは main に入れない・マージしない。**
こちらで build・検査・コードの点検・止め絵を社長に見せてからマージする。

いまの横(体験版の枝 claude/beat-quest-trial-release の 39-beat-quest-battle.jsx)は、縦で組んだ画面を左右2列に割っただけ。
横を基本の形として作り直す。

```
スマホのカードバトルゲーム「モンスターヒーロー」(ブラウザで動く静的サイト・ビルドツールなし・React)の開発で、音ゲーの中のRPG「ビートクエスト」の戦いの画面を、横画面を基本にした形で作り直すコードを書いてください。直したコードは「専用の枝」に置いて、プルリクエスト(PR)を出すところまでです。main には入れないでください。マージもしないでください(こちらで検査・点検・社長の確認をしてからマージします)。

■まず開いて読む(リポジトリ aknkakykhk-maker/monhero)
- 開発の決まり: https://github.com/aknkakykhk-maker/monhero/blob/main/CLAUDE.md
- 見た目の決まり: https://github.com/aknkakykhk-maker/monhero/blob/main/.claude/skills/ui-rules/SKILL.md
- 作り直す画面(体験版の枝の版。ここを元にする): https://github.com/aknkakykhk-maker/monhero/blob/claude/beat-quest-trial-release/monster-hero/src/parts/39-beat-quest-battle.jsx
- 戦いの計算(数字・順番・技。読むだけ): https://github.com/aknkakykhk-maker/monhero/blob/claude/beat-quest-trial-release/monster-hero/src/parts/39-beat-quest-turn.jsx
- 種族の数字(読むだけ): https://github.com/aknkakykhk-maker/monhero/blob/claude/beat-quest-trial-release/monster-hero/src/parts/39-beat-quest.jsx
- いまの横と縦の止め絵: https://github.com/aknkakykhk-maker/monhero/tree/claude/beat-quest-trial-release/docs/progress/beat-quest-story-2026-12-11/trial-release-shots (landscape/ の dev-1〜5 が端末を横・rot-1〜5 が器を回した横、flow-5 が縦の戦い)
- 開けなかったら、作り始めずにそう言う

■いまの問題(社長の言葉)
- 「無理矢理横にした感じ」: 縦で組んだ部品(縦長の敵の箱・味方の札3枚・縦長の技の窓)を左右2列に並べただけ。右の列の上半分が空く場面がある。敵の絵が大きな箱の真ん中に小さく置かれている

■作ること(横を基本に作り直す)
- 画面全体を1つの舞台にする: 左に味方3体、右に敵が向かい合う(横スクロールのRPGの戦いのように)。味方は立ち姿(今も使っている全身の絵・染めた色のまま)、敵は大きく
- 体力・ガッツの棒は、それぞれの立ち姿の頭の上か足元に細く付ける。敵の体力の棒は敵の絵と重ならない所に(絵の上に被せない)
- 技の窓は画面の下に横長の帯で出す(技を横に並べる・「ためる」と「この技で攻撃」も帯の中)。技の札は今と同じ項目(名前・威力・型・ガッツ)を同じ順で
- 敵の技の予告・攻撃の結果・勝ち負けの文は、舞台の上に重ねて出す(空いた列を作らない)
- 番の順(誰の番か)は舞台の上に小さく。今の番の子は立ち姿に印を付ける
- 縦の形は、同じ部品を縦に積み替えた形にする(上に舞台・下に技の帯)。縦でも敵の体力の棒と敵の絵が重ならないこと
- 320px 幅の縦、844×390 の横、器を回した横(端末は縦のまま「横画面」ボタン)の3つで、はみ出さず押せること
- 向きの決め方は今のまま(orientationIsLandscape を読む・モンヒロビートと同じ・新しい保存キーは作らない)

■絶対に守ること
- 触ってよいのは monster-hero/src/parts/39-beat-quest-battle.jsx(要るなら同じ部品の CSS)だけ。戦いの計算・数字・順番・技・保存の処理は変えない
- 保存データ(mh_ で始まるキー)の名前・意味・形を変えない。ランキングの送信を変えない
- monster-hero/src/game-system.jsx と game-system.compiled.js は自動で作る物なので触らない(こちらで作り直す)
- 絵は今あるものだけを使う(新しい絵を作らない・外から持ってこない)。実在の作品やゲームの名前を出さない
- 検査を消す・ゆるめる・飛ばすことはしない
- 動かせるなら node tools/build.js と node tools/run-checks.js --changed を回して結果を書く。動かせないなら「動かしていない」と正直に書く
- 動かせるなら、横 844×390・器を回した横 390×844・縦 390×844・縦 320×568 の止め絵(技を選ぶ・敵の技の予告・勝ち)を撮って枝の docs/progress/beat-quest-astra-2026-12-12/landscape-shots/ に置く。同じ名前があれば上書きせず _v2 を付ける

■GitHubへ置く
- 新しい枝を claude/beat-quest-trial-release から作る(体験版の変更の上に作るため)。枝の名前: astra/beat-quest-landscape
- その枝にコミットする。コミットメッセージ: ビートクエストの戦いを横を基本の形に作り直す(アストラで作成)
- その枝から main へのプルリクエストを作る(体験版の PR #9773 が先に入る前提。説明にそう書く)。題は同じ。説明に「直したこと・変えていない所・確かめた事・確かめていない事・止め絵の場所」
- マージはしない。PR のリンクを見せる
- 枝や PR が作れなかったときだけ、直したファイルの差分をそのまま渡す

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。ビートクエストの戦いを横を基本に作り直すコードを専用の枝に置き、PR を出しました(マージはしていません)。
枝: astra/beat-quest-landscape
PR: (PR のリンク)
止め絵: docs/progress/beat-quest-astra-2026-12-12/landscape-shots/
お願い: 枝を取り、node tools/build.js と node tools/run-checks.js --changed を回し、コードを点検してください。止め絵を社長に見せて OK をもらってからマージしてください。台帳に1行足してください。
---
```
