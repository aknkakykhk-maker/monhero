# 撮影と測りの道具(ギシキくん・2026-12-23)

`tools/masu/rite-shoot.js` を広げた作業用の写し。道の中の `/tmp/claude-0/s/809850224666/scratchpad` は、使う会話の作業フォルダへ書き換える。

- `shoot.js <場面> <出力> [new|now] [ミリ秒] [幅x高さ]` … 場面を足した撮影。`RITE_STILLS=時刻,…` で止め絵、`RITE_MON`・`RITE_FROM`/`RITE_STAGE`(魂格)・`RB`(限界突破の回数)・`ONLYTOP=1`
- `multi.sh <フォルダ> <大きさ> <場面…>` … 何枚かをまとめて撮って横に並べる
- `sync.js` … 音と絵の始まりのずれ(Tone.js 14.8.49 を手元に置いて使う。`npm pack tone@14.8.49`)
- `rep.js 限界突破` … 続けて何体もした時の待ち時間 / `reg.js` … 戦いを最後まで勝って、マスモンの登録を押す
