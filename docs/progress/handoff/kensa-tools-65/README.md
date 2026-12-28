# 検査部の道具(65)

| 道具 | 使い方 |
| --- | --- |
| `st.sh` `wait.sh` `cilog.sh` `batch.sh` `chain.sh` `newyear.js` `json-diff.py` | 64 と同じ(使い方は `kensa-tools-64/README.md`)。`batch.sh` は枝が届くのを30分待つので、届いた後に打つ |
| `sheet.py` | 止め絵を1枚に並べる。64 の物は、短い道だと落ちたので直した |
| `head-wait.sh` | 枝の先端が替わるのを待つ(裏で回す): `bash head-wait.sh <枝> <今の先端>` |
| `bq-gear-save.js` | ビートクエストの装備の保存: 窓2つ・分解・書けない時・連打。写しの `tools/mode/` へ置いて `SLOT=armor node tools/mode/bq-gear-save.js`(`acc0` も) |
| `bq-screens-fit.js` | ステータス・技セット・経験値・装備・「替える」の5画面を大きさごとに撮り、押す物が画面の外にないかを測る。写しの `tools/mode/` へ置いて `OUT=<置き場> Z=375x553,390x664 node tools/mode/bq-screens-fit.js`(★が外れ) |

どちらの `bq-` も `beat-quest-gear-board-check.js`(#11269)の写しなので、元の検査が変わったら作り直す。使った後は写しから消す。

字体で落ちる検査を手元で出す: 検査の `addStyleTag` に `*{font-family:"DejaVu Sans",sans-serif!important}` を足す(CI は手元より字体が少なく、字の幅が広くなる)。
