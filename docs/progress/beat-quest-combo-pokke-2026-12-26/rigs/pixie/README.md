# ピクシー：準備段階の点検
- 正本は `monster-hero/images/monsters/pixie.png`。顔や手は描き直さない。両腕は左右別の絵、翼の根元は同じ翼の膜と骨の続き。首から腰、腰からひざは同じ元絵の連続変形でつないだ。
- Chromiumでゲームの `beatQuestStageArt` に実際に登録して、元の姿／驚く／両手を開く／拍子を取る／身をかわすを描いた（`pixie-poses.png`）。無変形で元PNGを同じ座標へ直接描いた場合とのRGBA差は0。半透明50%の描画は最大128/255。5姿勢すべてで、アルファ90超の3画素を超える孤立部品はなかった。
- `pixie-joints-5x.png` はゲームでの高さ約229pxで描いた驚き姿勢の前後2コマを含む5枚。それぞれの同じ切り出しを5倍にした。肩の元絵の肌が細い線で残る問題を取り除いた後で、首・髪・両翼・肩・腰・手・尾・脚を見直した。極端な向きの変更、真横の新規作画、iPhone実機、染色版、d08との同条件比較、完成場面はこの点検の対象外。
- 使用：場面の `stage.tex` に `pixie-im` を加え、`stage.make(Q)` の返り値に `...beatQuestPixieArt(Q, 参加者の添字)`。描画時は `beatQuestPixieKit(K)(x, 足元, 高さ, 姿勢)`。画面左が `L`、右が `R`、順に肩・肘の回転。脚は `ll/lr`（股・ひざ）。翼は `wing/wingR/flap`、尾は `tail`、頭は `tilt/nod`。全身の `rot/flip/mid/sx/sy/a` を使える。 `mark: 座標=>…` を渡したときだけ `mouth, handL, handR, chest, face, tail` を舞台座標で返す。元の絵だけを使用し、canvas の filter は使わない。

親も5姿勢と12か所の前後5コマを目視確認。完成場面での重さは次工程。
