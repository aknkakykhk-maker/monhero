# 印を全部入れた形で見つけた、ビートの崩れの直し(2026-12-23 ダン)

公開の日の形(印10個入り)でビートの検査317本を手元で回し、見つけた物。前と後: [`before-after.webp`](before-after.webp)

## 直した崩れ(公開前に入れたい)

| 画面 | 起きていた事 | 直し方 |
| --- | --- | --- |
| みんなで遊ぶ部屋の難易度えらび | SINGULARITY の札の1段(32px)が増えて、「準備完了」が画面の下へ切れる。390×844 のホーム画面から開いた iPhone で 30px・320×568 で 12px。横(844×390)は SINGULARITY の札の下が切れる | SINGULARITY がある曲の時だけ、高い縦はジャケットを小さく・低い縦は見た目の列と「準備完了」を低く・横は段のすき間を狭く |
| 部屋の曲選び(高さ 621〜700px の縦。iPhone の Safari の大きさ) | 曲の一覧が 45px しか見えない | 同じ条件の時だけ、ジャケットを小さく・錠の説明を1行(幅の狭い端末は札の錠だけ)に。375×667 で 90px |
| 部屋の曲選び(横) | 2行になった席の吹き出しが、席の札の下へ 10px はみ出して曲の一覧に重なる | 札の下の辺にそろえ、上へ伸ばす |
| ビートダンジョンの落とし物・結果(横) | 「縦画面」のボタンが左上へ 12px はみ出す | 右上に浮かせる決まりを、新しい見た目でも効かせる |

どれも `monster-hero/src/parts/42-refresh-f.jsx`・`42-refresh-f-dungeon.jsx` の決まりだけで、印が切の間は何も変わらない。

## 検査だけを直した物(前の画面の開き方・並びのままだった)

`rhythm-clear-view` `rhythm-slide-rise` `rhythm-sky-over-line`(公開した後の版でも「切」の画面と見比べられるように、演奏を開く部品 `lib/rhythm-play-session.js` に印を選ぶ口 `flags` を足した)
`rhythm-forced-rotation` `rhythm-dungeon-v2` `rhythm-effect-amount` `rhythm-option-choice-fit` `rhythm-option-wide-layout` `rhythm-portrait-play-modes`
`rhythm-landscape-layout` `rhythm-run-progress` `rhythm-song-list-scroll` `rhythm-tutorial` `rhythm-multi-layout`
