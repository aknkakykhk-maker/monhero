# M/B管理の「放牧設定」「AUTO設定」の絵(r1223-196)

- **決まり(r1223-250): 放牧・AUTO とも案A**
- 案A: 放牧=赤い小屋と白い柵 / AUTO=かみ合う歯車2つ(おすすめ)
- 案B: 放牧=木の柵と干し草 / AUTO=歯車の中に進む印
- 放牧と AUTO は、A と B を混ぜて選べる。ほかの5つは `ui-finish-2026-12-24/plan-mb-icons.webp` の案の絵
- 写真(左か上から いま・案A・案B): `zoom.webp` 下の段の拡大 / `tate-390.webp` / `tate-320.webp` / `yoko-844.webp`。Chromium で撮影(iPhone の WebKit では未確認)。助手の台詞と「来ています」の札は開くたびに変わる物で、直しとは関係ない
- 作り方: `tools/ui/item-models/mb.py`(ほかの品物と同じ光・角度・素材)。前の絵は道具で起こした線の印(`GAME_MARKS` の home・turn)で、社長やぽっけの絵ではない
