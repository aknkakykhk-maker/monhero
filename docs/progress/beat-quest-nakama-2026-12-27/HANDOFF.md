# 引き継ぎ(エンくん → 次の担当・2026-12-27)

枝 `claude/beat-quest-nakama-enkun`(PR なし)。文脈が60万トークンを超えたので替わる。最初に `DODAI-5-MONOGATARI.md` → `CUTS.md` → `GUIDE-TABLE.md` を読む。

**できた事**: 第1〜3話の仲間になる流れ / 第4〜10話の戦いの前の行・武器の場面の順番 / 各話の終わりの行き先 / 押したら必ず反応 / 立ち絵 / 中庭の絵(`bq0_town_silent`)/ 第1話を短く / 選ぶ画面の1行の特徴 / 点検 N1・N3〜N6・N8・N15・N16・N18〜N20
**検査**: `par` で回した `tools/mode/beat-quest-*check.js` の結果は下の「検査」。`node tools/run-checks.js --changed` は、立ち絵を入れた後はまだ全部は回していない

検査の結果(12/27 22時ごろ): `tools/mode/beat-quest-*check.js` のうち orient と commit 系を除いた80本と `story-tap` が OK(うち5本は、直すか単独で回し直した後)。`commit-check` は立ち絵の前に OK・ほかの commit 系は `--changed` の途中まで。
`beat-quest-starter-flow-check.js` は単独で2回とも OK だが、ほかの画面の検査2本と同時に回した時に1回「⑤' 名前の窓が出る」で NG。重さのせいかは確かめていない

**残り**
1. 検査を全部(`run-checks.js --changed` は10分を超えるので裏で。2巡目は `--resume`)。`beat-quest-orient-check.js --part tate` が1回 NG(118秒・ほかの撮影と同時に回していた時)。単独で見直す
2. 第1話の始まり→戦い→仲間→名前と色を、横画面の動画で窓口へ(窓口の頼み・まだ)
3. 始まりから1戦目までの時間を前後で測る(まだ。枚数は 25 → 21、名前と色の窓2つは後ろへ移動)
4. 槍の「手に入れた」が2回になる件: アンナイくん2(`session_0113GBaAk4tHubEFYpBA6rZq`)の窓が出る時だけ、`beatQuestArmGiftScript(1)` の最後の行を出さない。窓を出すかを返すのは `beatQuestGiftWearOn(no)`(`39-beat-quest-arm-gift.jsx`・枝 `claude/annai-bq-first-guide`)。true の時だけ、お話の側の行を外す。読み返し(`read`)では外さない。あちらの枝を取り込んでから入れる
5. 取り込みで合わせる相手: ビークエくん138(`beatQuestStoryBegin` の `go()`・`started()` の切り替えの演出)/ ネイロくん2(`beatQuestStoryBegin` 数行・`BEAT_QUEST_STORY_MOOD`・音の印 `joinBeat` `joinGrass` `joinClap`)/ ハジメくん2(横向きボタンを選ぶ画面とお話に)
6. 点検 N7(選んだ直後の喜び。名前と色は後ろへ移ったので、選んだ子が前へ出る1枚はもうある)・N11(途中で閉じた時の再開の1行)・N17(実機の切り欠き)は未対応か未確認
7. ドラ・村長・下っぱは全身の絵が無く、お話では顔だけ。敵としての下っぱ隊長は出る
8. ほかのお話(イベント)の `holdMs` はそのまま。同じように待たせているので、直した方がよいかは窓口へ知らせる
9. 更新履歴は書いていない(体験版の項目は公開の担当が持つ・ビークエくん137)。遊び方(help.js)は直した

撮る道具: `tools/story-shots.js`(`LIST=ep1_pre,ep1_end1 PICKS=Tiger OUT=<フォルダ> SHOT_W=844 SHOT_H=390 PORT=49081 [ROT=1] node …`。出入口の番号は49000番台にする。8900番台は検査とぶつかる)

**音との取り込み**(ネイロくん2 `session_0113GBaBT6TKPyCZ3g5L3nks`・枝 `claude/neiro-bq-story-bgm`)
- ぶつかる所は2つ。両方残す: ①`data/assistants.js` の `beatQuestStoryLines` の最後の return(こちらは `beatQuestStandFill` → `beatQuestStarterApply(rows, cast)`、あちらは並べ終えた行を `beatQuestStorySoundOn` に1回通す)②`60-app.jsx` の `bq0MemoryRoute` の行(あちらの「`bq_ch数字_ep数字` で始まる物は全部」を採る)
- 音は文の頭で行を探す。取り込んだら `tools/mode/beat-quest-story-sound-check.js` を回し、「文が見つからない」が出た行を直す(第1話は短くして文が変わっている)
