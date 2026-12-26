# 神殿の見積もりを結果とそろえた(2026-12-26・ウリバくん)

点検の報告 7・8・17・18・26・27。どれも直す前の main で再現してから直した。写真は左が前・右が後(縦390・縦320・下の段が横844)。
費用・経験値・もらえるポイントの計算は変えていない(見せ方と、止まった理由の文だけ)。

| 写真 | 何が変わったか |
| --- | --- |
| [`1fusion.webp`](1fusion.webp) | 「通常合体」と「限界突破して合体」を並べた表。ボタンにも到達Lv |
| [`2missing.webp`](2missing.webp) | 上限を少し超えるだけで限界突破を選べないとき、あといくつ要るか |
| [`3reincarnate.webp`](3reincarnate.webp) | 2回まとめて転生したときの内訳が2回ぶん |
| [`4offer.webp`](4offer.webp) | 指定した100ダイヤを使い切ったとき「足りない」と書かない |
| [`5offer-empty.webp`](5offer-empty.webp) | 入力前の「お布施後の所持」が0にならない |
| [`6offer-zero.webp`](6offer-zero.webp) | 0ダイヤのレベル指定が「+0 → Lv.1」と理由 |

検査: `node tools/masu/temple-quote-browser-check.js`・`node tools/masu/offering-check.js`。
