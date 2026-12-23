# 技を1つずつ作る手引き(モンサクの新しい試合)

社長 12/23「手を抜かないで」「この出来で広げる」。基準の動画: `docs/progress/monsuc-bout-20261222/13-seven-moves-stronger.mp4`。

## 分担と置き場所
- 1なかま1ファイル `monster-hero/data/bout-moves/<なかま>.js`(`MSX_FX_MOVES.<なかま> = { '技の名前': { … } }`)。手本は `ham.js`・`ghost.js`・`illumine.js`・`suezo.js`・`kuromy.js`
- ワザミ: mocchi・kenshi・eiki・plant・melody・kuromy・kyubi・yggdrasil / ワザオ: tiger・pixie・pandora・zan・illumine・undine・ark・monol / エンシュツ2: ham・golem・suezo・ghost
- 触るのは自分のなかまのファイルだけ。共通の部品(`56-monsuc-boutfx-*.jsx`)はエンシュツくん2だけが直す。欲しい物・おかしい所は1通で知らせる
- 似た技の組は `docs/progress/monsuc-bout-20261222/MOVES-SPLIT.md`。技ごとの「何が起きるか」は `TECHS.md`
- 同じ名前の技でも、なかまが違えばその子の体で別に作る。モッチ砲3つは決まり。触らない

## 出来の決まり
- 技の名前とその子の体から「何が起きるか」を1行で決め、技の上の `//` に書く。ほかの技と、構え・当たり方・相手の飛び方・見せ場のどれかが違うこと。色と大きさだけの違いは不可
- 体から出す。拳や足だけを浮かせない。腕・尾・翼は立ち絵から切り出してのばす(`MSX_FX_LIMBS`+`limb`+`msxLimb`)か、体ごと動かす・残像で見せる。社長の絵は描き直さない
- 火・雷・氷・紫の爆ぜは、名前がはっきりそう言う技だけ。技の色と後ろの色を同じにしない
- 重さは rank で決まる(1 < 2 < 3 < 4・5)。弱い技でも、止め・へこみ・砂は付ける
- 白い全面の光・くり返す点滅は使わない。相手の顔・数字・会場を 0.3秒より長く隠さない

## 書き方
- `k` 攻め手 / `rx` 相手 / `cam` カメラ。`'時刻 形… 速さ | 時刻 …'`。時刻は当たり=0 の ms。形の文字は `56-monsuc-boutfx-show.jsx` の「振り付け」。`cam` は x 寄り(0.3 = 1.3倍)・d 見る所(0 攻め手〜1 相手)・y 高さ
- 最後の形はもとの場所・もとの姿へ戻す。`s`・`v` は整数で終える。`len` = 当たりから戻り終わるまで(1000〜1250 が目安)。速い再生では自動で縮む
- `limb: [はじめ, 終わり]` = 腕を抜いた体にする間 / `stop` 止める長さ / `hy` 当たる高さ(へこむ所)/ `m: [0, …]` 続けて当たる時刻 / `far: 1` その場から出す技 / `rel` 放つのは当たりの何ms前か / `sky` 大技の後ろの色 / `marks` 音を付ける瞬間
- `marks` は1回 `gust: 120`・何回も `roll: [560, 760]`・続く物は `skid: 130, skidEnd: 600`
- `p: [{ f: (c, S, q) => { … }, b: … }]`。f = 手前 / b = 2体の奥。q = 当たりからの ms。乱数は使わず `msxHs(番号)`。`hit: 1` を付けた部品は、よけられた時は出ない。使う絵は `'名前'` で書けば自動で用意される
- S: ax・tx 2体の足もとの x / ah・th 背 / aw・tw 半分の幅 / d 向き(1 か -1)/ G 地面 / c [明, 中, 濃] その子の色。`S.rx(q)` 相手の今のずれ・`S.at(S.hit + q, 'm'|'e'|'h')` 口・目・手・`msxTip(S, q)` 腕の先
- 道具: `msxHit`(当たり)・`msxFeet`(足もとの砂と石)・`msxLimb`・`msxOrbit`・`msxDizzy`・`msxSkid`・`msxAirBack`・`msxPic`・`msxBox`・`msxStrip`・`msxFly`・`msxPuff`・`msxQuake`、`c.quad`・`c.mesh`・`c.bend`。`56-monsuc-boutfx-show.jsx` の部品も `['ring', { … }]` で使える
- 足りない絵は、なかまのファイルの頭で `MSX_FX_TEX.mocchiFan = [幅, 高さ, (x) => { 描く }]; MSX_FX_MAT_OF.mocchiFan = 'wood';`。名前の頭はなかまの名前。英字と最後の数字1つだけ。材質(MATS)を付けると、会場と同じ光の陰影が付く

## 確かめ方
```
node tools/build.js                                                            はじめに1回だけ
node tools/success/bout-fx/bout-bench.js <出す先> '技、技' --dev                時刻順のコマ(json)。--res evade・guard、--foe Mocchi、--fin も見る
python3 tools/success/bout-fx/bout-strip.py <出す先> <出す.jpg> 180               コマを1枚に並べる
node tools/success/bout-fx/bout-bench.js <出す先> --species Ham --video --dev   動画のコマ
python3 tools/success/bout-fx/bout-cards.py <コマ> <出す.mp4> <一言.json>       技名と一言の付いた動画
node tools/success/bout-fx/bout-techs-check.js --todo                          残りの技
```
- 1なかまごとに、全部の技を並べて見て、弱い物・似た物を直してから次へ。体の大きい相手(Golem)と小さい相手(Mocchi)の両方で見る
- できたなかまは自分の枝へ push し、動画の場所と技ごとの一言をエンシュツくん2へ。時刻の行(info-*.json の times)はヒビキくん2へ

## 重さの上限(12/23 11時すぎに決めた)
- 重さは四角の数ではなく、塗る面積でほぼ決まる。1コマの四角は 700 まで(体を曲げる升の分も入れて)。小さい粒・升は気にしなくてよい
- 画面いっぱいの半透明(`rays`・`white`・大きな `orb`)は同時に1枚まで。相手の背より大きい煙・輪・光は同時に4枚まで
- 足す絵は1枚 300×300 まで。1なかまで合わせて 600×600 まで。「入らない絵」は 0

## 部品に足した物(12/23)
- `S.me.k`・`S.foe.k` = 攻め手・相手の今の絵の名前(`k` の a0 で体を消し、`c.mesh` で自分の体を曲げて描く時に使う。攻め手は、変身後のある子は変身後)
- `night: 1050` = 大技の後ろの色を消し終わる時刻(当たりからの ms)
- `msxHit`・`msxFeet` は、よけられた時と、とどめで相手が飛んだ後に始まる分を出さない。技の側で止めなくてよい(`S.landed(q)` でも見られる)
- 大技の後ろは、どの技も黒に近い色になる(`sky` の色は、うっすら残るだけ)。その子の色は、線と光に付く。`night` を書かなくても、最後の当たりの 380ms 後までは会場へ戻らない
- ダメージの数字は、2体の頭がどこを通るかを見て、かからない場所へ自動でよける。技の側で考えなくてよい
- `msxRig(c, S, o, P)` = 立ち絵を四角で切り分け、付け根で回して描く(脚を上げる・首をふる)
