# 大型アップデートのお知らせの絵: 置き場所と大きさ(2026-12-23)

| 絵 | 置き場所(名前は固定) | 載せる項目 |
| --- | --- | --- |
| 告知ポスター(横長) | `monster-hero/images/events/big-update-poster.webp` | 「大型アップデート!」 |
| 技の演出 | `monster-hero/images/events/big-update-battle-fx.webp` | 「技の演出を強化」 |
| SINGULARITY | `monster-hero/images/events/big-update-singularity.webp` | 「新しい難易度「SINGULARITY」」 |
| モンサクの新しい技(出す時だけ) | `monster-hero/images/events/big-update-monsuc-battle.webp` | 「モンヒロサクセスの試合の技が、全部新しく」 |

- **形は3枚とも横2:縦1。大きさは 1600×800 以上**(大きい分には 2000×1000 でも 1920×960 でもよい)。正方形はお知らせでは使わない
- 1番見せたい物は、**真ん中の横8割・縦8割の中**に置く。一覧の小さい札は 124×76 で、左右が約1割ずつ切れる。押して開くと、絵の全体が見える
- 小さい札では字が読めない。ポスターの字は、開いた時に読めればよい
- 元の絵は `tools/art-sources/` に残し、見分けのつかない WebP にして置く
- 差し替える手順: 絵を上の名前で置く → `release-entries.js` の `// image:` の行の `//` を外す → `node tools/build.js` → `node tools/image-asset-check.js`
- 本文に無い画面の絵は付けない(窓口 12/23)。「技の演出を強化」はモンヒロバトルの絵(ダイスキライライ)

## 絵の今(2026-12-23 15時台)

- **技の演出**: 3つの技(ライガーの稲妻・エイキの斬撃と桜吹雪・フロリエルの氷の大輪)。社長 12/23「3つの技に替える」。`tools/art-sources/big-update-news/big-update-battle-fx.webp`(1920×960。作り方は隣の battle-fx-3.js)。前のダイスキライライの絵は battle-fx-daisuki-yoko.png
- **モンサクの新しい技**: 窓口が決めた A 案。`tools/art-sources/big-update-news/big-update-monsuc-battle.webp`(1920×960)。**この項目を出す時だけ**、公開の枝で `monster-hero/images/events/` へ写す。社長にはまだ見せていない
- 文に「レクイエムエンド」「恨み帳メテオ」の名前は出さない(作り直し中)
- 公開は 20:00 より前。下書きの date は、全部、公開する時の実時刻へ直す(並びの順は変えない)
