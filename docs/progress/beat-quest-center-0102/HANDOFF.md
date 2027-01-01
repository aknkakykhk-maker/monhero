# 引き継ぎ: キセカエくん4 → 次の会話へ

- 枝 `claude/bq-kisekae-all-0102`(着せ替えを全部の場面へ + センターずれ。PR は1つにまとめる・まだ送っていない)。説明・測り・写真は [README.md](README.md)
- **待っている物: センターずれの見た目の OK(窓口 → 社長)**

## OK が出たら

1. 最新の main を取り込む → `node tools/build.js` → `node tools/mode/beat-quest-center-check.js`・`beat-quest-outfit-check.js`
2. 更新履歴へ1件(文の案は README。時刻は実時刻)→ PR。順番は [前のメモ](../beat-quest-outfit-all-0102/HANDOFF.md) の「直した後」
3. 手元の全検査: 468本 OK・NG 2本(第1話の流れ)で、15分で切った。その2本は目印の名前のぶつかりが原因で、直して OK。その後に触ったのは、武器の絵の空き(0.30)と両側が長い時の大きさ。関わる18本と文法・未定義参照は OK。残りは CI で見る

## 次の仕事: 待機の動きの見本(社長 r1226-850「立ち絵が止まってるから少し待機モーションほしい」)

まだ何も作っていない。窓口の注文: A=足もとを止めて体がゆっくり息をする / B=A+尻尾・耳・マントなど部位の揺れ。控えめ・3体の拍をずらす・種族の性格で少し変える。動かすのは transform だけ・canvas を毎コマ描かない・画面の外/窓の下/演奏中は止める・「動きを減らす」は止める・入口で3体のコマ落ちを前後で測る。見本の動画(入口とステータス・縦390)を窓口へ。PR は分けてよい

コードを読んで分かった事(試していない)
- 姿の絵は `BeatQuestAnchoredBodyImage`(39-beat-quest-body-place.jsx)の1か所。芯合わせと大きさは `translate`・`scale` の個別の指定を使っていて、**`transform` は空いている**。足もとが原点(`transform-origin:50% 100%`)なので、A は `transform` の動きを足すだけで芯も足もともずれないはず
- 戦いの待機には、もう `bqBreath`(39-beat-quest-battle.jsx・3.1秒・1.008×1.022)がある。A はこれと同じ形にそろえるとよい
- B の部位: 本編の待機の動きは `MonsterIdleArt`(24-battle-fx.jsx)。ビークエの装備つきの絵は1枚に焼いてあるので、そのままは使えない。合体技の切り分け `BEAT_QUEST_RIGS`(ライガー・モッチー。装備の後ろの分は `beatQuestWearRear`)を、部位ごとの絵として1度だけ焼いて重ねる形が近い
- 絵の大きさを測る `offsetLeft` などは、動きの影響を受けない

## 気をつける事

- 目印 `data-bq-body` は戦いの説明が使っている。姿の絵の目印は `data-bq-stand-art`
- 新しくじっと立つ場面を足したら、枠に `data-bq-room`("one"/"row"/"each")を書き、`beat-quest-center-check.js` の表へ足す
- 検査を全部回している間は、撮影を並べない
