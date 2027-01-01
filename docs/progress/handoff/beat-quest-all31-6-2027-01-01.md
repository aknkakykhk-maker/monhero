# 引き継ぎメモ: ビートクエスト28体の武器の技(ゼンモンくん6・2027-01-01)

くわしい記録は [README](../beat-quest-all31-2026-12-31/README.md)、数の表は [KATACHI.md](../beat-quest-all31-2026-12-31/KATACHI.md)。

### 目的

体験版の3体を除く28体の、武器の技を仕上げる。PR #11356。公開の印 `BEAT_QUEST_ALL31_ON` は切のまま入れる。

### 社長の言葉

- 「3つ直して広げる」(r1226-739)・エフェクトは「絵は使い、動きは作り直す」(r1226-727)・「#11356 を入れる」(r1226-764)

### 決まった事

- 技の名前の字は 9.5px 以上。入らない物は言葉の切れ目で2行(名前は変えない)
- 3体の見た目と強さ・保存・順位は変えない。マージは窓口

### 試して駄目だった事

- サクセスの技を画面の写真で比べる: 撮る瞬間のずれで違って見える。`bout-draw-hash.js` を1技ずつ回す
- なびく所(soft)の範囲の端に、羽や耳の先を置く: 絵が折れて欠ける

### 触るファイルと関数

- `39-beat-quest-form.jsx`(体の型。装備は `cloth`・`cuff`)・`39-beat-quest-form-kids.jsx`(種族の表)・`39-beat-quest-bout-room.jsx`(`BEAT_QUEST_BOUT_SPACE`)
- 見る道具: `beat-quest-arm-all-peek.js`(`--each`・`--wear`・`--lack`)・`beat-quest-arm-all-form.js`

### 次の1手

ミタラシの、自分の振り付けで動く16の動き(名前が `bq:Mitarashi・`)のうち14で、技の間に武器が消えるのを直す(公開の印を入れる前に)。写真 [7-mitarashi-buki.jpg](../beat-quest-all31-2026-12-31/7-mitarashi-buki.jpg)。出たままなのはローリンモッチの2つだけ。
原因: 振り付けが自分で体を描く間、武器を持たせる `BEAT_QUEST_HOLD`(39-beat-quest-wield-hold.jsx)は、`beatQuestBoutArm`(39-beat-quest-bout.jsx)の `BEAT_QUEST_GRIP.has` で体験版の3体だけに絞られている。ほかの27体には、この形の動きは無い。
数え方: `beat-quest-arm-all-form.js --out 結果.json --sp Mitarashi --lost`(当たりの -450〜+350ミリ秒に、持つ武器が2コマも出ない技)。直す前は17の動きのうち12。28体ぜんぶ(`--sp` を付けない)は、まだ数え終えていない。
先に、#11356 が main に入ったかを見る。

### そのほか

- 見ていない物: iPhone の実機での重さ・アクセの全部の組み合わせ
- 28体の装備の見た目は、`39-beat-quest-wear-kids.jsx` を `parts.json` に入れない間は出ない(する事は `beat-quest-wear-28-1231/README.md`)
