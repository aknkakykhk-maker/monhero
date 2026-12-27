# 引き継ぎメモ: 音とずれた譜面の直し(2026-12-27 3:50 オトアワセくん3 → 次の担当)

次の会話は CLAUDE.md → `tools/mode/CLAUDE.md` → このメモの順に読む。前の会話の中身は読みに行かない。
**このメモは枝 `claude/tempo-batch1-1226` の物がいちばん新しい**(ほかの枝の同じメモは古い)。

## 社長の決め(台帳)

- r1226-115〜118: departure は案A で公開 / 記録と自己ベストはそのまま残す / Grievous Lady の EASY・NORMAL はずらす / ほかはひどい曲から順に、難しさは今と同じ・見本の動画を見せてから公開
- r1226-131: 1回目の4曲を公開する(main に入っている) / r1226-149: 2回目の4曲を公開する(窓口から聞いた。**main の台帳に行があるかはまだ見ていない**)
- 判定しきれない3曲(eiyuu_no_akashi・gourmet_race_dx・erfolg_piano)は触らない

## いまの様子(枝は下から順に重なっている。強制 push しない)

| 枝 | 先端 | 様子 |
| --- | --- | --- |
| `claude/song-tempo-check-1226` | — | #11100。束96 で main に入った。済み |
| `claude/departure-remake-1226` | 2e8401eaf | #11109。CI 全部緑・ミハリの OK 済み。マージ係が束97(#11116)に載せた。**先端は動かさない** |
| `claude/tempo-batch1-1226` | このメモの枝 | 1回目の4曲。残りは譜面の控えと PR だけ |
| `claude/tempo-batch2-1227` | e85873bbf | 2回目の4曲(HELL・SINGULARITY・お知らせ・セリフまで)。1回目の束を重ねてある |
| `claude/tempo-batch3-1227` | 513ee9a21 | 3回目の4曲の下ごしらえ。2回目の束の上。譜面はまだ |

役: 窓口 session_0113GBaCCe57vnmvsZ6f3TFr / マージ係 session_0113GBaEzqzjkcWnz7gTdYCx / 検査部 ミハリくん43 session_0113GBaDG4jFQwjipFgjXtEo(#11109 だけはミハリくん42 session_0113GBaDZSVXbe7dgSNfFyTi が見た)

## 次にする事(上から順に)

1. **束97 が main に入るのを待つ**(#11116。3:50 の時点で未マージ・検査は unstable)。入る前に main を取り込むと、マージ係と同じぶつかりを二度解く事になる
2. **1回目の束の PR**: main を取り込む → 譜面の控え2本(`rhythm-released-chart-lock-check.js`・`rhythm-released-play-notes-lock-check.js`)を
   `--update --reason "… 台帳「<r1226-131 の行の一部>」"` で更新 → **変わるのは4曲×6譜面だけ**のはず。控えに無い譜面が足されたら、その分は戻す → お知らせの時刻を取り直す → ビルド → 検査 → `ci-turn push` で PR → ミハリくん43 → マージ係
   - 全部の検査で出た赤は、控え2本のほかは全部直して、その検査を回し直して緑。**直した後に全部を通しで回し直してはいない**
   - ミハリに見てもらう所: `rhythm-chart-rev26-check.js` の直し(許す幅はそのまま・曲線の分を足した・「16分の半分ずらすと乗らない」確かめを足した)
3. **2回目の束の PR**: 1回目が main に入ってから同じ手順(台帳 r1226-149 の行が要る)。全部の検査を1回通し、出た赤は控え2本のほかは直した。直した後の通しはまだ
4. **3回目の束**: 難しさの設定を入れて譜面 → HELL → SINGULARITY → 見本の動画 → 窓口。下の「3回目の束」
5. ワルキューレ全編は外してある(162 BPM だが、4〜8分ごろの拍が弱く決めきれない)。その後は速さの検査の `--report` のひどい順(控えの残りは2回目の枝で26曲)
- 「ココ☆ナツ」のお知らせの行頭の字(`xmas-notice-wrap` の tablet・yoko)は main でも赤。窓口へ直しを頼んだ。この仕事では直さない

## 3回目の束(枝 `claude/tempo-batch3-1227`)

| 曲 | 音の速さ | 今の Lv.(E/N/H/X/M/HELL) | 登録した設定で出る Lv. | HELL の合わせ先(v4) |
| --- | --- | --- | --- | --- |
| だって、すきだもん…(datte_sukidamon) | 205→208 へ上がる・4拍子 | 8/9/16/25/32/46 | 8/10/16/25/32 | 42 |
| 魔窟の旋律(makutsu_no_senritsu) | 144→148.5 へ上がる・4拍子 | 8/10/19/23/27/36 | **未定** | 38 |
| Wrath of the Thorn King | 104→107.5 へ上がる・**3拍子** | 5/7/9/17/23/43 | 6/7/10/15/23 | 34 |
| FREEDOM DiVE↓ | 222.22 のまま・拍の頭 117→188ms・118.75秒から -22ms | 16/24/27/36/39/74 | 16/23/24/34/38 | 71 |

- 魔窟の旋律: 今の設定(`sustainScale` MASTER 0.2)だと、MASTER のタップが9割を超えて決まりに触れる。これを外して `challengeFactor` 1.26 前後から探す
- FREEDOM DiVE↓: 速さの検査の「集まり」が 1.77 倍で線(1.8)に少し足りない。キックが打点の上で36〜54ms遅れて見えるため(低い音を除くと0〜9msに集まる)。
  譜面を作ってからもう一度見て、それでも赤なら検査の側を直すか窓口へ相談。**控えに足して通さない**
- 使った道具と探した結果は `docs/progress/beat/tempo-fix-batch3-2026-12-27/kit/`

## この会話で分かった事

- **写しの作り方**: 浅い取得なので `git clone --shared` は8GBを全部写す。`git init` → `.git/objects/info/alternates` に元の `.git/objects` → `.git/shallow` を写す → `update-ref` → `reset --hard` が軽い。`tools/node_modules` はリンク。
  `docs/` は3.8GB あるので、譜面を作るだけなら sparse checkout で外す。`NODE_OPTIONS` の `--require` を写しの `tools/ci/no-production.js` に替える(二重に読むと落ちる)
- **配信物は git に無い**。写しでは先に `node tools/build.js`。`run-checks.js` は計画を立てる所だけで2分以上かかるので、裏で本番の形で回す
- `rhythm-mode.js` を手で直した後に SINGULARITY も変わるとビルドが断る。正本(`rhythm-charts/`・`common.txt`)へ戻してから `rhythm-mode.js` を消してビルドし、`kit/blk.js` で中身を突き合わせる
- 自動修正が「押せない」を残して止まった曲は `rhythm-chart-flow-fix.js --write` → `kit/nudge.js`。HELL は `kit/hscan.sh`(値と候補)→ `hellmust.js` → `fixat.js`(1か所ずつ)
- HELL で忘れやすい決まり: 最初のノーツは2秒より後(`early2.js`・`headcut.js`)・長押しとスライドの割合が EXPERT 以上(`band.js`・`addhold.js`)・スライドの始まりは0.5刻み・EXPERT の叩く回数は MASTER の1.03倍まで
- `hscan.sh` を並べるときは、曲・variant・密度の組が同じだとフォルダがぶつかる。`xargs -L1` は行末の空白で次の行とつながる(見本が11本撮れていなかった)
- 作り方の番号53(低い音の遅れを曲線のある曲でも測る)は、曲線の無い90曲×5難易度で1音も変わらない事を確かめた。HELL は突き合わせていない
- 前のお知らせのノーツ数は今の譜面に合わせる(`song-numbers-check.js`)。直したら `changelog-id-stable-check.js --fix` で既読の印を引き継ぐ

### 踏んだ穴

- 写し(clone)で検査を回すと `NODE_OPTIONS` の仕掛けが二重に読まれて落ちる(写しの `tools/ci/no-production.js` を指す仲立ちに替える)。写しのビルドは `MH_SITE_SOURCE_DATE_EPOCH` を渡す
- 作り直した曲は、一覧の `chartRevision` を実際の番号にする(しないと slide-ease の検査が赤)
- `rhythm-singularity-script.js --write` は**1曲ずつ**。2曲同時に打つと片方が消える
- 難しさの設定 `chartIntensity` は HELL にも効く。地上だけに効かせるなら `chartIntensityByDifficulty`
- `xargs -L1` は行末の空白で次の行とつながる
- 見本を撮る道具に `--ver "short ver."`・`--ver 原曲` を足した(題名に副題が付く曲・版のある曲)

## 作り方の手順(1曲ぶん)

1. **拍を測る**: `kit/run1.py` で打点を作り、`grid.py`(一定の曲)・`track.py`(動く曲)・`cut.py`(short)で速さとつなぎ目を出す。決めた速さで `rhythm-audio-analyze-v3.js --track <一覧の id> --bpm <速さ>` を打ち、「格子への集まり」が2倍以上で、候補の中でいちばん高い事を見る。拍の頭は解析の値を使う
2. **写しで作る**: 作業用の写し(作り方は `kit/README.md`)で、曲の一覧・`rhythm-hell-mix.js` の zero と beat・拍の表を直し、`--write` で解析 → `rhythm-chart-v3-pipeline.js --write`
3. **難しさを合わせる**: `kit/var.sh` で `challengeFactor` を何通りか回し、今の Lv. に近い物を選ぶ。HELL は `kit/hell.sh` で variant 0〜3 を比べ、モンスター4個・押せない0・水平クロス0・帯の中0で、Lv. が今に近く交差の少ない物
4. **書く**: `--release --from-authoring` → `rhythm-hell-mix.js --write` → `rhythm-song-climax.js --write` → `rhythm-chart-level.js --write` → `kit/back.js` → `tools/build.js` → `rhythm-singularity-script.js --track <曲> --write`(1曲1〜数分)
5. **確かめる**: `kit/chk.py`(前後のずれ)・`rhythm-song-tempo-check.js --song`・手の決まり・押せない所
6. **見本**: `kit/cap.sh` で今(main)と直した後(写し)の同じ区間を撮る(1本80〜160秒・3本まで並べる・「途中で切れた 0回」を見る) → `kit/mix.py` で左右に並べ、1回目は今の拍・2回目は直した後の拍の音を重ねる → `kit/vc.py` で拍の音が2ms以内かを測る → 止め絵を1枚見る。
   太鼓の無い所は拍の音では違いが分からない。拍の音の所の強さが、今より直した後ではっきり大きい区間を選ぶ
