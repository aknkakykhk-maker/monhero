# 引き継ぎメモ: ビートクエスト28体の武器の技(ゼンモンくん7・2027-01-01)

### 目的

28体の武器の技の絵。公開の印 `BEAT_QUEST_ALL31_ON` は切のまま。

### できた事(枝 claude/bq-mitarashi-buki-0101)

ミタラシの全92技で武器が手に付く・28体で途中で武器が消える技 88 → 1・フロリエルの青空。くわしくは [README](../beat-quest-all31-2026-12-31/README.md) の「ミタラシの武器」。

### 触るファイルと関数

- `39-beat-quest-wield-hold.jsx` の `BEAT_QUEST_HOLD_KID`(ミタラシの持ち方)・`data/bout-moves/beat-quest-mocchi.js`(振り付け。`kid` がミタラシだけの所)
- `39-beat-quest-wield-strike.jsx` の `BEAT_QUEST_STRIKE_STAY`(武器をそばに浮かせておく動き)
- 数える: `beat-quest-arm-all-form.js --lost --weapon`・`--edge` / 見る: `beat-quest-arm-all-peek.js --crop hand --zoom 5`

### 試して駄目だった事

- 握った手を、武器の上に丸く重ねる: 柄のお尻が三日月の形で腕の上に残る。武器を腕の奥に描くと残らない
- 3体の前後の比べを2つの画面に分けて回す: 順番で数が変わる。1つの画面で同じ順に回す

### 次の1手

窓口の合図の後に PR(ci-turn push で1回)。社長の見る物は README の動画と写真。

### まだの物

iPhone の実機での重さ・28体の装備の見た目(`39-beat-quest-wear-kids.jsx`)は配信に入れていない
