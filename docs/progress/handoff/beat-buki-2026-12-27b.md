# 引き継ぎ: ブキくん2(ビートクエストの武器と技・防具・アクセ)2026-12-27

CLAUDE.md → `docs/depts/beat.md` → このメモ → `docs/progress/beat-quest-buki-2026-12-27/README.md`(「技の系統」の節)の順に読む。
窓口 session_0113GBaCCe57vnmvsZ6f3TFr / 数字 カゲンくん2 session_0113GBaCrEXJhopXyUZMpGJE / 動き ウゴキくん2 session_0113GBaChFWxyXyNca5MPqLz / 装備の画面 ソウビくん2 session_0113GBaBRtmQmxph4yRBmm7f / 点検 ミハリくん56 session_0113GBaDLwvGAhEMfhTSR9i8 / マージ係 session_0113GBaEzqzjkcWnz7gTdYCx

## 枝とPR

| 枝 | 中身 | 状態 |
| --- | --- | --- |
| `claude/bq-buki-names`(#11210) | 品の名前と絵 | 社長OK(r1226-309)。マージ係が受けた(束126の次)。**先端を動かさない** |
| `claude/bq-buki-gear`(#11215) | 案A(装備ランクつきの防具・アクセが、試す端末で落ちる)・Ⅰ〜Ⅴの名前(r1226-310)・腕章の絵4枚・第1章の落ち方(r1226-305) | #11210 の上。待ち: CI・ミハリくん56・社長の写真OK(`shots/E-gear-rank.jpg`・窓口へ送った) |
| `claude/bq-buki-lines`(PRまだ) | 技の名前がⅠ・Ⅲ・Ⅶ・Ⅺで替わる形(大剣Ⅰ=モッチ砲)・技の系統(33→75種類)・同じ技の武器は1体に1本 | `claude/bq-first-tech-268`(カゲンくん2)と `claude/bq-buki-gear` を取り込んである。両方が先に入る前提 |
| `claude/bq-buki-284`(このメモ) | 資料だけ。`lines.js` が系統の案の正本・`lines.md` 表・`6-lines-*.jpg` 画像 | PR なし |

## 決まった事(この会話で)

- 系統: 剣・槍・投げ輪は3つ、ほかは2つ。働きは武器の種類で同じ、数字と名前は子で違う。品に `line`(2か3。無ければ1つめ)を持つ
- 数字はカゲンくん2が測って直した物を入れてある(12/27)。測った結果は枝にも PR にも書かない
- 同じ種類・同じ系統の武器は1体に2本持てない(窓口の決め・r1226-273)。もう2本持っている子はそのまま使える。押せない時は「同じ技は1本まで」と出る
- 技の名前は9文字まで(幅320pxの札で、10文字は字が 9.5px を割る)。ライガーの剣の「疾風/嵐の/百獣コンビネーション」は「コンビ」に縮めた。**社長へは系統の画像と一緒に伝える(まだ)**
- お話でもらう武器は、得意でない子も持てる。だから、その技の名前も重なりの確かめに入れる
- `39-beat-quest-arm-moves.jsx` はブキの持ち物(カゲンくん2はもう触らない)

## 次の1手

1. #11215 の CI を見る。ミハリの OK と写真の OK がそろい、#11210 が入ったら、マージ係へ番号を伝える
2. `claude/bq-buki-lines`: 手元で通した検査は arm・arm-moves・farm・arm-gift・arm-can・force・say-number・gear-craft。**まだ見ていない: 画面(武器を選ぶ窓・技の札・育てる画面)の写真、名前が札に入るかの検査(系統の名前を足す: `BEAT_QUEST_ARM_LINE_NAMES`)、縦画面の `beat-quest-orient-check.js --part tate`(1度落ちた。負荷が高かった時なので、1本で回し直して原因を見る)**
3. ウゴキくん2の返事(動きが合わない行)を `lines.js` と `BEAT_QUEST_ARM_MOVE_FROM` に入れる。ウゴキくん2の枝の `BEAT_QUEST_BOUT_HELP` は、`beatQuestArmMoveFrom(子, 名前)` を通して引くと、上の段と系統の名前でも動きが出る。「歌う」(スエゾーの笛の2つめ)だけは、攻撃の「歌う」と同じ名前なので、武器の種類で分ける
4. 系統の画像3枚を窓口 → 社長へ。Ⅰ〜Ⅲと、系統ごとの違い(威力・ガッツ・効果)が分かる形。コンビの縮めと、お話の武器の新しい名前5つ(葉桜斬り・夜桜刈り・ぎらぎら熱線・時とめ斬り・ばっくり刈り)も伝える
5. 系統の PR を出す時は、保存に項目を足すのでミハリが必須
6. 威力0の技: 手甲2・本2は、味方へ届く動きが入るまで敵に当てる決め。ウゴキくん2の動きが先に入らない時は `BEAT_QUEST_ARM_LINES` の `help` を外す
7. ぽっけの残り5品20枚(社長の「次へ」待ち)。届いたら `tools/art/beat-quest-item-icons-cut.py` の `SLOT` に足し、`BEAT_QUEST_ARMOR_ART_FROM`・`BEAT_QUEST_ARMOR_ART_TOP`・`BQG_ARMOR_ART` に入れる。鈴のお守り(鈴なり草の鈴守り)は、二つ鈴の絵と同時に `inst-bell` の絵へ
8. ソウビくん2へ: 戦利品と持ち物の札に、技の名前と系統の一言(`beatQuestArmLineSay`)を出す相談(まだしていない)

## 気をつける事

- 作業フォルダが4つある(`/home/user/monhero` = lines・`wt-gear`・`wt-doc`・`wt-old` = 段の品が入る前の版 0fa2bcb07)。会話が替わると消える。新しく作る時は `tools/node_modules` をつなぐ
- `run-checks.js --changed` は493本選ばれて10分以上かかる。関わる物だけ個別に回し、広い物は CI で見る
