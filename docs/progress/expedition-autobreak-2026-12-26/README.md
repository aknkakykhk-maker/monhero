# 遠征の受け取りの前に、自動限界突破をする(2026-12-26・r1226-083)

写真は「前」と「後」の並び(仮の保存・手元の Chromium。iPhone の実機と WebKit では見ていない)。撮る道具は `shoot.js`、検査は `tools/run/expedition-autobreak-check.js`。

| 写真 | 大きさ |
| --- | --- |
| [`tate390.webp`](tate390.webp)・[`tate320.webp`](tate320.webp) | 縦 390×844・320×568 |
| [`yoko844.webp`](yoko844.webp) | 横 844×390 |

- **計算**: `45-expedition-core.jsx` の `expeditionBondPlan` 1つ。受け取る前の画面も、`claimExpedition` が書く値も、ここから出す
- **順番**: 取り分が入るまで「上限まで入れる → 1回突破」→ 入らない分はほかへ → 誰にも入らない分が残る時だけ、さらに突破 → 配った後に上限のモンスターは1回突破(いつもの周回と同じ)
- **条件・費用**: `buildAutoRepeatBreakthroughs` のまま(個体の設定・ブリーダーLvの半分・残す数・Lv.400)。突破しても入る場所が増えない時は払わない
- **保存**: 絆・ダイヤ・虹のプシュケー・たまった周などを、1つの `saveStoredValuesOrRollback` で書く。前は受け取りと突破が別だった
- **「全部なら」の行**: 周の数を減らしている時だけ、「全部受け取る」で使う数を出す
