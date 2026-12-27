# 引き継ぎ: ビートクエストの戦いの画面(ナラビくん3 → 次の担当)2026-12-28 未明

会話の文脈が50万トークンを超えたので替える。新しく作る物は無い。残りは **PR の CI を見て、マージ係へ渡す事** と **影の絵の差し替え**。

## 3本の今(入れる順)
| 順 | 仕事 | 枝 | OK | 残り |
| --- | --- | --- | --- | --- |
| 1 | EXを撃つ円陣(r1226-301) | `claude/beat-quest-ex-enjin`・PR #11228・先端 05b806956 | 済 | マージ係の束130。**先端を動かさない** |
| 2 | 山場の敵の影・字と帯を顔や足に掛けない(r1226-338) | `claude/beat-quest-foe-shadow`(1の上) | 影は社長 OK。字と帯の写真(`3-ji-ni-kakenai.jpg`・`4-waza4-chiisai.jpg`)は窓口の確認待ち | PR → CI 緑 → マージ係 |
| 3 | 合体技の一覧(r1226-306・331・340) | `claude/beat-quest-gattai-zukan`(1の上) | 社長 OK | PR → CI 緑 → マージ係。ぽっけの絵が来たら差し替え |

PR がまだ無い時は `node tools/ctx.js ci-turn push "題" --body-file <本文>`。1が main に入った後は `node tools/merge-main.js` で取り込む。

## 影の絵の差し替え(3)
- 届く場所: 枝 `art/inbox` の `tools/art-sources/beat-quest/combo-shadow/received/bq_combo_unknown.png`(窓口が知らせる)
- 差し替え: `node docs/progress/beat-quest-zukan-2026-12-27/dareka/make.js <届いた絵.png>` → 属性の色・?・印を焼いた7枚が `monster-hero/images/ui/beat-quest-combo/` に出る → `build.js` → `image-asset-check.js`
- 届いた絵は顔の場所が仮の絵と違うかもしれない。`?`(300,205)と印(300,345)の置き場所を見て直す。3体の技・320幅でも見る

## 確かめた事
- 1: CI 全部緑
- 2: 前の版で359本まで NG 0(途中で止めた)。最後の版の結果は、この下の「その後」か PR の本文を見る
- 3: 影をそろえる前の版で474本 NG 0。78組とも帯の言葉は2行まで・はみ出し0。体験版は2体3つ・3体1つだけ数える
- 本物の iPhone では見ていない

## 気をつける事
- 組み立て(`build.js`)は1分半かかる時がある。途中で切ると古い版や欠けた版が残り、撮った写真も検査も嘘になる。**最後の行に「起動時に読み込むファイル」が出たかを必ず見る**
- 別の作業用フォルダ(worktree)でブラウザの検査を回すと「`__mhFirstTap` has been already registered」で落ちる。`NODE_OPTIONS` の `--require` を、そのフォルダの `tools/ci/no-production.js` に替える
- 山場の敵の足の場所は `BEAT_QUEST_FOE_STAGE` の `foot`、低い画面の足の高さは `--fbb`(39-beat-quest-field.jsx)
- まだの技の影に、種族の絵や形を使わない(社長 r1226-331)。まだの技の並びも散らしてある
- main で落ちていた `beat-quest-story-skip-check` は、2と3の両方に同じ直しを入れた(ぶつからない)

## 相手
窓口 `session_0113GBaCCe57vnmvsZ6f3TFr`・マージ係 `session_0113GBaEzqzjkcWnz7gTdYCx`・ミハリくん58 `session_0113GBaBawV7XNoVNPQ83Snr`・ビークエくん139 `session_0113GBaE7DhC73CNbSuU3nec`(技の場面)

公開の印は切のまま・更新履歴とヘルプは無し。
