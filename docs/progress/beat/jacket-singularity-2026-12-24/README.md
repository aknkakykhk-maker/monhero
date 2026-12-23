# SINGULARITY でもジャケットを吊る(r1223-168)・途中まで

窓口の指示で 12/24 0:32 に止めた。続きは 12/24 20:00 のあと。枝 `claude/beat-jacket-singularity`(`claude/beat-jacket-hang` の上に重ねてある)。

## できている事

- 吊り画面の絵(`data-hl-screen`)を、演奏の場所の中の道の奥へ移した(`30-rhythm-hud-look.jsx` の `stage`)。道がどう動いても、道とノーツが必ず手前を通る。視点の台本は読まないので、シテンくんの視点の直し(r1223-169)のあとも同じ形で成り立つ見込み
- 輪から飛んで吊られる動きも、同じように出る
- 見た並び: 無、偽りの凱歌(縦・横)/ MAKE ROOM(回した横)/ Beyond the Falling Sky full(幅320・右に吊る / 568×320 の横)。エラー0
- 前後の動画: [`tate-mae-ato.mp4`](tate-mae-ato.mp4)(曲の前 → 14秒ごろの1回転。叩かずに録ったのでライフが0になっている)/ 横の山場: [`yoko-yamaba.jpg`](yoko-yamaba.jpg) / 320 と小さい横: [`320-migi-to-koyoko.jpg`](320-migi-to-koyoko.jpg)
- 重さ(縦・3倍の画面・作業の箱の Chromium。iPhone では測っていない。2回とも同じ値): 画面の層のメモリの山は、幕が閉じて0〜250ms 124.4→123.2MB・飛ぶ間 120.5→112.2MB・曲の頭 117.9→**118.4MB(0.5MB 増)**。曲の頭のコマの間隔は中央16.7ms・95%で約22ms で、前後とも同じ

## 残り

1. 窓口に動画を見てもらう
2. シテンくんの直しと合わせて撮り直す
3. ラッキーのゲージが伸びた時に読めるか・ASSIST / MIRROR の印の位置(SINGULARITY だけの置き場所をやめ、ほかの難易度と同じにした)を見る
4. 更新履歴: 12/23 21:03「演奏画面が見やすく、派手に」の「（SINGULARITY ではジャケットは出ません）」を外し、`changelog-id-stable-check.js --fix` で前の印を残す。新しい1件を足す
5. `rhythm-hud-look-shots.js` を SINGULARITY でも回す。`node tools/build.js`・`node tools/run-checks.js --changed`・PR
