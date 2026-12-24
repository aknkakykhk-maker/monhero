# ビートクエスト: 武器の技の「効果の見え方」と技の割り当て(2026-12-24・ビークエくん12)

公開の印は切。社長 r1223-394「この方向で残りも」。

| 物 | 中身 |
|---|---|
| [`sample-4.mp4`](sample-4.mp4) | はじめの見本4つ(強化・弱体・回復・ひるませる) |
| [`effects-12.mp4`](effects-12.mp4) | 残り12: 守りの強化・毎ラウンド回復・復活・強化/弱体が延びる・強化を使い切る・弱体を刈り取る・攻撃ダウン・属性の弱み・かばう・守りの幕・ガッツ |
| [`chapter1-moves.mp4`](chapter1-moves.mp4) | ライガー・スエゾー・モッチーの代表6本 → 染めた子2本 → 「短く」→「なし」。コマは [`frames-chapter1.jpg`](frames-chapter1.jpg) |
| [`ASSIGN.md`](ASSIGN.md) | 31体 × 武器20種の技の名前 |

- 部品: `39-beat-quest-aura.jsx`(土台・4種・長さの3段・「なし」の札)・`39-beat-quest-aura-more.jsx`(12種)・`39-beat-quest-arm-moves.jsx`(名前の表)。舞台 `56-monsuc-boutfx-stage.jsx` の `opt.layer` へ渡す。渡さないサクセスは今までどおり
- 長さ: ふつう 2秒まで・短く 0.95秒まで・なし 0.9秒。切り替えのボタンと保存は別の担当(`BEAT_QUEST_FX_LEN.pick` に関数を入れる)
- 重さ(検査機・1コマを描く時間・効果なしの同じ技と比べて): いちばん重い強化で 1.42倍・ひるませる 1.40倍、ほかは 0.9〜1.4倍。「弱体」は 1.44倍。iPhone ではまだ
- 撮り直し: `node tools/mode/beat-quest-fx-foe-sheet.js --out <dir> --ally Mocchi --arm baton --steps [--ready] [--dyed] [--tier 5] [--fx short|none]`
- まだ: 防ぐ番に使う支える技(鈴・笛・扇・魔導書)は前の場面のまま / 敵の技の「短く」は舞台の技だけ効く
