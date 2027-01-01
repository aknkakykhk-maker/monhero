# 引き継ぎ: キセカエくん2(ビートクエストの装備の見た目)→ 次の会話へ

- 枝 `claude/bq-kisekae-0101`(PR はまだ)。説明と写真は、同じフォルダの [README.md](README.md)
- 社長の決め(1/1): 替える画面は案B(r1226-839)・リボンはこの形(r1226-840)・**アクセの部位分けはこの案で進める(r1226-841)**
- **PR1(案B+リボン)は、枝 `claude/bq-kisekae-b-0101` で先に公開する。** この枝(`claude/bq-kisekae-0101`)は PR2 用

## PR2 でする事(この順)

1. PR1 がマージされた最新の main から枝を作り直し、この枝のコミット `540734e7`(部位・耳飾り)だけを載せる(案A/案Bの見本のコミット `c3e0e67b` は PR1 に入っているので載せない)
2. **丸い体のモンスターの背中の物を直す(r1226-841)**: スエゾーなどは、背中の太鼓・音叉が頭の上に乗って見える。もっと低く、体の後ろへ隠して「背負って見える」ように。場所は `BEAT_QUEST_WEAR_KIDS.Suezo.pin` の `backR`・`backL`(今は y 316)。28体の丸い体も同じ目で見る。直したら技の間(舌・食う・縦回り)も撮る
3. **太鼓と耳飾りが重なって、耳飾りが見えにくい(モッチー・ライガー・窓口の気づき)**: 両方付けた時は、太鼓を低くするか反対の肩へ回す
4. 残り28体: リボン(`pin.bow`)と `neck`・`chest`・`backR`・`backL`・`earR`・`earL` を `39-beat-quest-wear-kids.jsx` に1体ずつ。書いていない間は `beatQuestWearPlace` が体の表から仮の位置を作る。下見は `beat-quest-wear-sheet.js`(1体1秒)
5. ダンジョンから来た16品の見積もり(一緒に入れられるか)。品ごとに絵が1枚なので、`BEAT_QUEST_WEAR_GEAR` に1行ずつと、`beatQuestWearNameOf`・`beatQuestWearArtSrc` に読み方を足せば載る。下げる・留める形の物は軽い。胸当て・冠・爪・腕輪は曲げる点の表が要る
6. 更新履歴・ヘルプ(耳飾りの新しい絵の1件も、ここでまとめる)→ 前後の写真を社長へ → PR。**マージは窓口**。28体の公開の印(`parts.json` に kids を入れる)は別の合図

## 気をつける事

- リボン・部位・耳飾りの絵には印が無い。マージすると、先の3体にすぐ出る
- `run-checks.js --changed` は浅い取得では動かない。先に `git fetch --depth=50 origin main`
- `tools/build.js` は40秒〜2分。CSS だけ詰める時は `beat-quest-mirror-shots.js --css`
- 全技の撮影(`beat-quest-wield-shots.js --moves`)は、`--party Tiger:sword` のように1体ずつに分けて並べると速い
