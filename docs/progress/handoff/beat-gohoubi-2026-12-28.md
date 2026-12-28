# 引き継ぎ: ゴホウビくん2 → 次の担当(戦利品・回した横)2026-12-28

前のメモ `beat-gohoubi-2026-12-27.md` は読まなくてよい(要る事はここに書いた)。

| 仕事 | いま | 次の1手 |
| --- | --- | --- |
| 1. 回した横(r1226-245・260・262・303) | 枝 `claude/gohoubi-turned-view`。いまの main 入り。写真 `docs/progress/beat-quest-turned-view-2026-12-27/1228-1.jpg` `1228-2.jpg` は**窓口 OK 済み**(12/28 18:20。社長へは窓口が知らせる・返事は待たない) | #11271 が main に入ったら取り込む → 下の検査 → PR(印は切・お知らせ無し)→ ミハリくん66 → マージ係 |
| 2. 戦利品 案A(r1226-248) | 枝 `claude/gohoubi-loot-a`(1 の枝の上)。部品 `39-beat-quest-loot.jsx` を新しく書いた所。**まだどの画面にもつないでいない・動かしていない**(構文だけ確かめた) | 下の「2 の続き」 |
| 3. 受け取りの件 | まだ始めていない | 中身は窓口の便だけ(公開の場所に書かない)。ミハリくん66 必須 |

## 1 の決まり
- 画面の `<style>` は `<ViewCss>`・大きさは `viewSize()`・場所は `viewRectOf()`。main を取り込むと素の `<style>` が増えるので、`39-beat-quest*.jsx` と `80-screen-rhythm-quest.jsx` の `<style` を全部 `<ViewCss` にそろえる。ぶつかった所の中身は main の形を採る
- 左右の余白は画面の根の1か所ずつ(`--mh-sa-left` / `--mh-sa-right`)。高さの正本はクロオビくんの `__mhFill`
- 検査 `node tools/mode/beat-quest-turned-same-check.js --size 844x390 [--only …]`(1つの大きさで約90秒。大きさごとに分けて回す)。844×390・667×331・568×320・664×390 は 12/28 に全部ずれ0(#11271 の前)
- 社長の端末の形で撮る道具 `safe-shots.js.txt`(同じ資料の場所。`.js` にして `--shots <フォルダ> [--fill] [--vp 390x844] [--tate] [--base <本番>]`。`--fill` はアイコンから開いた形で、線にかかるボタンも書き出す)
- 全部の検査(`run-checks --changed`)は、main を取り込んだ後にまだ回していない。4組で約30分。回している間に撮影を重ねると時間切れの赤が出る
- 落ちた検査の回し直しは、先に窓口かマージ係へ一言

## 2 の続き
部品 `BeatQuestLoot({ st, run, adventure, title, lead, blocked, had, onTake, onSkip, onDiscard, dropProps })`。戦いの中と話を終えた画面の両方で使う。中身: 縦の札 → 押すと紙に名前・レア度・種類・効果の全部・仲間ごとの総合力の▲と今の装備・付けられない理由 → 金の「受け取る」。おすすめは隊の総合力の伸びが1番の物。「受け取らない」は確かめの窓つき。落ちて開く動きは約1秒で、押せば飛ぶ。終わった印は `data-beat-quest-loot-ready`

1. 戦いの中(`39-beat-quest-battle.jsx`): `[data-beat-quest-drops]` を出している所を差し替える。`.bqp-main` に `data-bql`(4つ以上は `"2"`)、板に class `bqv-panel bqlop`、`ViewCss` に `BEAT_QUEST_LOOT_CSS` を足す。勝った場面(消える演出)が終わってから出す = `!(sceneWant || scene || total)` の間だけ描く。受け取りは `beatQuestTakeDrop(id, run.replayDropIndex, run.seed)`。前の `BeatQuestLootCard` と `.bqp-loot` は消す
2. 話を終えた画面(`BeatQuestRunResultBody`): 選ぶ物が残る間は、本文と下の段をこの部品に替える。`takeDrop` と `dropBlocked` の判定(防具の控え・満杯・武器袋)を `blocked` に渡す。`BeatQuestResultDropDetail` の窓は要らなくなる
3. CSS の `data-bql` と、武器の道(今週のボスの前の武器)は動かして確かめる。使っていない絵(`star-U.webp`・`frame-*-wide.webp`)を消す
4. 今は「押すとすぐ受け取る」前提の道具が直しどころ: `git grep -l "beat-quest-drops\|beat-quest-loot\|beat-quest-result-drop\|beat-quest-result-skip" -- 'tools/*.js'`(17本ほど。第1話の通し・戦利品の収まり・満杯の横が検査)
5. 見る大きさ: 縦 390×664・375×553・320×568・390×844、横 844×390・667×331・568×320、回した横。候補3・4・5個、満杯、長い名前
6. 案内の段 `drops`(39-beat-quest-guide.jsx)を `-ready` の後に出すよう、アンナイくんの担当と決める。音は仮(bit-note・きらめき・crit-ring)なので、ネイロくんの担当に聞いてもらう
7. 見本は、横 844×390・縦 390×844・390×664 を先に窓口へ(窓口の頼み)。そのあと動く動画(縦・回した横・音つき)
- 画面の文では「札」を使わない(カード / ボタン)。「共有経験値」。クリアした話の画面に「共通も獲得」が残っている(持ち主へ知らせる)

## 宛て先
窓口 session_0113GBaCCe57vnmvsZ6f3TFr / ミハリくん66 session_0113GBaB9zZ4zcbHdXyfYu1X / マージ係 session_0113GBaEzqzjkcWnz7gTdYCx / ソウビくん7 session_0113GBaEmVpJRcSYvBNLy4cP
