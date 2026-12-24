# 助手の顔アイコンの作り直し(2026-12-24・r1223-416・417・432)

社長の選択は「案B 助手の色の枠」。あつ・ももの表情が、大きい絵の表情に変わることも伝えた上での選び。

- `sample.jpg` … 選んでもらった見本(いま・案A・案B)。枠と地の値は `plan-a.css`・`plan-b.css`
- `list.jpg` … 全員 × 表情 × 衣装の 212枚(80px・40px・24px)
- `before-after.jpg` … 実際の画面の前と後(お知らせ・会話・ミッション・サクセス・助手ライフの家)。お知らせは着替えの札だけを上に集めて撮った

## 作り方

- 切り出し: `python3 tools/assistant/face-icons-cut.py --write`。切る場所は `tools/assistant/face-icons-crops.json`(1枚ずつ)。絵は描き直さず、切る・縮めるだけ。背景は透明のまま
- あつは、マーケットの顔アイコン `images/breeder-icons/atsu_<表情>.png` も同じ絵にそろえる(`atsu-check.js`)
- 地の色: `tools/site-source.html` の「助手の顔アイコンの地」1か所。絵の道で選ぶので、どの画面で出しても付く。ももすけだけ、淡い髪が沈まないよう濃い紫
- 枠: `21-assistant.jsx` の `AssistantFace`(枠の色は渡された差し色)。お知らせの丸は `51-news-board.jsx`
- 焼き込まなかった理由: 影で隠す話し手(`who.secret`)が四角く塗りつぶされ、丸く切る場所で枠が欠けるため
- 寝顔の重ね位置(`ASSISTANT_LIFE_SLEEP_EYES_FACE`・ドラの眼鏡)も、同じ切り方へ移した
