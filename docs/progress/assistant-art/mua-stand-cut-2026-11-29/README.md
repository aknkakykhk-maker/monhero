# みゅあの立ち絵が切れて見える(AT-2611E-119)の調べ(2026-11-29・助手部ナカヨシ)

## 結論: 絵は切れていない。切れて見えるのは画面での置き方

- 立ち絵 `images/assistant/stand-*/myua_*.webp`(ふだん・ハロウィン・カードマスター・サンタ)は、上・左・右のどの端にも体が触れていない(右端・左端の3列で不透明な行 0%)。
  `life-stand-edge-check.js` も OK(176枚)。バスト絵 `images/assistant/myua_normal.webp`・`myua_happy.webp`(1200×800)も端で切れていない
- 点検の「myua_normal/happy の右が縦25〜27%にわたって急に透明」は、画面の止め絵の上で測った値(枠で切られた所)
- いまの main で撮り直した止め絵: `battle-menu-pc-now.jpg`・`battle-menu-yoko-now.jpg`・`battle-menu-tate-now.jpg`
  - PC: 縦に細く高い左の列で、顔が列の幅いっぱいまで大きく写り、右の頬・耳・ツインテールが列の右端で切れる(顔の左寄りだけが見える)
  - 横・縦: 今の main では耳・顔は枠に入っている(縦は小さく全身が入る)

## 原因の場所

`monster-hero/src/parts/77-screen-rhythm-multi.jsx` の `RHYTHM_MODE_STAND_FACE` と `rhythmModeStandFacePlace`(モンヒロビート・モンヒロバトル・MFバトルカードの入口で共用の
`ModeSelectAssistantPanel`)。立ち絵は顔の長さ F で寄せ、「絵の下の端を枠の下まで届かせる」ために縦に細い枠では F が大きくなる。上限は枠の幅の 0.4 倍(w)だが、
みゅあは顔の横にツインテール・うさ耳・羽が広く、顔の長さの 0.4 倍の幅では頭の幅が列に入らない

## 直し方の案(どれも画面側。絵は替えない)

1. 縦に細い枠では「絵の下の端を枠の下まで届かせる」をやめ、頭の幅(顔の表の top〜chin と、目の高さの横幅)が枠に入る大きさを上限にする
2. 助手ごとの頭の幅の割合を顔の表(`ASSISTANT_LIFE_STAND_FACE*`)に足し、w をその割合で割った値を上限にする
3. PC の左の列を広げる(バトル部の画面の配置。AT-2611E-220 の「左は巨大な顔」とも重なる)
