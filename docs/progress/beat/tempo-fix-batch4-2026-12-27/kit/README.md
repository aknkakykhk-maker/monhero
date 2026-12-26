# 音とずれた譜面を直す道具(4回目の束の時点・いちばん新しい)

拡張子の `.txt` を外して1つのフォルダに置き、中の `/tmp/claude-0/s/420217542812/scratchpad` を自分の作業フォルダに置きかえる(`k/`=js・sh、`py/`=python、直下=env4.sh など)。python は venv に numpy・librosa・numba・scipy。
`mt.py`・`run1.py`・`dp.py`・`vc.py` は `docs/progress/beat/departure-remake-2026-12-26/kit/`、ほかの古い物は batch1〜3 の kit。

| 順 | 物 | する事 |
| --- | --- | --- |
| 1 | `prep1.py`(batch3 の kit)→ `t4.py` | 打点を作る → 窓ごとの速さを出す(一定か・動くか) |
| 2 | `c3.py <曲> <速さ> 300` → `f4.py` | 拍を追って `c3-*.json` → 6秒ごとの位相と集まり |
| 3 | `refine.py`・`fixk.py` | 速さがゆっくり変わる曲をなめらかに・静かな所で拍追いがふらついた所をつなぎ直す |
| 4 | `meter7.py` | 拍子と小節の頭(和音の変わり目)。**`w4.py` で小節の12分の強さも見る**: 0・3・6・9 が強ければ4拍子・1拍3つ割り |
| 5 | `x4.py`・`mk7.py` | short を全編と突き合わせてつなぎ目を出す → `beats7.json` |
| 6 | `prep7.py <写し>` → `an4.sh` | 一覧・HELL・拍の表へ書く → 解析と音の層 |
| 7 | `var.sh`・`mix.js` → `set.js` → `pl4.sh` | 難しさの設定を探す → 決める → 生成 |
| 8 | `song.sh <曲> back` | 全曲版へ書き、Lv.・盛り上がり・正本へ戻す |
| 9 | `capjob.sh`(区切りは `|`・題名の版も渡せる)→ `mix7.py` → `vc7.py` → `readme.py` | 見本を撮る → 並べて拍の音 → 時刻を測る → 説明書 |
| 9b | `thin.js` | EXPERT の叩く回数が MASTER の1.03倍を超えたら、音の弱い単発を抜く |
| 10 | `hs3.sh`(値と候補)→ `hthin.js`(弱い単発を抜く)・`fixmon.js`(モンスターノーツだけ動かす)・ `hellmust3.js`・`fixat.js`・`headcut.js`・`addhold.js`・`bandfix.js` | HELL。最後に `sing.sh` で SINGULARITY(1曲約135秒・1曲ずつ) |
