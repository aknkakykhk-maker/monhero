# 音とずれた譜面を直すときの道具(2026-12-26 オトアワセ)

その場で書いた道具の控え。拡張子の `.txt` を外し、中の作業フォルダの場所(`/tmp/claude-0/…/scratchpad`)を自分の物に置きかえて使う。python は `python3 -m venv` に numpy・librosa・numba を入れる。
**どれも公開中の譜面には書かない。`fix1.js` だけは作業枝の曲ファイルを直す(1回きり・もう当ててある)。**

| 順 | ファイル | すること |
| --- | --- | --- |
| 1 | `run1.py`(`mt.py` は測る道具の写し) | 全曲の打点を `cache/` に作る(最初に必ず回す・`songs.json` もここでできる) |
| 2 | `run2.py`〜`run6.py`・`dp.py` | 2つ目の測り方・拍追い・確かめ |
| 3 | `grid.py`・`track.py`・`cut.py` | 1曲の細かい速さと拍の頭・速さの動き・short のつなぎ目 |
| 4 | `prep.js`・`var.sh`・`hell.sh` | 作業用の写しで登録を直す・歯ごたえの候補を作る・HELL の variant を比べる |
| 5 | `back.js` | 全曲版に書いた譜面を、曲別の正本と `common.txt` へ戻す(古い曲は `author.js collect` が使えない) |
| 6 | `chk.py`・`near90.js`・`info.js` | 前後のずれの表・同じ側90ms未満の場所・今の Lv. とノーツ数 |
| 7 | `cap.sh`・`mix.py`・`vc.py` | 見本を撮る・左右に並べて拍の音を重ねる・拍の音の時刻を測る |

作業用の写しは `git archive <枝> tools monster-hero supabase …` で作り、音源と画像はリンクにする。ビルドが git を見るので、写しの中で `git init` と `git add -f monster-hero` の1コミットが要る。

踏んだ穴:
- 区間ごとの mp4 をつなぐと、つなぎ目ごとに音が約25ms遅れる。音は通しの1本で作って最後に合わせる(`mix.py` は直してある・`vc.py` で必ず測る)
- `rhythm-chart-sample-video.js` は区間の始まりまで本当の時間で待つ。曲の終わりのほうを撮ると、その分だけ待つ
- ノーツのずれの真ん中の値だけでは、拍の頭が16分1つ違う曲を見逃す
