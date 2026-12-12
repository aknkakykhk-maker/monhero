# アストラにビートクエストの戦い以外の画面の横を作らせる頼み文(2026-12-12 窓口)

社長「装備画面とか色々あるよね？縦横切り替えまくるの大変だから縦は縦でいいけど横画面のちゃんとしたの作らないとだね」
→ 選択「横も全部アストラに」(台帳 r1212-001 追記12)。戦いの画面は ASTRA-CODE-2-LANDSCAPE.md(枝 astra/beat-quest-landscape)。
この頼みはそれ以外の画面。**縦の形は今のまま変えない。横のときだけの形を足す。** アストラは枝と PR まで。こちらで点検し、止め絵を社長に見せてからマージ。

```
スマホのカードバトルゲーム「モンスターヒーロー」(ブラウザで動く静的サイト・ビルドツールなし・React)の開発で、音ゲーの中のRPG「ビートクエスト」の、戦い以外の画面に「横画面のための形」を作るコードを書いてください。縦の形は今のまま一切変えず、横のときだけの形を足します。直したコードは「専用の枝」に置いて、プルリクエスト(PR)を出すところまでです。main には入れないでください。マージもしないでください。

(戦いの画面の横は、前にお願いした枝 astra/beat-quest-landscape の仕事です。今回はそれ以外。)

■まず開いて読む(リポジトリ aknkakykhk-maker/monhero)
- 開発の決まり: https://github.com/aknkakykhk-maker/monhero/blob/main/CLAUDE.md
- 見た目の決まり: https://github.com/aknkakykhk-maker/monhero/blob/main/.claude/skills/ui-rules/SKILL.md
- PR-A で作る画面(体験版の枝の版): https://github.com/aknkakykhk-maker/monhero/blob/claude/beat-quest-trial-release/monster-hero/src/parts/80-screen-rhythm-quest.jsx
  (ビートダンジョンの入口まとめ RhythmBeatHubScreen・ビートクエストの画面 BeatQuestScreen・マスモンを選ぶ窓 BeatQuestPickSheet・物語の一覧 BeatQuestStorySheet・技の付け替え・ランキングの窓など、この中の画面ぜんぶ)
- PR-B で作る画面(main の版): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/39-beat-quest-gear-ui.jsx (装備の画面ぜんぶ。まだ公開の印は切ってある)
- 横の向きの決め方の手本(戦いの画面の横・体験版の枝): https://github.com/aknkakykhk-maker/monhero/blob/claude/beat-quest-trial-release/monster-hero/src/parts/39-beat-quest-battle.jsx の 69行・528行あたり(orientationIsLandscape を読む・器を回したときは CSS の landscape が当たらないので JS で決める)
- いまの止め絵: https://github.com/aknkakykhk-maker/monhero/tree/claude/beat-quest-trial-release/docs/progress/beat-quest-story-2026-12-11/trial-release-shots
- 開けなかったら、作り始めずにそう言う

■作ること
- 横(844×390 の端末を横・390×844 の端末は縦のまま「横画面」ボタンで器を回した横)のときだけ、横のために組んだ形を出す。縦の部品を左右に並べ替えただけの形にしない(社長「無理矢理横にした感じ」はだめ)
- 横の形の考え方: 横に広い1つの面を使う。主役の絵(今週のボス・3体のマスモン・装備の絵)を大きく、操作(ボタン・札)は端か下の帯にまとめる。高さ 390px の中で、上下に詰め込まずスクロールを減らす。窓(マスモンを選ぶ・物語の一覧・技の付け替え・ランキング・装備の窓)は横に広い窓にして、札を横に多く並べる
- 縦の形は1行も変えない(縦の止め絵が今と同じになること)
- 向きは戦いの画面と同じ決め方(新しい保存キーは作らない)
- 320px 幅の縦はそのまま、844×390 と器を回した横ではみ出さず押せること

■PR を2つに分ける
- PR-A(体験版で通る画面): 80-screen-rhythm-quest.jsx だけ。枝 astra/beat-quest-landscape-screens を claude/beat-quest-trial-release から作る。コミットメッセージと題: ビートクエストの画面に横の形を足す(アストラで作成)
- PR-B(装備の画面): 39-beat-quest-gear-ui.jsx だけ。枝 astra/beat-quest-landscape-gear を main から作る。コミットメッセージと題: ビートクエストの装備の画面に横の形を足す(アストラで作成)
- どちらも main へのプルリクエストにし、説明に「直したこと・変えていない所(縦は変えていない)・確かめた事・確かめていない事・止め絵の場所」を書く

■絶対に守ること
- 触ってよいのは上の2つのファイルだけ(PR-A は 80-screen-rhythm-quest.jsx・PR-B は 39-beat-quest-gear-ui.jsx)。計算・数字・保存・ランキングの処理は変えない
- 保存データ(mh_ で始まるキー)の名前・意味・形を変えない
- monster-hero/src/game-system.jsx と game-system.compiled.js は自動で作る物なので触らない(こちらで作り直す)
- 絵は今あるものだけを使う(新しい絵を作らない・外から持ってこない)。実在の作品やゲームの名前を出さない
- 検査を消す・ゆるめる・飛ばすことはしない
- 動かせるなら node tools/build.js と node tools/run-checks.js --changed を回して結果を書く。動かせないなら「動かしていない」と正直に書く
- 動かせるなら、それぞれの画面の横 844×390・器を回した横・縦 390×844(変わっていない確かめ)の止め絵を撮って、枝の docs/progress/beat-quest-astra-2026-12-12/landscape-screens/(PR-A)と landscape-gear/(PR-B)に置く。同じ名前があれば上書きせず _v2 を付ける
- マージはしない。PR のリンクを見せる。枝や PR が作れなかったときだけ、差分をそのまま渡す

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。ビートクエストの戦い以外の画面に横の形を足すコードを専用の枝に置き、PR を2つ出しました(マージはしていません)。
PR-A(体験版の画面): 枝 astra/beat-quest-landscape-screens・(PR のリンク)
PR-B(装備の画面): 枝 astra/beat-quest-landscape-gear・(PR のリンク)
止め絵: docs/progress/beat-quest-astra-2026-12-12/landscape-screens/ と landscape-gear/
お願い: それぞれ枝を取り、node tools/build.js と node tools/run-checks.js --changed を回し、コードを点検してください。縦が変わっていないことも確かめてください。止め絵を社長に見せて OK をもらってからマージしてください。台帳に1行足してください。
---
```
