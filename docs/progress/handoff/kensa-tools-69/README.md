# 検査部の道具(69)

`.txt` を外して自分の作業置き場へ置く。写しは作らず、手元の作業フォルダを `git checkout --detach <先端>` → `node tools/build.js`(約70秒)で使い回すと速い。画面の検査の前に、68 の README の `NODE_OPTIONS` を打つ(番人は外さない)。

| 道具 | 使い所 |
| --- | --- |
| `walk.js` | 公開の形で、ホーム → 石 → 題の画面 → 旅の絵 → 開き直し → お話 → 相棒選び。`node walk.js 390x664 new`(はじめて)・`cont`(続きの人) |
| `dbl.js` | 続きの人の曲の大きさと、始まりの映像の見返し。`node dbl.js 390x664 cont`・`quick` |
| `gear.js` | 公開の前(印だけ偽)と後で、ダンジョンの装備・かけら・付けている物・図鑑・潜りが同じか。`node gear.js 1`〜`5`・`7`。3つまで同時に回せる |

`rhythm-dungeon-v2-browser-check.js`(8899)と `home-layout-check.js`(8963)は決まった番号の口を使うので、ほかの画面の検査と並べない。
