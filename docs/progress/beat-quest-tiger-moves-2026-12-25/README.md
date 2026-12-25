# ライガーの技の作り直し(2026-12-25・ビークエくん75)

社長 r1223-703「48技を全部見直す」。物差しは炎撃。味方が出す時だけ替わり、モンヒロサクセスの試合(`data/bout-moves/tiger.js`)と、敵として出るライガーは変えない。

- 振り付け: `monster-hero/data/bout-moves/beat-quest-tiger.js` / 共通の道具: `beat-quest-kit.js` / 替える技の表と姿勢の表: `39-beat-quest-bout.jsx` の `BEAT_QUEST_BOUT_OWN`・`BEAT_QUEST_RUN_POSES`
- `1-kurabe.jpg` 前・後・炎撃 / `1-ugoki.mp4` 音つきの動画 / `1-tsugime-5bai.jpg` 付け根と継ぎ目を5倍で見た物

撮り方(作業用の場所へ `.txt` を外して写す):

- `node q.js --ally Tiger --steps --at=-60,30,100,230 --at -60,30,100,230 --tech 体当たり --out new` … 当たりを0とした時刻だけ撮る(6技で20秒)。`--old` で作り直す前の動き。`--poses 姿勢の表 --out .` で姿勢の一覧
- `film.sh 出力.mp4 技…` … 音つきの動画 / `comp.py 出力.jpg 技:前のms:後のms…` … 前後と炎撃の写真(前は `--old --out filmb` で先に撮る)
- `atlas.sh --dpr 3` … 絵を置く面(2048四方)からあふれた数を、技ごとに数える(あふれた絵は、エラーも出ずに消える)

## 見る物

**社長に見せるのは横(844×390・r1223-710)の2本**: `A-yoko-karada.mp4`(体の技8つ)・`B-yoko-kaminari-koori.mp4`(雷・氷・ほえる技8つ)。止め絵は `7-yoko-tomee.jpg`、ふり上げた前足のひじは `8-hiji-5bai.jpg`。下の表は縦

| 組 | 写真 | 動画 |
| --- | --- | --- |
| 1 体を使う技 | `1-kurabe.jpg` | `1-ugoki.mp4` |
| 2 雷の技・影撃 | `2-kurabe.jpg` | `2-ugoki.mp4`(影撃は 3 の動画) |
| 3 氷・突き・大技 | `3-kurabe.jpg` | `3-ugoki.mp4` |

`4-buki-no-waza.jpg` 武器の技(効果が続く所)/ `5-yoko.jpg` 横画面 / `6-some-iro.jpg` 染めた色

## 決まり事

- とどめの時は、敵が1発目で飛んでいく。何度も当たる技は、最後の一撃が当たりに重なるように、構えからの時間を縮める(`beat-quest-kit.js` の `finale`)。音も同じだけ動く(`beatQuestKoTimes`)
- ライジングブーストは、サクセスの動き(全景・光の柱)を借り、ぶつかる所の体と当たりだけ替えた。ビートクエストで見えるのは、大剣の「無制限バースト」の時だけ(本体の技は応援の扱いで、技の場面が出ない)
- 重さ(検査機・CPU4分の1・1回ずつ): 15技とも平均 17.1〜18.0ms。同じ測り方で炎撃は 19.4〜22.6ms

- 横の数字: 前へ出て当てる技は `numAt: 'left'`(76 と同じ決め)、その場から撃つ技は `numAt: 'mid'`。横では、跳ぶ高さを画面に収める(`inView`)
- 横の動画の撮り方: `EXTRA="--size 844x390" film.sh 出力.mp4 技…`

## まだ

- 走る体は武器を持っていない(72 と決める)/ iPhone の実機と WebKit では見ていない
