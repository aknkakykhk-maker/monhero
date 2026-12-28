# 引き継ぎ: ゴホウビくん3 → 次の担当(2026-12-28 夜)

前のメモ `beat-gohoubi-2026-12-28.md` は「1 の決まり」(回した横)だけ読む。

| 仕事 | いま | 次の1手 |
| --- | --- | --- |
| A. 受け取りの記録 | PR #11276(枝 `claude/gohoubi-loot-record`)。手元の検査一式は通過(武器袋の上限と、同じ端末で窓2つも手元で確かめた)。ミハリくん66 へ点検を頼んだ(返事待ち)。CI は途中 | ミハリの OK + CI 全部成功 → マージ係へ番号を渡す → 本番の版が変わったのを確かめる |
| B. 戦利品 案A(r1226-248・402「この形で仕上げる」) | 枝 `claude/gohoubi-loot-a`。両方の画面につなぎ済み。窓口の直し6つのうち5つを入れた | 下の「B の残り」 |
| C. 回した横 | 枝 `claude/gohoubi-turned-view`。#11271 が main に入るのを待っている(マージ係が知らせる)。写真は OK 済み | 取り込み → 検査 → PR → ミハリ → マージ係 |

B の枝は C の枝の上にある。**B は C の後に出す**(先に C を main へ)。A は main からの枝で、どれとも別。

## B の残り
1. 音つきの動画1本(最初の設定の音量で)。`tools/mode/beat-quest-story-sound-video.js` が音を録る形を持つ(戦利品を選ぶ手も、新しい操作に直してある)。勝った場面から戦利品まで続けて録る。前に送った動画の出だしの「次の戦いへ」は、撮り道具が作った形で、本当の流れには無い。本当の流れで確かめる
2. 検査一式 `node tools/run-checks.js --changed`(まだ回していない)。`beat-quest-loot-fit-check` は両画面 OK(戦いの中は最後の直しの後も OK。話を終えた画面は、持ち物が上限の時のせまい画面の CSS を足した後に、もう1度回す)
3. 直した道具で、まだ動かしていない物: `beat-quest-ep1-flow-check` `beat-quest-full-bag-landscape-check` `beat-quest-ch1-finish-shots` `beat-quest-flow-shots` `beat-quest-turn-shots` `beat-quest-tutorial-shots` `beat-quest-guide-shots` `beat-quest-playthrough` ほか
4. 案内 `drops`(39-beat-quest-guide.jsx)は、指す先だけ新しいカードに替えた。「押す → 受け取る」の2段にするかは、アンナイくんの担当と決める。効果音は仮(ネイロくんの担当に聞く)
5. 使っていない絵を消す: `images/ui/beat-quest-loot/` の `star-U.webp` `frame-*-wide.webp`
6. A が main に入ったら、話の途中の `BeatQuestLoot` とぶつかる所を合わせる(`beatQuestTakeDrop` と続きからの窓)。戻った時に `[data-beat-quest-drops]` が出ることを `beat-quest-loot-record-check` で見る
8. 話の終わりの戦利品を、選ぶ前に閉じても、次に開いた時に選ぶ所から始める(窓口 12/28・B の PR に入れる。約1時間の見込み・検査こみ)。A の記録が main に入ってから
   - 記録: `at:'done'` に drop と armorOffers を足す(`beatQuestResumeNormalize` と `beatQuestResumeNext` の run.ended の所)。決めた後は今の形に戻る。受け取りの側(`beatQuestResumeChosen`)は、step で見ているので今のまま使えるはず
   - 開いた時: 話はもうクリア済みなので、`beatQuestResumeFor` では出ない。地図を開いた時に記録を見て、終わった戦いを組み直し、結果の画面(戦利品を選ぶ所)を出す。経験値・話の進み・終わりのお話は、もう済んでいるので二度流さない
   - この記録があるのは、初めて進めている話だけ。修行・クリア済みの話・今週のボスの終わりは、このやり方では戻せない(窓口へ知らせ済み)
   - 出来たら、画面の注意書き `data-beat-quest-result-reload-note` を、戻せる所では出さない
7. 写真を窓口が見て OK を返す(`docs/progress/beat-quest-loot-2026-12-28/5-…jpg` `6-…jpg`)

## 決めた事
- おすすめ = 紙に出る▲の数字が1番大きい物(同じなら仲間みんなの合計)。前は「癒し」の品を外していたので、数字と食い違った。装備の画面の「おすすめで付ける」は今も癒しの品を外す
- せまい画面(縦で600px 以下)は、上の場を出さず、選ぶ画面に全部使う。候補4つ以上は 720px 以下
- 撮る道具は同じ資料の場所の `shot.js.txt` `vid.js.txt`(`.js` にして使う。CSS だけの直しは、組み立て直さずに見える)
- `git worktree` の別の場所では、試しの土台が動かない(`__mhFirstTap` が2回登録される)。元の場所で枝を切り替える

## 宛て先
窓口 session_0113GBaCCe57vnmvsZ6f3TFr / ミハリくん66 session_0113GBaB9zZ4zcbHdXyfYu1X / マージ係 session_0113GBaEzqzjkcWnz7gTdYCx / ソウビくん7 session_0113GBaEmVpJRcSYvBNLy4cP
