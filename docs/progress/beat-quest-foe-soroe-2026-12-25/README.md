# ボスの技の描きこみをそろえる(2026-12-25・ビークエくん98)

比べ表(枝 `claude/beat-quest-e-soroe-20261225` の `docs/progress/beat-quest-e-soroe-2026-12-25/`)で「見劣りする」とした、第1章のボスの技を直す。公開の印は切のまま。動き・時刻・カメラは変えていない(下の「変わった所」の1つを除く)。サクセスの見た目は変わらない。

| 絵 | 中身 |
| --- | --- |
| `1-zengo.jpg` | 岩の手(大ハエタタキ・大でこぴん)・光線(親分大モッチ砲・ドクロビーム)・手形(超ガッチョ)の前後 |
| `2-zengo-atari.jpg` | 当たりの星(どすこい瞬撃・コンビネーション2つ・広場のワンツー)の前後 |
| `3-tate.jpg` | 縦390×844(後だけ) |

## 作り(`monster-hero/data/bout-moves/beat-quest-foes.js` の「サクセスから借りている技の、絵だけを…」から下)

- `lend(名前, 種族のファイル, 元の技, { map, add, over, mute })` … 元の振り付けをそのまま使い、絵(`map`)だけを替え、部品(`add`)を上に足す。`mute` は、元の細い線を描かない時刻
- `pzHand` … ペザンテの岩の手。立ち絵のすねと前腕の岩の肌を面に貼り、火のひび・苔・花(立ち絵の左肩から切り出し)をのせる
- `beam`・`hitBack`・`hitFront` に、青 B・赤 R・金 Y を足した。絵は `images/fx/battle/bq-power-beam?.webp`・`bq-power-starR.webp`(`node tools/mode/beat-quest-power-bake.js --what beamY,beamB,beamR,starR --inks Y,B,R`)
- `stars([[時刻, 強さ, 横, 高さ, 色], …])` … 何度も当たる技の、当たりの星
- 替える技の表は `39-beat-quest-bout.jsx` の `BEAT_QUEST_FOE_OWN`。ほかの敵と技の名前が同じ時は `BEAT_QUEST_FOE_SAME`

## 変わった所

- 親分大モッチ砲は、元が合成の光線の行で、絵だけの差し替えができない。振り付けを新しく書いた(のけぞって吸う → 撃つ。当たりの時刻は同じ)。カメラの寄り方が少し違い、撃つ敵の顔が最後まで画面に入る

## 確かめていない事

- iPhone の実機・音・重さ・動画。赤と金の光線は、まだどの技でも使っていない
