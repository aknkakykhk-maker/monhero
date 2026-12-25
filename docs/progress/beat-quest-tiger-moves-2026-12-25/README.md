# ライガーの技の作り直し(2026-12-25・ビークエくん75)

社長 r1223-703「48技を全部見直す」。物差しは炎撃。味方が出す時だけ替わり、モンヒロサクセスの試合(`data/bout-moves/tiger.js`)と、敵として出るライガーは変えない。

- 振り付け: `monster-hero/data/bout-moves/beat-quest-tiger.js` / 共通の道具: `beat-quest-kit.js` / 替える技の表と姿勢の表: `39-beat-quest-bout.jsx` の `BEAT_QUEST_BOUT_OWN`・`BEAT_QUEST_RUN_POSES`
- `1-kurabe.jpg` 前・後・炎撃 / `1-ugoki.mp4` 音つきの動画 / `1-tsugime-5bai.jpg` 付け根と継ぎ目を5倍で見た物

撮り方(作業用の場所へ `.txt` を外して写す):

- `node q.js --ally Tiger --steps --at=-60,30,100,230 --at -60,30,100,230 --tech 体当たり --out new` … 当たりを0とした時刻だけ撮る(6技で20秒)。`--old` で作り直す前の動き。`--poses 姿勢の表 --out .` で姿勢の一覧
- `film.sh 出力.mp4 技…` … 音つきの動画 / `comp.py 出力.jpg 技:前のms:後のms…` … 前後と炎撃の写真(前は `--old --out filmb` で先に撮る)
