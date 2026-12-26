# 引き継ぎメモ: 音とずれた譜面の直し(2026-12-27 5:45 オトアワセくん4 → 次の担当)

次の会話は CLAUDE.md → `tools/mode/CLAUDE.md` → このメモの順に読む。前の会話の中身は読みに行かない。
**このメモは枝 `claude/tempo-batch2-1227` の物がいちばん新しい**(ほかの枝の同じメモは古い)。

## 目的

登録した速さや拍の頭が音と違い、ノーツが音とずれている曲を、ひどい順に4曲ずつ作り直す。難しさは今と近いまま。

## 社長の言葉

- 1回目の見本の動画を見て「4曲とも公開する」(r1226-131)。2回目も「4曲とも公開する」(r1226-149・窓口から聞いた)

## 決まった事

- r1226-115〜118: departure は案A / 記録と自己ベストはそのまま残す / Grievous Lady の EASY・NORMAL はずらす / ほかはひどい曲から4曲ずつ、難しさは今と近いまま・見本の動画を見せてから公開
- r1226-131: 1回目の4曲を公開する(main に入っている) / r1226-149: 2回目の4曲を公開する(#11126 で main に入る見込み。5:35 の時点ではまだ)
- 3回目の4曲: 見本の動画を窓口へ渡した。**社長の返事待ち(窓口が朝に見せる)**
- 判定しきれない3曲(eiyuu_no_akashi・gourmet_race_dx・erfolg_piano)は触らない

## いまの様子(枝は下から順に重なっている。強制 push しない)

| 枝 | 様子 |
| --- | --- |
| departure(#11109) | 束97 で本番に出た。本番のファイルで確かめ済み。済み |
| `claude/tempo-batch1-1226`(88d895a72) | **PR #11128**。CI 全部緑・ミハリくん45 の OK 済み。マージ係が束100 に載せる(6:45〜7:00ごろの見込み)。先端は動かさない |
| `claude/tempo-batch2-1227`(このメモの枝) | 1回目の束(main 束97 入り)を重ね済み。手元の検査468本のうち466本が合格。赤は譜面の控え2本だけ |
| `claude/tempo-batch3-1227`(f422651e7) | 譜面・HELL・SINGULARITY・見本の動画まで完成。社長の返事待ち |
| `claude/tempo-batch4-1227`(c0ec6a16f) | 4回目の下ごしらえ。3回目の束の上 |

役: 窓口 session_0113GBaCCe57vnmvsZ6f3TFr / マージ係 session_0113GBaEzqzjkcWnz7gTdYCx / 検査部 ミハリくん45 session_0113GBaCjPWHNen7HhqVML43

## 次の1手(上から順に)

1. **束100 が main に入ったら**、本番で Stay With Me 2曲・天翔る翼・ワルキューレ short を確かめて窓口へ一言
   (`curl <本番>/monster-hero/data/rhythm-mode.js` を読んで、拍の表・Lv.・ノーツ数を main と比べる)
2. **2回目の束の PR**: main を取り込む(台帳 r1226-149 が要る)→ ビルド → 控え2本を `--update --reason "… 台帳「<r1226-149 の行の一部>」"` で更新
   → `rhythm-released-play-notes-lock.json` は控えに無かった譜面(SINGULARITY など約360)が足されるので、その分は消して `changedCount` を直す → お知らせの時刻を取り直す → `changelog-id-stable-check.js --fix`
   → `run-checks.js --changed --base origin/main` → `ci-turn push "題" --body-file <本文>`(裏で・道具は30分で切れるので、切れたら打ち直すと元の順番に戻る)→ ミハリ → 緑でマージ係
3. **3回目の束**: 社長の OK が出たら、2回目が main に入ったあとに同じ手順。お知らせ(4曲の Lv.・ノーツ数)・前のお知らせのノーツ数・助手のセリフ(`listen:wrath_of_the_thorn_king` の「229ノーツでLv.22」・`listen:freedom_dive` の Lv.・ノーツ数)・全部の検査がまだ
4. **4回目の束**(下)
5. その後は速さの検査の `--report` のひどい順。次は monster_hero_another・brand_new_sky・megalovania_smash(160・3つ割り。ずれは6msなので速さの表だけかもしれない)・seasons_of_a_little_plaza。ワルキューレ全編は162だが4〜8分ごろの拍が弱く、決めきれないので外してある

## 4回目の束(枝 `claude/tempo-batch4-1227`・道具は `docs/progress/beat/tempo-fix-batch4-2026-12-27/kit/`)

| 曲(トラック名) | 音の速さ | 今の Lv.(E/N/H/X/M) | 作った譜面の Lv. | HELL の合わせ先(v4・±2) |
| --- | --- | --- | --- | --- |
| 綺季一閃 全編(eiki_boss) | 153→155.4 へ上がる | 8/10/16/25/31 | 8/10/16/24/33(設定での見込み) | 48 |
| 綺季一閃 short | 同じ。101秒のつなぎ目 +28ms(全編との突き合わせ) | 9/10/17/25/28 | 9/9/18/23/31 | 45 |
| 戦場の疾風 | 139.4→142 へ上がる | 8/9/14/26/30 | 7/9/14/25/31 | 47 |
| MF × ICHIKA MIX(atsu_cup_theme) | 168.6 前後で揺れる | 7/9/14/21/26 | 7/9/15/20/27 | 38 |

- 綺季一閃 全編は、自動修正が MASTER に押せない所を残して止まった → `rhythm-chart-flow-fix.js --write` → `nudge.js`
- 次は `early2.js` → `song.sh <曲> back`(1曲ずつ)→ 見本の動画 → 窓口 → HELL → SINGULARITY
- 見本の区間: MF 71-85・116-132 / 綺季一閃 17-31・233-249 / short 17-31・173-189 / 戦場 95-109・173-189
- MF × ICHIKA MIX は、曲の前半と後半で小節の頭が2拍ずれる(メドレーのつなぎ)。前半に合わせた
- 綺季一閃の手組みの見せ場(`singularity/hand/kiki_issen.json`)は、小節の頭が1拍動いたので番号を1つ減らしてある

## 触るファイルと関数

- 曲ごと: `tools/mode/authoring/rhythm-song-registry.json`(速さ・`warpPoints`・`splices`・難しさの設定)/ `tools/mode/song-files/common.txt`(拍の表・Lv.)/ `tools/mode/rhythm-hell-mix.js` の曲の行 / `monster-hero/rhythm-charts/<曲>.js` / `monster-hero/data/rhythm-singularity.js`
- 控え: `rhythm-released-chart-lock.json`・`rhythm-released-play-notes-lock.json`・`rhythm-song-tempo-baseline.json`・`authoring/hell-level-v4-snapshot.json`(直した曲だけ)
- 知らせ: `monster-hero/data/changelog.js`・`33-rhythm-assistant-session-lines.jsx`・`docs/progress/beat-assistant-session/lines/listen-<曲>.txt`

## 気をつける事

- 試して駄目だった事: 「だって、すきだもん…」の曲線を打点に寄せて細かくする(別の測り方では今の曲線がいちばん合っていた)/ 速さの検査で低い音の遅れを引く(FREEDOM DiVE↓ は緑になるが、検査は変えず控えに理由を書いて残した)

- **HELL の難しさの合わせ先は `rhythm-level-approved.json` の before の HELL**(±2)。今の譜面を測った値ではない
- ミハリの申し送り: Stay With Me の2曲は、別の測り方だと音の山がノーツより10〜20ms早い。社長から「少し遅い」と言われたら最初にここを見る
- 見本を撮る道具の自動演奏が外れる(「途中で切れた」が1回以上)区間は使わない。区間をずらす
- 3回目の Wrath of the Thorn King は、下ごしらえの「3拍子・106」が見立て違いで、4拍子・1拍3つ割り(`confirmedTiming`)で作った
- 枝の古い親が手元に無い時は、その枝のコミットを番号で `--depth=1` 取得し、親がそろったら `.git/shallow` からその番号を外す(`git fetch --depth=1` を枝に打つと、また印が付く)

## 試して駄目だった事・前の会話までに分かった事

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
