# ビートクエスト体験版: 入口・題の画面・旅の絵

## 通しの動画(社長の選びの後・r1226-226〜229)

| 動画 | 中身 |
| --- | --- |
| **`tooshi-tate.mp4`** | 縦390(切り欠きあり)・約26秒・音つき: 入口を押す → 題の画面 →「はじめる」→ 旅の絵 → 第1話の1行目 |
| **`tooshi-yoko.mp4`** | 横844・同じ流れ |

絵は本物のゲームの画面を1コマずつ撮った物。**音は、同じ時刻で後から重ねた物**(ゲームで鳴らして録った音ではない)。

- 作り: `39-beat-quest-title.jsx`(絵)・`39-beat-quest-starter.jsx`(出す・閉じる)・`80-screen-rhythm-quest.jsx` の `RhythmBeatHubTile`(入口の石)・`69-home-refresh.jsx`(ホームの印)
- 音: `node tools/audio/beat-quest-title-mix.js`(時刻は `BQ_TITLE_T`・`BQ_TRIP_T` と同じ物差し。歌だけの差し替えは `MIX` の1行)
- 検査: `beat-quest-opening-check.js`・`beat-quest-turn-story-check.js`・`beat-quest-turn-button-check.js`
- 部品の切り分け: `tools/cut.py` → `cut2.py` → `cut3.py` → `pack.py`(置き場の道は、作った時の手元のまま)

---

## 選ぶ前の見本(止め絵)

2026-12-27・ハジメくん。**見本だけ。ゲームのファイルは変えていない。** いまのゲームの画面に重ねて撮った。絵は全部、今ある物。

| 写真 | 中身 |
| --- | --- |
| `A-hajimari-tate.jpg` | 始まりの画面・縦390(切り欠きあり): 案1 夕焼けの丘 / 案2 祭りの夜の村 / 続きがある人のボタン |
| `A-hajimari-yoko.jpg` | 始まりの画面・横844: 左に3体・右にロゴとボタン |
| `B-iriguchi-tate.jpg` | モード選び・縦390: いま / 案A / 案B / 案C |
| `B-iriguchi-yoko.jpg` | モード選び・横844: 同じ並び |
| `C-home.jpg` | ホームの印。「ビート」の札に、サクセスの「β版 開幕！」と同じ形の橙の印。配置は動かさない |

## 使った絵

- 3体: 体験版の武器を持つ絵(モッチー 大槌・ライガー 剣・スエゾー 杖。どれも金の段)。並びは三角(r1223-699)
- 案1 `story-bg/bq_op_04_rock.jpg` / 案2 `story-bg/bq_village_night.webp` / ロゴ `ui/beat-quest-logo.webp`

## 測った事(切り欠きあり)

- 縦390: どの案も下の4つのボタン・立ち絵・ひとことは送らずに見える。道具の列は、いまと同じく送ると見える
- 横844: どの案も4つのボタンとひとことが送らずに見える(いまは「ダンジョン」「ランキング」の下とひとことが隠れる)。そのため、見出し「みんなで遊ぶ」「挑戦と順位」を外した
- 横の案Aと案Cは「立ち絵」「コメント」のボタンをソロライブの絵の上へ移した。横の「練習中」の顔も絵の上

## まだの事

- 縦320×568・横568×320、動き、音は、案が決まってから
- ボタンの幅・長いひとことの行数・ほかの助手の立ち絵は、作る時に全員で確かめる

撮り直し: 先に `node tools/build.js`。`ARM=<置き場> node tools/arm.js Mocchi:hammer:L Tiger:sword:L Suezo:staff:L`、`ARM=<置き場> OUT=<出す所> node tools/shoot-title.js`・`shoot-iri.js home,a,b,c`(このフォルダの `tools/`)
