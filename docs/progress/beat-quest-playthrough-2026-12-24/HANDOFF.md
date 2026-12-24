# 引き継ぎメモ: ビートクエストの通しの点検(ビークエくん19・2026-12-24 19:40)

## いまの状態(マージできたかは `gh api repos/aknkakykhk-maker/monhero/pulls/<番号>` で見る)
| 物 | 枝 | 残り |
| --- | --- | --- |
| 1本目: 戦いの場所・勝った後のお話の背景・点検の道具 | `claude/beat-quest-story-scene-20261224` = #10738 | 社長 OK(r1223-456)。CI は緑。マージ係へ渡してある |
| 2〜4本目をまとめた物: 付けた名前・EX と合体技の説明・見た目のずれ(r1223-457)/ 道中の敵の表(r1223-458)/ クリティカルの説明を短く(r1223-489)・武器のヘルプを今の仕組みに | `claude/beat-quest-short-words-20261224`(1本目も含む) | `ci-turn push` で PR にして、CI が緑になったらマージ係へ番号と先端。#10738 が先に入る |

`claude/beat-quest-name-dye-20261224` と `claude/beat-quest-minions-20261224` は、まとめた枝に全部入っている。PR にしない。

マージ係は session_0113GBaEzqzjkcWnz7gTdYCx。

## 次の人がする事
1. まとめた PR をマージまで通す
2. main に入った後、通しをもう1周(README の「もう一度回す時」)。15がクエストバトルの手下を、13がビートラッシュの手下を確かめる約束になっている
3. 一覧(README)でまだ直していない物の持ち主を見る: 6・7・10 は15へ伝えた。9は15が直した(15の枝)

## 返事待ち・約束
- 数字の担当(21の次の人): 新しい武器の技を持った隊での手ごたえ。頼みは21のメモ(枝 `claude/beat-quest-equip-table-20261224` の `docs/progress/handoff/beat-quest-21-2026-12-24.md`)にある。周回には第8話のミミックは出ない(15の返事)ので、周回の心配は無い
- 27(session_0113GBaDRdCXrzoiL7wcwfDq): `beatQuestStoryLines` の `seg(pick('end'), mEnd);` を、27の枝 `claude/beat-quest-gift-replay-20261224` も変えている。**後からマージする方が合わせる**。形: `const from = out.length, after = gift('after'); seg(after, mEnd, 'after'); seg(pick('end'), after.length ? null : mEnd);` の下に、1本目の `if (which === 'end' && …)` をそのまま置く。第2章の台本が決まったら、手下を同じ表(`BEAT_QUEST_STORY_MINIONS`)へ足す

## 分かった事
- 技・EX・合体技の場面の背景は、戦いと同じ `beatQuestStoryBattleBgStyle(b)` から引く。`battle-bg.png` を直に書くと、そこだけ草原のままになる
- 通しを3画面同時に回しながら検査を4組で回すと、メモリ不足で止まる。検査の間は1画面だけにする
- `ci-turn push` で待つ間に枝へコミットすると、列から外れる
- main を取り込んだ後に `run-checks.js` が「基点に配信ファイルがありません」で止まったら、`tools/out/site-revisions/<版>` の古い控えを消して打ち直す
- 見つけた保存の不具合は0件
