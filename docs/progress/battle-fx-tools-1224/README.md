# 技の演出とメモリを測る・撮る道具(2026-12-23〜24 ジンくん4)

中の `/home/user/monhero` と scratchpad の道は、使う時に書き直す。先に `node tools/build.js`。通信は手元だけ。

- `held-tour.js` … 画面を渡り歩く → クイック∞周回 → ビートで、持ち続けている物(MEM_HELD)の内訳を出す。
  `UA=1 TOUR=PROFILE,MB_MANAGEMENT,MONSTER_DEX,HOME TAG=後 PORT=9911 node held-tour.js`(`REF=<版>` で前の版・`UA=1` で iPhone のふり)
- `return-art.js` … ビートから戻った時に、絵が抜けている枚数と時間(回線を絞る)。★画面の端の loading=lazy の絵も数えるので、多めに出る
- `floriel-shot.js` … フロリエルの大技を途中で止めて撮る。`FOE=AwakenedMoo node floriel-shot.js <port> <出す先> <技> <枠> <色> <ミリ秒>`
- `scope.js` … カードバトルとタクティクスで、強化した演出が入るか。`node scope.js <port> card|tactics`
- `seam.js` … 四角に分けた絵の継ぎ目のすき間を数える / `blink.js` … 映像の途中で空になるコマを数える
- `bloom-pr-body.md` … 渦と花の PR の本文
