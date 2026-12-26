# 引き継ぎメモ: 音とずれた譜面の直し(2026-12-26 オトアワセ → 次の担当)

次の会話は CLAUDE.md → `tools/mode/CLAUDE.md` → このメモの順に読む。前の会話の中身は読みに行かない。

## 社長の決め(台帳 r1226-105・106・115〜118)

- departure(全編・short)は案A「今と同じ難しさで公開」 / 直した曲のランキングと自己ベストは「そのまま残す」(ほかの曲も同じ)
- Grievous Lady の EASY・NORMAL は「ずらして直す」 / ほかの曲は「ひどい曲から順に直す」。難しさは今と同じに。何曲かずつ、今と直した後の動画を見せてから公開
- 判定しきれない3曲(eiyuu_no_akashi・gourmet_race_dx・erfolg_piano)は触らない。ビートクエストの曲の表は変えない

## 1本目の PR(この枝 `claude/departure-remake-1226`)… 中身はできた・PR はまだ

残り(上から順に):

1. 台帳の r1226-115〜118 が main に入るのを待つ(行は枝の先端 41d44d83c に書けている・ジムくん5の枝 `claude/ledger-1225b`・マージ係の束91)。その枝のコミットは混ぜない。入ったら `node tools/merge-main.js`
2. 控えの更新。変わるのは departure 6譜面・departure_short 6譜面・grievous_lady の easy と normal だけのはず(ほかが出たら止まる)
   - `rhythm-released-chart-lock-check.js --update --reason "… 台帳「<r1226-115 の行の8文字以上>」"`・`rhythm-released-play-notes-lock-check.js` も同じ
3. `rhythm-hell-level-check.js` の赤: `rhythm-level-approved.json` の `before`(departure 32・short 29)は、前の譜面のときの値。譜面が変わって v3 が 33 / 33 になり、合わせ先として数えられて赤になる。
   社長の表示の値(`levels` の 36)は変えない。案: `before` を新しい譜面の v3(33 / 33)へ直し、理由を `review` に書き、`--update` で控えを書き直す。**ミハリくん41 に見てもらってから**
4. 検査の PR(下)が先に main へ入っていたら、`rhythm-song-tempo-baseline.json` から departure・departure_short・grievous_lady を外す(外すまで赤)
5. `node tools/build.js` → `node tools/run-checks.js --changed` → `rhythm-singularity-check.js`(約4分・まだ回していない) → `ctx.js gate` → PR → ミハリくん41(session_0113GBaCiSCxRwJq1Hn5QUdD)
6. お知らせの文は窓口の OK 済み。時刻だけ、出す直前に取り直す。11/14 の「departure!」の新曲のお知らせは、検査が新しい値を求めないので当時の数字のまま(窓口の決め)

作業用の写しで確かめた事: 手の決まり・押せない所・モンスター4個・流れの速さの演出(Grievous)・表示の Lv.・判定の Lv. の控え・お知らせの数字・助手のセリフは緑。赤は 2 と 3 と、この後に直した「歯ごたえの理由」(RHYTHM_MODE.md に書いた。もう一度回して確かめる)。
全部の検査を最終の版で通してはいない。

## 2本目の PR(検査と新曲の手順・枝 `claude/song-tempo-check-1226`)

手元の検査は427本OK・gate は「ミハリは要らない」。`ctx.js ci-turn push` で検査の順番を待っている(2026-12-26 21:20 ごろに9番目)。PR ができたら番号を窓口へ。新曲2曲(さよならの前に・burning_flower)は、この検査で緑とシンキョクくんが確かめた。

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
