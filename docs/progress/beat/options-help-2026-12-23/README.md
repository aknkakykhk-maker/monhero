# モンヒロビートの設定のヘルプを、公開の日の画面に合わせる(2026-12-23 ダン)

新しい設定の画面(`42-refresh-f-options.jsx`)で56個の項目の名前が変わるのに、ヘルプと画面の「?」の説明は前の名前のままだった。
だれの予定にも入っていなかったので、窓口・シラセくん2と相談してビート部で直した。前と後: [`before-after.webp`](before-after.webp)

## 直した物

| 物 | どう直したか | 印が切の間 |
| --- | --- | --- |
| ヘルプ18頁・99か所 | 印 `homeRefresh` で前と後の段落に分けた(刃・光・SINGULARITY などの印が付いている段落は、その場で直した) | 1字も変わらない |
| 設定の画面の「?」・項目の下の一言 | 出す時だけ、前の名前を新しい名前に替える(`RBTO_WORDS`)。元の文は前の画面と共通なので変えていない | 前の画面のまま |
| 鑑賞のオプションの「描画方式」「視点演出」 | 新しい見た目では、演奏の設定と同じ「道の形」「カメラの動き」で出す | 前の名前のまま |
| 演奏の結果の助言「タイミング調整」 | 新しい見た目では「タイミング」 | 前の文のまま |
| 助手の案内(見た目の設定)8本 | 前の画面でも新しい画面でも合う言い方にした | 言い方が変わる |
| 設定の画面の「閉じる」が2行に折れる・320 幅で「おまかせ」が切れる | 折らない・狭い画面では字を1段下げる | 前の画面には無い |
| ヘルプの項目が、頁の途中から始まる | 開いたら頭から・一覧へ戻ったら元の場所(本編のヘルプと、モンヒロビートの遊びかた) | **切でも直る** |

直した頁: `rhythm-options` `rhythm-options-controls` `rhythm-note-start-position` `rhythm-quiet-during-play` `rhythm-mode` `rhythm-mode-select` `rhythm-demo-song`
`rhythm-hell` `rhythm-singularity` `rhythm-note-types` `rhythm-judgment` `rhythm-countdown` `rhythm-score-rank` `rhythm-life` `rhythm-play-screen` `rhythm-notes-and-effects`
`rhythm-multi` `rhythm-ranking`

「2026-09-12にタップ音を大きくしました」と「ひし形の色」の段落は、公開後は出さない(前の話・新しい画面に無い印のため)。

## 見張る検査

- `tools/mode/rhythm-options-help-check.js` … ヘルプの表と設定の画面の、棚・項目の名前と並びが同じか。前の名前がビートの頁に出ないか
- `tools/ui/rhythm-options-refresh-check.js` の④-3 … 設定の画面の「?」を全部開いて、前の名前が出ないか
- `tools/ui/help-scroll-top-check.js` … ヘルプの項目が頭から始まるか・一覧へ戻った時に元の場所か

設定の項目の名前を変えた・足した時は、`help.js` の `rhythm-options` の表も直す(直さないと検査が止める)。

## 公開が落ち着いたら

`help.js` の `unreleasedFlag:'homeRefresh'` の段落(前の画面の文)を消し、`releaseFlag:'homeRefresh'` を外す。

## 見ていない所

みんなで遊ぶ部屋の中・ビートダンジョンのヘルプは、ボタンの名前が部品にあるかだけを見た。新しい画面を開いての突き合わせはしていない。
