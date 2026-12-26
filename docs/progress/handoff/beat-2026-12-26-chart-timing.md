# 引き継ぎメモ: 音とずれた譜面の直し(2026-12-26 オトアワセ → 次の担当)

次の会話は CLAUDE.md → `tools/mode/CLAUDE.md` → このメモの順に読む。前の会話の中身は読みに行かない。

## 社長の決め(台帳 r1226-105・106・115〜118)

- departure(全編・short)は案A「今と同じ難しさで公開」 / 直した曲のランキングと自己ベストは「そのまま残す」(ほかの曲も同じ)
- Grievous Lady の EASY・NORMAL は「ずらして直す」 / ほかの曲は「ひどい曲から順に直す」。難しさは今と同じに。何曲かずつ、今と直した後の動画を見せてから公開
- 判定しきれない3曲(eiyuu_no_akashi・gourmet_race_dx・erfolg_piano)は触らない。ビートクエストの曲の表は変えない

## いちばん新しい様子(2026-12-27 0:10 オトアワセくん3・社長の指示で一時停止)

**下の「いまの様子」と「3 の残り」「4 の残り」より、ここが新しい。**

1. **PR #11100**(速さの検査): CI 全部緑。マージ係が束95 に載せた(0:45ごろ main に入る見込み)
2. **departure**(`claude/departure-remake-1226`・先端 2e8401eaf): まだ push も PR もしていない。検査の列に並んで待っている(`ci-turn push`)。
   - 残り2本の赤(`xmas-notice-wrap` の tablet・yoko)は、今の main(00aa3c5e)でも同じ場所で赤と確かめた。窓口へ知らせ済み。この PR では直さない
   - ミハリくん42: 中身は問題なし。正式な OK は PR の先端で控えの差を見てから。PR ができたら先端を直に知らせる
3. **4曲の束**(`claude/tempo-batch1-1226`): 残りの3つは直した
   - HELL の値: Stay With Me は variant 1・1.15、ワルキューレ short は variant 0・0.78 で、どちらも v4=49(合わせ先 50・49)。SINGULARITY も作り直した
   - ワルキューレ short の MASTER: 弱い単発を3個抜いて Lv.48
   - `rhythm-chart-rev26-check.js`: 許す幅はそのままで曲線の分を足した。ミハリに見てもらう
   - **まだ**: 全部の検査(`run-checks.js --changed` は CPU の取り合いで計画の途中で時間切れ。合否は出ていない)・台帳131 の行が main に入ったあとの譜面の控え(4曲×6譜面)・お知らせの時刻の取り直し・PR
4. **次の束**(`claude/tempo-batch2-1227`)
   - Sparkling 13/15/22/30/38・きみ待ち 6/7/13/20/28 の地上5難易度はできた(ずれ 20→2ms・23→4ms・押せない所0・最初のノーツ2秒より後)。一覧の Lv. はまだ書いていない
   - HELL はまだ。v4 の合わせ先は きみ待ち 39・Sparkling 51・Erfolg 58・もう一つ 43(±2)。`kit/hscan.sh` で比べる
   - Erfolg のつまみの候補: `challengeFactor` 1.18・`chartIntensity` strong で 9/11/18/30/41(今は 9/10/19/34/40)。EXPERT だけ少し軽い。もう一つの世界へ は探している途中
   - この枝には速さの検査(#11100)がまだ重なっていない。作り方の番号 53 の突き合わせ(曲線の無い曲が1音も変わらない事)もまだ

- 写しの作り方: 浅い取得なので `git clone --shared` は全部写してしまう(8GB)。`git init` → `objects/info/alternates` に元の `.git/objects` → `.git/shallow` を写す、が軽い
- 自動修正が「押せない」を残して止まった曲は、`rhythm-chart-flow-fix.js --write` → 残りを `kit/nudge.js` で半レーンずつ

## いまの様子(2026-12-27 0時ごろ オトアワセくん2 → 次の担当)

枝は4つ。下から順に重なっている。**どれも強制 push しない。PR の枝は `ctx.js ci-turn push`。**

| 順 | 枝 | 様子 | 次にする事 |
| --- | --- | --- | --- |
| 1 | `claude/song-tempo-check-1226` | PR #11100(検査だけ)。gate は「ミハリは要らない」 | CI が緑か見て、マージ係(session_0113GBaEzqzjkcWnz7gTdYCx)へ |
| 2 | `claude/departure-remake-1226` | 控え・HELL の値・作り方の番号(52)まで済み。1 を重ねてある | `ci-turn push` で PR にする(PR の文はこのメモの下)。→ ミハリくん42(session_0113GBaDZSVXbe7dgSNfFyTi)→ マージ係 |
| 3 | `claude/tempo-batch1-1226` | Stay With Me 全編・short、天翔る翼、ワルキューレ short。社長が見本を見て「4曲とも公開する」(r1226-131)。2 を重ねてある | 下の「3 の残り」 |
| 4 | `claude/tempo-batch2-1227` | きみ待ち♡ループ・Sparkling Pink Overture・Erfolg・もう一つの世界へ の下ごしらえ。譜面はまだ無い | 下の「4 の残り」 |

### 2 の PR で伝える事

- 手元の `run-checks.js --changed` は 483本中480本合格。赤3本のうち `rhythm-slide-ease-check.js` は番号を 52 にして緑
- 残り2本は `xmas-notice-wrap-browser-check.js`(tablet・yoko)。「ココ☆ナツ」のお知らせの行頭の字で、この枝では触っていない文。**古い main(55dff909)では tablet が緑だった。今の main(00aa3c5e)で赤になるかは確かめ終わっていない**。CI の「広い検査」で見る
- 演奏ノーツ列の控えは14譜面だけ書いた。`--update` をそのまま打つと、控えに無い346譜面も足されるので、足された分は戻す(hell-level-v4-snapshot.json も同じ・8譜面)

### 3 の残り(上から順に)

1. **HELL の値**(`rhythm-hell-level-check.js`): v4 が合わせ先の ±2 に入っていない。stay_with_me 47(合わせ先 50)・walkure_short 55(合わせ先 49)。表示の Lv. は変えない決め(窓口)なので、譜面のほうを直す。
   `rhythm-hell-mix.js` の variant / hellDensity を変える(walkure_short は variant 3・0.8 で軽くなった。今は variant 2・0.85)。作り直したら `kit/hellmust.js`・`hellhand.js`(2回目の束の kit)で押しにくい所を直し、その曲の SINGULARITY を作り直す
   - `rhythm-level-approved.json` の `before` は、この4曲では**外さない**。departure は外すのが正しかったが、この曲たちは表示の値と v4 が離れていて、外すと全部赤になる
2. **ワルキューレ short の MASTER と HELL**(`rhythm-chart-level-check.js`): MASTER の Lv. が 49 になり、HELL の表示 49 と並んだ。「HELL は MASTER より上」に触れる。MASTER を 48 に下げる(音から外れた単発を山場で数個抜くのが素直)。直したらお知らせの数字も直す
3. **stay_with_me_short の検査**(`rhythm-chart-rev26-check.js`・6件): つなぎ目と曲線の両方を持つ初めての曲で、検査が曲線の分を引いていない。譜面は合っている(曲線とつなぎ目を両方引くと、つなぎ目の後の打点が8分に乗る割合は 8%→44%)。
   検査に曲線の分を足すか、つなぎ目を曲線の点([88999,0],[89000,335])で書くか。検査を直すなら、緩めていない事をミハリに見てもらう
4. 台帳 r1226-131 の行が main に入ったら、譜面の控えを更新(変わるのは4曲×6譜面だけのはず)
5. お知らせの時刻を直前に取り直す(文は departure と同じ書き方。窓口にまだ見せていない)→ 全部の検査 → SINGULARITY の検査 → PR → 42 → マージ係
- 済み: HELL の手の決まり(全部緑)・速さの検査(4曲とも緑・控えから外した)・SINGULARITY・助手のセリフ(BPM とノーツ数)・見本の動画
- ワルキューレ short の MASTER は、曲線で 13→12.1ms(線は13ms)。隣へ寄せられるノーツは1つしか無く、これ以上は音そのものが拍から散っている。42 に数字を伝える

### 4 の残り

- 速さ: きみ待ち 128.06(125→130 へ上がる)・Sparkling 219.00(213→222)・もう一つの世界へ 186.09(182→190)・Erfolg 160 で一定(117.5秒に -26ms の段・3拍子)。曲線と拍の表は書いてある。拍の頭は波形の立ち上がりと0〜3ms で合う
- 作る道具を直した(Rev.53): 低い音の遅れを、曲線のある曲でも測る。Sparkling は直さないとキックが隣の16分へ移る。**検査と、曲線の無い曲の出力が1音も変わらない事の突き合わせはまだ**
- 次: `kit/tune5.sh`(狙いの Lv. 入り)で難しさを合わせる → pipeline → HELL → 見本の動画 → 窓口。今の Lv. は きみ待ち 6/7/14/21/26/H41・Sparkling 13/16/24/30/39/H51・Erfolg 9/10/19/34/40/H63・もう一つ 8/10/14/21/26/H46

### 踏んだ穴

- 写し(clone)で検査を回すと `NODE_OPTIONS` の仕掛けが二重に読まれて落ちる(写しの `tools/ci/no-production.js` を指す仲立ちに替える)。写しのビルドは `MH_SITE_SOURCE_DATE_EPOCH` を渡す
- 作り直した曲は、一覧の `chartRevision` を実際の番号にする(しないと slide-ease の検査が赤)
- `rhythm-singularity-script.js --write` は**1曲ずつ**。2曲同時に打つと片方が消える
- 難しさの設定 `chartIntensity` は HELL にも効く。地上だけに効かせるなら `chartIntensityByDifficulty`
- `xargs -L1` は行末の空白で次の行とつながる
- 見本を撮る道具に `--ver "short ver."`・`--ver 原曲` を足した(題名に副題が付く曲・版のある曲)

## 前の下調べ(1回目の束は済み)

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
