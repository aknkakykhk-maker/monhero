# 引き継ぎメモ: 音とずれた譜面の直し(2026-12-27 9:40 オトアワセくん6)

次の会話は CLAUDE.md → `tools/mode/CLAUDE.md` → このメモの順に読む。前の会話の中身は読みに行かない。
**このメモは、いちばん後ろの束の枝(いまは `claude/tempo-batch5-1227`)の物がいちばん新しい。**

## 目的

登録した速さや拍の頭が音と違い、ノーツが音とずれている曲を、ひどい順に4曲ずつ作り直す。難しさは今と近いまま。

## 社長の言葉

- 1回目の見本の動画を見て「4曲とも公開する」(r1226-131)。2回目も「4曲とも公開する」(r1226-149・窓口から聞いた)

## 決まった事

- r1226-115〜118: departure は案A / 記録と自己ベストはそのまま残す / Grievous Lady の EASY・NORMAL はずらす / ほかはひどい曲から4曲ずつ、難しさは今と近いまま・見本の動画を見せてから公開
- r1226-131: 1回目の4曲を公開する(main に入っている) / r1226-149: 2回目の4曲を公開する(台帳は main に入った)
- 3回目・4回目の4曲ずつ: 見本の動画を窓口へ渡した。**社長の返事待ち(窓口が朝にまとめて聞く)**。OK まで PR を出さない
- 判定しきれない3曲(eiyuu_no_akashi・gourmet_race_dx・erfolg_piano)は触らない

## いまの様子(枝は下から順に重なっている。強制 push しない)

| 枝 | 様子 |
| --- | --- |
| departure(#11109)・1回目(#11128) | 本番に出た。本番のファイルで確かめ済み |
| `claude/main-red-cross-1227`(a9b880c53) | **PR #11137**(main の赤の直し)。マージ係が社長の許可を待っている |
| `claude/tempo-batch2-1227`(db3c1e6f1) | **PR #11140**(2回目の4曲)。CI 成功・ミハリくん46の OK 済み。マージ係へ渡した。マージ待ち |
| `claude/tempo-batch3-1227` | 2回目の先端を重ね、お知らせ・セリフ・例外の整理まで済み。Wrath of the Thorn King を作り直して動画も差し替えた。社長の返事待ち |
| `claude/tempo-batch4-1227` | 3回目の束を重ね、同じ所まで済み。社長の返事待ち |
| `claude/tempo-batch5-1227`(このメモの枝) | 4回目の束を重ね、同じ所まで済み。社長の返事待ち |

役: 窓口 session_0113GBaCCe57vnmvsZ6f3TFr / マージ係 session_0113GBaEzqzjkcWnz7gTdYCx / 検査部 検査部は代わりが早いので、頼む前に窓口の最新の便を見る。いまはミハリくん49 session_0113GBaEwCyE9wbX4zQRgzLc

## 次の1手(上から順に)

1. #11140 が main に入ったら、本番で4曲を確かめて窓口へ一言
   (`curl <本番>/monster-hero/data/rhythm-mode.js` を、5回目の kit の `prod.js` で手元のビルドと比べる。本番の版は `monster-hero/version.json`)
2. **3〜5回目の束**: 窓口が社長の返事を知らせる。OK が出た束から1束ずつ、番号の順に。残りの手順は:
   main を取り込む(台帳の行が要る)→ お知らせの時刻を取り直す(`notice.py` をもう一度打つと、同じ題の1件を今の時刻と数字で作り直す)→ 公開中の譜面の控え2本を `--update --reason "… 台帳「<行の一部>」"` →
   `rhythm-released-play-notes-lock.json` は控えに無かった譜面(SINGULARITY など約360)が足されるので、その分は消して `changedCount` を直す →
   `changelog-id-stable-check.js --fix` → `run-checks.js --changed --base origin/main` → **選ばれなかった譜面の検査も手で回す**(`par.sh`・下)→ `ci-turn push`(裏で)→ ミハリ → 緑でマージ係
3. **新しい6回目は、窓口の合図まで始めない**。候補: 速さの検査の `--report` のひどい順。make_room は 154.9 か 103.4(3つ割り)かを先に決める。megalovania_smash は 120・3つ割りで、ずれは6msなので速さの表だけかもしれない。
   残りは eiyuu_no_akashi_milktea・pandora_boss_remix・rebellion 2曲・hopes_and_dreams_short・beyond_the_same_sky 2曲(歌い分けの手作り。作り直しではなく時刻だけ動かす案から考える)・emerald_rush。
   ワルキューレ全編は162だが4〜8分ごろの拍が弱く、決めきれないので外してある
4. 後でよい直し(ミハリくん46の指摘・遊ぶ人には出ない): `31-debug-ui.jsx` のデバッグの試し打ちの表(`BEAT_QUEST_TRIAL_EXTRA_GRID`)に、直した曲の古い拍が残っている(もう一つの世界へ・魔窟の旋律・綺季一閃・戦場の疾風・MF × ICHIKA MIX・Monster Hero -Another-・BRAND NEW SKY・僕たちのページは晴れ模様)。
   `rhythm-intro-head-fix.js` は速さの曲線を知らないので、曲線のある曲に使うと時刻がずれる(5回目の kit の `head1.js` を使う)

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

- **作り直す曲は、曲の一覧の `flowPlacement:true` と、`rhythm-held-band-existing.json` の上の一覧(手の仕上げをしない曲)に残っていない事を先に見る**(Wrath of the Thorn King で両方漏れて作り直しになった)。`rhythm-chart-flow-check.js` が赤で知らせる
- 頭のノーツは2秒より後・**3秒より前**。`early2.js` で外した後に3秒を超える事がある(`rhythm-song-challenge-check.js`)→ `head1.js` でほかの難易度の最初の音にそろえる
- 枝を重ねる時は `mrg.sh`(作業フォルダを使わずに重ねる)、docs 抜きの写しは `mk.sh`、食い違いは `resolve.py`

- **写しの作り方**: 浅い取得なので `git clone --shared` は8GBを全部写す。`git init` → `.git/objects/info/alternates` に元の `.git/objects` → `.git/shallow` を写す → `update-ref` → `reset --hard` が軽い。`tools/node_modules` はリンク。
  `docs/` は3.8GB あるので、譜面を作るだけなら sparse checkout で外す。`NODE_OPTIONS` の `--require` を写しの `tools/ci/no-production.js` に替える(二重に読むと落ちる)
- **配信物は git に無い**。写しでは先に `node tools/build.js`。`run-checks.js` は計画を立てる所だけで2分以上かかるので、裏で本番の形で回す
- `rhythm-mode.js` を手で直した後に SINGULARITY も変わるとビルドが断る。正本(`rhythm-charts/`・`common.txt`)へ戻してから `rhythm-mode.js` を消してビルドし、`kit/blk.js` で中身を突き合わせる
- **`run-checks.js --changed` は、譜面を変えても `rhythm-chart-v3-check.js` などを選ばない**(1回目の束が main を赤にした元)。PR の前に、`tools/mode/*-check.js` のうち
  `rhythm-mode.js`・`authoring`・`rhythm-charts` を読んで、記録に出ていない物を手で回す(ブラウザなしの約50本・`ck3.sh`)。選び方の直しは窓口へ提案済み
- 作業用の写しで `docs/` を外していると、SQL や台帳を読む検査が15本落ちる。`git sparse-checkout disable` で入れてから回し直す
- 見本を撮る道具は、4・5回目の束で直した(音源を曲の一覧から引く・版のある曲を自分で選ぶ・違う曲なら止まる)
- **撮る前に MASTER を決め切る**: `rhythm-expert-master-order-check.js`(EXPERT の叩く回数・速い連打が MASTER の1.03倍まで → `thin.js`)と「最初のノーツは2秒より後」(`early2.js`・スライドも扱える)を先に通す
- 見本を撮っている間は、撮る写しの `rhythm-mode.js` を書き換えない(HELL の候補は `hs3.sh` が別の場所で作るので並べてよい)
- 静かな所で拍追いが半拍すべる事がある(速さが急に下がって戻る)。前後の速さが同じなら `fixk8.py` で拍を1つ足してつなぐ。小節の頭が全部の区間でそろえば合っている
- 帯の中の決まりより前の曲(`rhythm-held-band-existing.json`)は、手の仕上げが「何もしない」で終わる。作り直す曲は一覧から外してから生成する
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
