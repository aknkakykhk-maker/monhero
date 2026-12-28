# 古い Android の Chrome に無い書き方をやめる(2026-12-28)

ミハリくん66 が、武器の持ち替えの `findLast`(Chrome 97 から)で戦いの画面が開けなくなる恐れを見つけた。同じ種類の物を、ゲーム全体(部品462本・`data`・`sw.js`)から探して直した。

| 場所 | 書き方 | 古い端末で起きる事 | 直し方 |
| --- | --- | --- | --- |
| ビートクエストの武器の持ち替え(`39-beat-quest-wield.jsx`) | `findLast`(97) | 戦いの画面が開けない | 後ろから回す |
| ビートクエストの案内(`39-beat-quest-guide.jsx`) | `:has()` で物を探す(105) | 案内の見回りが止まる | 探せない時は、その案内だけ出さない |
| 合体技の絵 2か所(`39-beat-quest-combo-s-d17.jsx`・`39-beat-quest-combo-stage.jsx`) | `createConicGradient`(99) | 絵を作る所で止まる | 無い時は、横へ移る色 |
| 神殿の儀式の虹(`43-rite-engine.jsx`・公開中) | `createConicGradient`(99) | **虹が出る「再生」の演出が真っ暗になる** | 無い時は、ななめに移る虹 |

- 写真 `01-rite-niji.jpg` … 神殿の「再生」・390x844・虹が出る出来・0.6 / 0.9 / 1.2 / 1.6 / 2.2秒。新しい端末は、前と後で1画素も変わらない。古い端末は、その書き方を消したブラウザで撮った(本物の古い端末では見ていない)
- 見つける検査: `node tools/new-writing-check.js`(部品を変えたら必ず回る)。`sel:` のように、変数に入れてから探す `:has()` までは見つけられない
- CSS の `:has()` は、知らない端末では飾りが効かないだけで止まらないので、対象にしていない

## 前からある物で、まだ直していない所(持ち主の部へ渡す)

どれも `roundRect`(Chrome 99 から)。Chrome 98 までの端末では、その絵を描く所で止まる恐れがある。

| 場所 | 何の絵か |
| --- | --- |
| `data/bout-moves/ghost.js:23`・`:35` | ゴーストの技の絵(角の丸い板を作る道具と、角の丸い板4つ) |
| `data/bout-moves/kyubi.js:31`(3つ) | キュービの技の絵 |
| `data/bout-moves/yggdrasil.js:34` | ユグドラシルの技の絵 |
| `data/rhythm-list.js:18043` | モンヒロビートのノーツの絵(`nightArt`) |
| `data/rhythm-mode.js:114146` | 同じ絵(同じ中身がこのファイルにも有る) |

`src/parts/24-battle-fx-boost-impact.jsx` と `24-canvas-blur.jsx` の `roundRect` は、「有るか」を確かめてから使っているので大丈夫。
