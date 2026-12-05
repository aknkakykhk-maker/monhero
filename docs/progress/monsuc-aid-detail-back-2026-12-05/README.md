# モンサクの助手の詳細ページに「← 戻る」(r1205-060)

社長 2026-12-05 21:22 本番 iPhone「戻るがない」。窓の下の「閉じる」が、画面の下に固定の「〜編にする ▶」に隠れていた。

- 戻るを見出しの左上へ(薄い板・44px・`data-msx-aid-detail-close`)。下の「閉じる」は外した(出口は1つ)
- 本文の下に固定のボタンの高さ + 切り欠きの分の余白(`calc(64px + env(safe-area-inset-bottom))`)
- 確かめ: `node tools/success/monsuc-aid-select-shoot.js`(390×844・320×568・iPhone 13 を名前で真似て page.tap。3人とも)

| 前(iPhone 13・下まで送った所) | 後 |
| --- | --- |
| ![](before-iphone-mua-bottom.png) | ![](after-iphone-mua-bottom.png) |

後: 320×568 きき ![](after-320-kiki-top.png) / 390×844 あつ ![](after-390-atsu-top.png)
