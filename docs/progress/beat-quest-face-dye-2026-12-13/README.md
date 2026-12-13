# ビートクエストのマスモンの絵: 顔をそろえ、染めを反映する(2026-12-13・ビート部テンポ)

社長(iPhone 縦の写真2枚)「モンスターが全身だったり顔アイコンだったり／染色が反映されてない」。公開の印は切ったまま。

## 原因
- 選ぶ窓の札(80-screen-rhythm-quest.jsx `BeatQuestMemberArt`): 色のある育てたマスモンは全身の染め絵(`DyedMonsterImage`)、色の無い子と種族は顔アイコン、と出し分けていた → 全身と顔がまざる
- 入口の立ち絵(`beatQuestStandSrc`)・マスモンの枠の顔(`beatQuestFaceSrc`)・戦いの画面の番の順と隊の顔は、種族の絵をそのまま出していて、色を見ていなかった
- ネオかどみうむの茶色の四角: 手元(Chromium)では再現しなかった(剣士モッチーに茶色を塗ったまねでは正しく出た)。今までの染め絵は、焼けるまでのあいだ「元の絵 + 部位ごとの染め絵を CSS のマスクで重ねる」形で出す。iPhone の Safari でマスクか染め直しが効かないと、四角い染め絵が1枚そのまま見える見込み。直した後はどの子も canvas に焼いた1枚の絵だけを出すので、この重ねる形は使わない

## 直したこと
- `BeatQuestFace`(顔)・`BeatQuestBody`(全身)を足した(80-screen-rhythm-quest.jsx)。どちらも染めた色のまま、**出す大きさで焼いた1枚の絵**
  - 顔は本編の顔アイコン(`MonsterFaceImage`)と同じ切り取りの範囲(`MONSTER_FACE_CROP`)。本編は原寸の全身を焼いてから切るが、ここは顔が出す大きさになるぶんだけの全身を焼いて切る
  - 焼く関数は #9821 の `_bakeDyedMonsterCanvasRaw` / `bakeDyedMonsterCanvas`(原寸を ImageBitmap で読み、焼き終えたら手放す)。焼くのは1枚ずつ順に(30体を同時に原寸で広げない)。焼き場所の canvas はその場で大きさ0
- 使った所: 選ぶ窓の札・入口の立ち絵とマスモンの枠の顔・戦いの画面(隊の顔・番の順・攻撃の場面の絵)・技セットと装備の窓の顔・装備と覚醒の画面の全身

## メモリ(Chromium・GC のあと・描画の実 = 描画のプロセス − 通信の記録の見かけ・MB)
```
直す前(390x844)
390x844: 選ぶ窓 前 描画の実 187MB(絵 379・canvas 6・malloc 94)→ 開く 198MB(絵 467・canvas 4・malloc 110)→ 閉じる 167MB(絵 467・canvas 0・malloc 80)
直した後
390x844: 選ぶ窓 前 描画の実 189MB(絵 378・canvas 6・malloc 93)→ 開く 205MB(絵 386・canvas 8・malloc 114)→ 閉じる 166MB(絵 386・canvas 0・malloc 80)
320x568: 選ぶ窓 前 描画の実 182MB(絵 376・canvas 6・malloc 87)→ 開く 193MB(絵 382・canvas 8・malloc 94)→ 閉じる 166MB(絵 382・canvas 0・malloc 80)
844x390: 選ぶ窓 前 描画の実 183MB(絵 376・canvas 6・malloc 85)→ 開く 179MB(絵 382・canvas 4・malloc 88)→ 閉じる 166MB(絵 382・canvas 0・malloc 83)
```

止め絵: shots/(before-* は直す前の 390・after-* は 390/320/844。pick = 選ぶ窓・hub = 入口・battle = 戦い)
撮り方: `node docs/progress/beat-quest-face-dye-2026-12-13/shots.js --out <フォルダ> --tag after --battle`(計測用のブラウザの中だけに、見る印・全種族の染めた育てたマスモン・染めた3体の隊を入れる)
