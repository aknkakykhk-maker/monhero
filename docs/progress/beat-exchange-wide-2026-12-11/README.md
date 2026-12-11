# ビートP交換所の品物の一覧を広く(r1211-034)

社長「選択欄が狭い」(スマホ縦)。前は 助手のひとこと・所持ビートPの絵・タブ4列×3段 が上に固まり、品物は下の狭い枠だけで送られていた。

## 直し方(案①)

- **縦**: 助手のひとこと・所持ビートPの絵・タブも品物と一緒に上へ流れる。**タブだけ上に貼り付く**(見出しと戻るは今までどおり固定)
- タブを替えたら、その品物の先頭から(タブが貼り付いた所まで送ってあれば、タブのすぐ下へ戻る)
- **横(低い画面)**: 左に帯とタブ・右に一覧の2列のまま(変えていない)

| | 前 | 後 |
| --- | --- | --- |
| 390 曲・開いた所 | ![](before-390-song.png) | ![](after-390-song.png) |
| 390 曲・送った所 | ![](before-390-song-mid.png) | ![](after-390-song-mid.png) |
| 320 曲・送った所 | ![](before-320-song-mid.png) | ![](after-320-song-mid.png) |
| 320 円盤石・送った所 | ![](before-320-disc-mid.png) | ![](after-320-disc-mid.png) |
| 横 曲 | ![](before-yoko-song.png) | ![](after-yoko-song.png) |

ほか: `after-390-disc-mid.png`(390 円盤石・送った所)・`after-320-song-to-item.png`(曲を下まで送ってアイテムへ替えた所)

撮り方: `SHOT_SCROLL=mid node tools/browser/visual-shoot.js --only market-event,market-event-song --sizes tate,tate-s`
