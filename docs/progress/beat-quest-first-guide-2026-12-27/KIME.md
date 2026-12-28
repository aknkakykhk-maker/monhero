# 土5 案内の決まり(枠・矢印・「次へ」・「やめる」)

置き場所: `monster-hero/src/parts/39-beat-quest-guide.jsx`。ビートクエストの案内は、どの画面でもこの部品だけを使う。

## 使う物

| したい事 | 使う物 |
| --- | --- |
| 案内の段を足す | `BEAT_QUEST_TUTORIAL_STEPS` に1行。`id`・`t`(文)・`sel`(指す物)・`when`(出す時)。押す案内は `tap`、そこだけ押せる時は `lock`、読む案内は `read` |
| 演奏の頭で止めて説明する | `BEAT_QUEST_PLAY_GATE_STEPS` に1行 |
| 技の場面を止めて、出た字を説明する | 段に `hold`(判定 `judge`・クリティカル `crit`・スーパー `super`)。止めるかどうかは `beatQuestGuideHoldOf`、場面の側は `useBeatQuestGuideHold`。読み終える・やめる・案内が2.5秒出ない、のどれかで先へ進む |
| 初めて来る音符の押し方 | `BEAT_QUEST_NOTE_STEPS`(動く見本 `BeatQuestNoteDemo`)。モンヒロビートを1曲でも遊んだ人には出ない |
| 見た目 | `BeatQuestGuideSign`。色・枠・字は `BEAT_QUEST_COACH_CSS` の1か所 |
| 置き場所 | `beatQuestGuidePlace` が決める。避ける物を足す時は `BEAT_QUEST_GUIDE_KEEP` に1行 |
| 槍の窓を出すか | `beatQuestGiftWearOn(話)` |

## 決まり

- 押す = 光る金ぶち+矢印+「◯◯を押す」/読む = 細い線+「次へ ▶」。まわりは暗くしない。「案内をやめる」はいつも出す
- 吹き出しは、顔・名前・ライフ・予測の数字・窓の文にのせない。並びが変わっても、画面の今の場所を見て置き直す
- 離れた物を指す時は、細い線でつなぐ
- 文に、ダメージの数字・ガッツの数・技の名前・武器の名前を書かない。画面の値から出す(`x.name`・`x.foe`・`q.cost`)
- 「撃破可能」の案内は、画面に「撃破可能」と出た時だけ(「撃破？」では出ない)
- 出てすぐの0.4秒は、押しても「次へ」に進まない(続けて押した勢いで消さない)
- 段の名前(`id`)は、出した後に変えない(見た印に入る)

## 第1話の3戦(r1226-344・346)

- 決めている所は `39-beat-quest-turn.jsx` の `BEAT_QUEST_LESSON3` と `beatQuestLesson…` の1か所。戦いの状態には印を持たず、遠征の run と戦いの記録から毎回決める(保存しない)
- 1戦目 … 1回目の攻撃では倒れない → 次の攻撃で必ずクリティカル / 2戦目 … 1回目が必ずスーパー / 3戦目 … 槍で EX が満タン → EX → 次の技で必ず倒れる
- 変えたダメージは、そのまま敵のライフから引く(出た数字と減ったライフは、いつも同じ)。成績と MARVELOUS の数には触らない
- 敵のライフ(3戦)・EX の始まり・ボスの1回目で残るライフは `BEAT_QUEST_LESSON3` の数字だけを直す
- 1戦目の譜面は、叩く音符だけ(`beatQuestTapOnly`)

## してはいけない事

- 画面の側で、案内だけの札・ボタン・矢印を作る
- 画面の側の CSS で、吹き出しの位置を直す
- 指す物の `data-…` を、案内の側に知らせずに変える(案内が黙って出なくなる)

## 確かめる道具

- `node tools/mode/beat-quest-ep1-lesson-check.js [--table]` … 第1話の3戦の計算。相棒3体 × 成績 × 選ぶ技 × 始め方の全部(数秒)
- `node tools/mode/beat-quest-ep1-flow-check.js --pick Tiger --size 844x390 --rate 0.3 [--resume] [--out <フォルダ>]` … 本物の画面で第1話を最後まで(約1分半)。段の順・見えているか・止まっているか
- `node tools/mode/beat-quest-guide-place-check.js` … 置き場所の計算(数秒)
- `node tools/mode/beat-quest-first-guide-shots.js --out <フォルダ> --sizes 390x844 --flow --part 1`(2・3 も) … 押して進む流れ
- 同じ道具の `--only map2,gift,note-hold --sizes 844x390,390x844r` … 場面の写真(末尾の r は縦横ボタンで回した横)
- `node tools/mode/beat-quest-playthrough.js --release --size 390x844 --real 9 --until 2` … 本物の演奏をはさんだ通し

## 後で替える所

- 土1(枝 `claude/gohoubi-turned-view`・先に main へ入る見込み)を取り込む時(ゴホウビくん2と決めた形): 案内はこのファイルを丸ごと残し、80 の側に来る案内の直しは捨てる。その上で
  1. `beatQuestCoachRotated = viewTurned`・`beatQuestCoachRectOf = viewRectOf`
  2. 置き場所の計算の `window.innerWidth / innerHeight` は `viewSize()` に(`elementFromPoint` と「画面の中に見えているか」は端末の座標のまま)
  3. `<style>` は `<ViewCss>` に
  4. 描き直しの比べ(`put` の `key`)に `viewSize().w` を入れる。欄の場所は `r.keep` に入っている
  5. 検査 `beat-quest-turned-same-check.js --only coach`(約1分)の印の名前を `b1-pick` などへ直す
- 土3の部品ができたら、「次へ ▶」「案内をやめる」と `BEAT_QUEST_COACH_CSS` の枠と地を替える

## 「遊び方」(いつでも見直す窓)

- 置き場所: `monster-hero/src/parts/39-beat-quest-howto.jsx`。入口の絵の右上と、戦いの画面の頭の札から開く。案内をやめた人には、窓の下に「案内を始める」も出る
- 項目を足す: `BEAT_QUEST_HOWTO` に1行。1つの分け方に9つまで(3段。10個目からは、いちばん小さい画面で文が入らない)
- 数字は文に書き写さず、計算の側の値から作る。検査 `tools/mode/beat-quest-howto-check.js`(約20秒・`--out` で写真)
- 予測ダメージ(r1226-342)と大技の構え(r1226-359)は、形が main に入ってから項目を足す
