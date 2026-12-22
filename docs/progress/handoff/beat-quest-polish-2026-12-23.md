# ビートクエストの質上げ 引き継ぎ(シアゲくん・2026-12-23)

社長の決定(窓口 12/23 05:59)でビートクエストは後回し。**窓口から声がかかるまで動かない。** 公開の印 `BEAT_QUEST_RELEASE` は false のまま。

## できている物(どちらも保留)

1. **#10599** 枝 `claude/beat-quest-ch5-6-painted-20261222`(先端 e4c1d74212): 第5〜12章の背景・攻撃の札・効果音。CI 緑・ミハリ2 OK・窓口 OK
2. **枝 `claude/beat-quest-ch5-6-rich-20261223`**(1の上・PRなし。中身は ca755c5903): 第5・6章の背景の描き直し。変更に合う検査471本と縦横の検査 OK・窓口 OK。写真は `docs/progress/beat-quest-ch5-6-rich-2026-12-23/`

## 続きの手順

1. #10599 の枝に最新の main を取り込む(`node tools/merge-main.js`)。`14-audio.jsx` の player.start の行が #10580(`from`)・#10585(`now`)とぶつかったら、全部の指定と `playSeFileAt` を残す。手本は枝 `claude/beat-quest-battle-fx`(ace43295)の 1533〜1535行。手で解いたら、その行だけミハリに見てもらう
2. 検査 → `node tools/ctx.js ci-turn push` → CI 緑でマージ係へ。入ったらジンくん2(枝 `claude/beat-quest-battle-fx`)へ1通
3. 2の枝に main を取り込み、検査・`gate` → PR → CI → マージ係へ
4. 印を入れて公開する前に、社長が通しで見る。印を真にする PR は、マージの前にミハリがもう1度見る。モンサク(#10585)は `bq_inn_room.jpg` を使う

絵を描き直す時の道具: `tools/mode/beat-quest-scenes3d/` と、上の写真のフォルダの `work/`(中のパスは作業した場所のままなので直して使う)
