# 引き継ぎ: キセカエくん2(ビートクエストの装備の見た目)→ 次の会話へ

- 枝 `claude/bq-kisekae-0101`(PR はまだ)。説明と写真は、同じフォルダの [README.md](README.md)
- **いま待っている物: 社長の返事(窓口から届く)** ①替える画面は案A・案Bのどちらか ②リボンの位置と大きさ ③アクセの部位の散らし方

## 返事が来た後にする事(この順)

1. 選ばれた案を本体に入れる: `39-beat-quest-gear-mirror.jsx` の `BEAT_QUEST_MIRROR` を `'A'` か `'B'` に。使わない案の書き方と CSS、`window.__mhBeatQuestMirror`、`39-beat-quest-gear-board.jsx` の古い `detail` を片付ける
2. `beat-quest-gear-board-check.js` に、候補を押すと姿が替わる・続けて押しても前の候補が残らない・保存の表示の設定が変わらない、を足す
3. 残り28体: リボン(`pin.bow`)と、首もと・胸・背中・耳(`pin.neck`・`chest`・`backR`・`backL`・`earR`・`earL`)を `39-beat-quest-wear-kids.jsx` に1体ずつ。書いていない間は `beatQuestWearPlace` が体の表から仮の位置を作る。下見は `beat-quest-wear-sheet.js`(1体1秒)
4. 最新の main を取り込み、更新履歴・ヘルプ(耳飾りの新しい絵の1件も、ここでまとめる)→ PR。**マージは窓口**。28体の公開の印(`parts.json` に kids を入れる)は別の合図

## 気をつける事

- リボン・部位・耳飾りの絵には印が無い。マージすると、先の3体にすぐ出る
- `run-checks.js --changed` は浅い取得の会話では動かない(配信の基点の履歴が要る)。検査は名指しで回した
- `tools/build.js` は40秒〜2分。CSS だけ詰める時は `beat-quest-mirror-shots.js --css`
- 全技の撮影(`beat-quest-wield-shots.js --moves`)は、`--party Tiger:sword` のように1体ずつに分けて並べると速い
- 写真 A・B は、部位を散らす前に撮った物(アクセが腰に出ている)。案が決まったら撮り直す
