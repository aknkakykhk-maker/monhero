# 引き継ぎ: ビートクエストの戦いの画面(ナラビくん3 → 次の担当)2026-12-28 未明

会話の文脈が50万トークンを超えたので替える。残りは **PR の CI を見て、マージ係へ渡す事**・**影の絵の差し替え**・**一覧の見た目を作り直す見本(r1226-343)**。

## 3本の今(入れる順)
| 順 | 仕事 | 枝 | OK | 残り |
| --- | --- | --- | --- | --- |
| 1 | EXを撃つ円陣(r1226-301) | `claude/beat-quest-ex-enjin`・PR #11228・先端 05b806956 | 済 | マージ係の束130。**先端を動かさない** |
| 2 | 山場の敵の影・字と帯を顔や足に掛けない(r1226-338) | `claude/beat-quest-foe-shadow`(1の上) | 影は社長 OK・字の写真(`3-ji-ni-kakenai.jpg`)は窓口 OK。帯の写真(`4-waza4-chiisai.jpg`)だけ確認待ち | PR → CI 緑 → マージ係 |
| 3 | 合体技の一覧(r1226-306・331・340) | `claude/beat-quest-gattai-zukan`(1の上) | 社長 OK | PR → CI 緑 → マージ係。ぽっけの絵が来たら差し替え |

PR がまだ無い時は `node tools/ctx.js ci-turn push "題" --body-file <本文>`。1が main に入った後は `node tools/merge-main.js` で取り込む。

## 次の仕事: 一覧の見た目を作り直す見本(社長 r1226-343「合体技の画像が帯とかそのへんしょぼいまま？」)
**まだ手を付けていない。** 3 の PR はそのまま出してよい。見本を先に見せ、OK の後に次の小さい PR で入れる。窓口の見立ては4つ:
1. **絵**: どの技も同じ草原に立ち絵を並べただけで、技の絵になっていない → 編み出した技(体験版の4つ d01・d02・d05・t01)は、その合体技の動画の「決めの瞬間」の1枚を大きく敷く。技ごとに背景も色も違う形に。升の小さい絵も、同じ場面から寄りで。顔と武器が名前や「見る」に隠れない・端で切れない・つぶれた体や透けて二重のコマは使わない
2. **効果の帯**: 赤と緑のべた塗り → 戦利品の案A・結果の画面と同じ手描きの素材(木・紙・金の縁)に。左に効果の絵の印(攻撃・守り・回復・強化)、右に大きい数字。攻めと助けの違いは縁と印で
3. **「攻め」「合わせ」・「見る」・NEW**: 四角いだけの札をやめ、ゲームのほかの印(おすすめの金の飾りなど)とそろえる
4. **まだの技の後ろの紫の丸い光**: 霧や舞台の幕など、絵の質感のある物に
- 出す物: 横844・縦390 の、編み出した技1つ・まだの技1つ・一覧。先に「前」と並べた1枚を窓口へ
- 新しい絵が要れば、ぽっけに頼む物を1つの表にして便で(大きさ・枚数・使う所)。いまある素材で足りるなら、それで
- 手がかり: 合体技の場面は `39-beat-quest-ex-show.jsx`(`BEAT_QUEST_COMBO_LOOK`・`beatQuestExPlan`)。効果の行は `beatQuestFxRowOf` の `ic`(guts・life・guard・up・down・stop)が印に使える。帯は一覧・「編み出した!」で同じ部品 `BeatQuestComboFx`。戦場の絵の素材は `images/ui/beat-quest-battle/`
- 撮る道具: `docs/progress/beat-quest-zukan-2026-12-27/shoot-gattai.js`(使い方は README)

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
