# 円盤石のはまる枠「石の輪と金の爪」(2026-12-26 r1226-056・r1226-068)

社長が選んだ外の絵の元(1254角・透過)。`art/inbox` の `received/` から、そのまま写した物。

- `received/frame-2-lit.png` 光っている枠 / `received/frame-2-unlit.png` 消えている枠。違うのは溝の中(穴の中心 (618,622) から半径496〜566)の色だけ
- 配る形への書き出し: `python3 tools/boot/door-frame-build.py received/frame-2-unlit.png received/frame-2-lit.png --write`(先に2枚のずれを測る)
- 出す所: `tools/site-source.html` の `.bd-seat`(消えている枠)・`.bd-ring`(光っている枠を12時から出す)
