# 引き継ぎメモ: 音とずれた譜面の直し(2026-12-26 オトアワセ → 次の担当)

次の会話は CLAUDE.md → `tools/mode/CLAUDE.md` → このメモの順に読む。前の会話の中身は読みに行かない。

## 社長の決め(台帳 r1226-105・106・115〜118)

- departure(全編・short)は案A「今と同じ難しさで公開」 / 直した曲のランキングと自己ベストは「そのまま残す」(ほかの曲も同じ)
- Grievous Lady の EASY・NORMAL は「ずらして直す」 / ほかの曲は「ひどい曲から順に直す」。難しさは今と同じに。何曲かずつ、今と直した後の動画を見せてから公開
- 判定しきれない3曲(eiyuu_no_akashi・gourmet_race_dx・erfolg_piano)は触らない。ビートクエストの曲の表は変えない

## いまの様子(2026-12-26 23:30 オトアワセくん2)

- 1本目(この枝 `claude/departure-remake-1226`): 控え・HELL の値(ミハリ41の案で `before` を外した)・作り方の番号(52)まで済み。検査の枝 `claude/song-tempo-check-1226` を重ねてあり、速さの控えから3曲を外した。残りは PR → ミハリくん42 → マージ係
- 2曲目からの束(枝 `claude/tempo-batch1-1226`): Stay With Me 全編・short、天翔る翼、ワルキューレ short。社長が見本を見て「4曲とも公開する」(r1226-131)。departure の PR の後に出す
- その次の束(窓口の指示): きみ待ち♡ループ・Sparkling Pink Overture・Erfolg・もう一つの世界へ

踏んだ穴: 写し(clone)で検査を回すと `NODE_OPTIONS` の仕掛けが二重に読まれて落ちる(写しの `tools/ci/no-production.js` を指す仲立ちに替える)。作り直した曲は一覧の `chartRevision` を実際の番号にする。`xargs -L1` は行末の空白で次の行とつながる

## 次の束(4〜6曲)の下調べ(波形と数字)

| 曲 | 今の登録 | 音の速さ | 分かった事 |
| --- | --- | --- | --- |
| stay_with_me(一覧の id は pandora_boss) | 169.99 | 128.0 で一定 | 拍の頭は `rhythm-audio-analyze-v3.js --bpm 128` で取る |
| stay_with_me_short | 169.99・つなぎ目 89秒 | 128.0 で一定 | 全編との差は、86秒より前が 34ms 後ろ・92秒から先は全編の 82.131秒先。つなぎ目のずれは128 BPM の小節(1875ms)で計算し直す |
| amakakeru_tsubasa | 207.76 | 178.0 で一定 | 素直に作り直せる |
| walkure_short | 216.03 | 162.0 で一定 | 全編の頭からの切り出し(48ms 後ろ) |
| kimimachi_loop | 166.65 | 125.2 → 130 へ少しずつ上がる | 曲線(`warpPoints`)が要る。スキルの「テンポが少しずつ変わる曲」 |
| walkure(11分32秒) | 216.03 | 162.0。5分すぎ〜8分ごろは156前後に見えるが、拍が弱く確かでない | 先にその区間を確かめる。**次の束から外す(窓口の OK)** |

- **1つ目の見本は stay_with_me・stay_with_me_short・amakakeru_tsubasa・walkure_short の4曲**(窓口の決め)。きみ待ち♡ループはその後でよい
- 今の Lv.(ここに合わせる): kimimachi 6/7/14/21/26/H41・stay 6/7/12/19/21/H58・stay short 8/10/16/21/32/H55・天翔る翼 10/13/22/32/46/H63・ワルキューレ 11/14/25/34/48/H51・short 11/14/24/30/48/H49
- 見本は1曲30秒ほど(拍がよく分かる所1か所+サビ)。departure と同じ「枠が光る側の拍」の形
- 助手の聞きどころ(`listen-<曲>.txt`)に、間違った BPM が書いてあることがある。曲ごとに直す
- 全曲の表: `docs/progress/beat/chart-timing-survey-2026-12-26/README.md`(2本目の PR に入っている) / 道具: `docs/progress/beat/departure-remake-2026-12-26/kit/README.md`

## 作り方の手順(1曲ぶん)

1. **拍を測る**: `kit/run1.py` で打点を作り、`grid.py`(一定の曲)・`track.py`(動く曲)・`cut.py`(short)で速さとつなぎ目を出す。決めた速さで `rhythm-audio-analyze-v3.js --track <一覧の id> --bpm <速さ>` を打ち、「格子への集まり」が2倍以上で、候補の中でいちばん高い事を見る。拍の頭は解析の値を使う
2. **写しで作る**: 作業用の写し(作り方は `kit/README.md`)で、曲の一覧・`rhythm-hell-mix.js` の zero と beat・拍の表を直し、`--write` で解析 → `rhythm-chart-v3-pipeline.js --write`
3. **難しさを合わせる**: `kit/var.sh` で `challengeFactor` を何通りか回し、今の Lv. に近い物を選ぶ。HELL は `kit/hell.sh` で variant 0〜3 を比べ、モンスター4個・押せない0・水平クロス0・帯の中0で、Lv. が今に近く交差の少ない物
4. **書く**: `--release --from-authoring` → `rhythm-hell-mix.js --write` → `rhythm-song-climax.js --write` → `rhythm-chart-level.js --write` → `kit/back.js` → `tools/build.js` → `rhythm-singularity-script.js --track <曲> --write`(1曲1〜数分)
5. **確かめる**: `kit/chk.py`(前後のずれ)・`rhythm-song-tempo-check.js --song`・手の決まり・押せない所
6. **見本**: `kit/cap.sh` で今(main)と直した後(写し)の同じ区間を撮る(1本80〜160秒・3本まで並べる・「途中で切れた 0回」を見る) → `kit/mix.py` で左右に並べ、1回目は今の拍・2回目は直した後の拍の音を重ねる → `kit/vc.py` で拍の音が2ms以内かを測る → 止め絵を1枚見る。
   太鼓の無い所は拍の音では違いが分からない。拍の音の所の強さが、今より直した後ではっきり大きい区間を選ぶ
