# モンサクの試合の見本(動き・技・当たり・カメラ・K.O.)

本体は触らない。写しの上で、本物の試合の画面(`MonsucArena` の「見るだけ」)に見本を重ねて撮る。公開の印とは関係なく、ここだけで動く。

```
node tools/success/bout-fx/site.js <写しの場所> <版>                 写しを作る(版 = 枝かコミット)
node tools/success/bout-fx/bout-shoot.js <写しの場所> <出す先> now|new [--sheet 時刻,…] [--plain]
python3 tools/success/bout-fx/bout-video.py <出す先> <動画.mp4> <se-bt2 の音がある所> [solo]
```

- `bout-perf.js <写し> <作業> now|new [--plain]` = 重さ(`GAP=30` で毎秒30回描く・`STOP=1` で会場の動きを止める)
- `bout.js` 動きの全部(時刻だけで絵が決まる)/ `bout-log.js` 見本の試合の記録(30.8秒。前と後で同じ物)/ `arena-view.js` 会場と上の帯(ミガキくん。あれば自動で重ねる。`--plain` で外す)
- 1行の長さ(`msaStepMs`)・当たる瞬間(`hitMs`)・ライフとガッツは、本物の値をそのまま使う
- カメラの値は、場の要素の `--cam-x` `--cam-y`(px)`--cam-z`(倍率)。原点は 横50%・足元の高さ。強さ s の層は `translate(x·s, y·s) scale(1+(z−1)·s)`
- 場の反応は `data-fx`(hit / big / miss / ko / win)と、`BoutArena` の `cheer(強さ1〜4, ms)`・`setHud(値)`

- `bout-show.js` = 技ごとの演出(溜め・光線・当たり・見せ場の背景)。`bout-shoot.js … --dist` = 4つの間合いを順に見る記録
