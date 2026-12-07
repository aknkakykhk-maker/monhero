# 置き場の光をまとめる(2026-12-07・r1207-028 社長の選択 案2)

タクティクスバトルの置ける枠(data-slot-assignable)で止まらずに動いていた4本(枠全体の点滅 animate-pulse・光の粒 mhTwinkle・光の筋 mhShine・足元の輪 mhCircle)を、光の筋と足元の輪の2本にした。光の粒は止めた絵で残す。

何もしていないバトル画面の忙しさ(レイドバトル段階1・手動で放置90秒・Chromium 390×844・CPU 4分の1・3回ずつ):

| | 忙しさ | 動き続けるアニメ |
| --- | --- | --- |
| 前(置ける枠が4つ) | 58% | 45本 |
| 前(置ける枠が2つ) | 26% | 32本 |
| 前(置ける枠なし) | 17% | 19本 |
| 後 | 21% / 22% / 21% | 24〜25本 |

道具: `node tools/battle/battle-long-play-compare.js --only manual --secs 90 --every 45 --pace 100000 --anims`

止め絵(撮る道具 `tools/battle/raid-battle-view-shoot.js`。オートで数ターン進めた所): `raid-390x844-before.jpg` / `raid-390x844-after.jpg` / `raid-320x568-before.jpg` / `raid-320x568-after.jpg`
