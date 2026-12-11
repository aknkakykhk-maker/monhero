# ビートP交換所の品物の一覧を広く(r1211-034)

社長「選択欄が狭い」(スマホ縦)。前は 助手のひとこと・所持ビートPの絵・タブ4列×3段 が上に固まり、品物は下の狭い枠だけで送られていた。
2回目(社長「中途半端なマーケット画像出すくらいならないほうがよくない？」): 市場の絵の帯をやめ、所持ビートPを細い1行にした。

## 直し方

- **縦**: 助手のひとこと・所持ビートPの行・タブも品物と一緒に上へ流れる。**タブだけ上に貼り付く**(見出しと戻るは今までどおり固定)
- **所持ビートP**: 絵の帯をやめて細い1行(高さ 44px)。助手のひとことの「たたむ/開く」はその行の右へ(たたむと「開く」のためだけの段が無くなる)
- タブを替えたら、その品物の先頭から(タブが貼り付いた所まで送ってあれば、タブのすぐ下へ戻る)
- **横(低い画面)**: 左に帯とタブ・右に一覧の2列のまま。所持の行は縦と同じ形

| | 前 | 後 |
| --- | --- | --- |
| 390 曲・開いた所 | ![](before-390-song.png) | ![](after-390-song.png) |
| 390 曲・送った所 | ![](before-390-song-mid.png) | ![](after-390-song-mid.png) |
| 320 曲・開いた所 | ![](before-320-song.png) | ![](after-320-song.png) |
| 320 曲・送った所 | ![](before-320-song-mid.png) | ![](after-320-song-mid.png) |
| 320 円盤石・送った所 | ![](before-320-disc-mid.png) | ![](after-320-disc-mid.png) |
| 横 曲 | ![](before-yoko-song.png) | ![](after-yoko-song.png) |

ほか: `after-390-disc.png`・`after-390-disc-mid.png`・`after-320-disc.png`(円盤石)/ `after-320-folded.png`・`after-yoko-folded.png`(ひとことをたたんだ所)

撮り方: `[SHOT_SCROLL=mid] node tools/browser/visual-shoot.js --only market-event,market-event-song,market-event-folded --sizes tate,tate-s,yoko`
