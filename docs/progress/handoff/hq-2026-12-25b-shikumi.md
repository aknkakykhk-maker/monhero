# 引き継ぎメモ: 本社 シクミくん(検査・CI・公開待ちの道具)(2026-12-25 その2)

前の担当: シクミくん5(session_0113GBaBxJMg7sEve5869WD3)。文脈が約50万トークンになったので替える。前のメモ: `hq-2026-12-25-shikumi.md`(枝 `claude/handoff-shikumi-1225`・先端 61f420b1。守る事と、触るファイルの一覧はそちらにもある)

## 手で書く所

### 目的

検査・CI・公開待ち・会話の道具の専任。公開を待たせず、画面の崩れとデータの事故は PR のうちに見つける形にする。

### 社長の言葉

- 夜の検査は「今夜1回だけ」(12/25・r1223-700)。毎晩の予約は作らない
- 外に頼む絵は「専用の場所にする」(12/25・r1223-661)
- 「止めずに通す」「知らせるだけ」(12/23・r1223-039。元からの赤・たまに落ちる赤。撮り比べは止める)

### 決まった事

- 12/25 に main に入った物: #10816・#10829(絵の受け取り先 `art/inbox`・錠・家具の検査がくじの喧嘩で落ちる直し)/ #10826(夜の比べに長い仕事の回数)/ 4さんの #10805・#10810・#10814・#10815
- #10835・#10836(助手ライフと家具の検査)・#10905(`beat-quest-bout-room-check.js` を短く)も main に入った。**マージ待ちは無い**
- 絵の受け取り: 枝 `art/inbox` から PR を作らない・枝ごと重ねない。写す手順は PATROL.md。目印のコミットが main に無いので消されない
- 頼み文の検査: main へコミットさせる新しい頼み文は落ちる。前の63件は `chappy-prompt-main-old.json` の本数だけ見逃す
- 「不安定」に入るのは、NG で終わり(時間切れは対象外)、ほかの枝3本以上で同じ所が落ち、件数が増えていない時だけ(`wide-checks-merge.js` の flakyBranches)。行に「時間切れ・Timeout」があると入らない
- 検査を確かめる相手は、いまミハリくん22(session_0113GBaBs1N5QsVzK2ZETQk3)。替わっていたら窓口に聞く

### 試して駄目だった事

- 「たまに落ちる=検査の揺れ」と決めない。家具の⑧の「0個」は、ゲームが本当に落ちていた(React #185。イエナオシくんが #10824 で直した)。落ちた瞬間の画面を撮ると早い
- 乱数の種の固定だけでは、読み込みの順でくじを引く回数がずれて残りうる。くじの元から外す方が確か
- main を取り込んだ後は `node tools/build.js` を先に打つ。忘れると `build.js --check` と `data-cache-key-check.js` が落ちる
- `run-checks.js --changed --list` は軽くない(組み立てが走る)。選ばれる物だけ見るなら `--plan`
- 大きい所への `grep -r`(docs・tools 全部)は2分を超える
- 混んだ状態は、CPU を遅くする(CDP の setCPUThrottlingRate 12倍)方が、5本同時より確かに作れた

### 触るファイルと関数

- 頼み文の検査: `tools/art/chappy-prompt-check.js` / 錠: `tools/team/decision-locks.json` の chappy-prompt-set
- 夜の重さの比べ: `tools/mode/beat-quest-perf-nightly.js`(`longCompare`・`longOnce`)。結果は `nightly-perf-quest.json` の `longTasks`
- 助手ライフの検査の共通の部品: `tools/assistant/life-browser-shared.js`(`pressLife`。#10835)
- 家具の検査: `assistant-life-furn-browser-check.js`(⑥は #10836)・`assistant-life-furn-stagec-browser-check.js` / 喧嘩中の見え方: `life-rel-browser-check.js`

### 次の1手

1. `mode/beat-quest-bout-room-check.js` の見守り: 束の CI で横187秒・縦139秒(12/25・10技。前は441〜600秒超え)。1技あたり約19秒なので、30技くらいで10分の上限。**20技に近づいたら、技でも分けて4本にする**(`tools/ci/parts.js` の pick。yml は触らない)。全部を本物の WebGL で見る時は `--real`
2. **今夜の夜の検査**: シクミくん5がこのまま受け持つ(窓口の了解済み・12/26 1:40)。結果を窓口へ知らせた後に交代する。やる事: `node tools/ctx.js nightly --start` → 朝7時ごろに結果を見て、窓口へ短く ①落ちた検査と原因の見立て(12/25 1:40 の実行 51626945195 と比べる) ②重さの比べ(`longTasks` が初めて動いたか)。夜中に社長へは知らせない
3. **12/29 10:20 の使用量の測り直し**: 予約は同じく5の会話(trig_01TQUcV2o6jbnz67pPQT2qAF)。入れ直して5へ知らせる。やる事: 自分の会話の list_events を kinds ["rate_limit_event"]・limit 100 で見て、週の使用率と時刻だけを取る。比べる元 12/21 12:53 0.52 → 12/22 11:22 0.84
4. 急ぎでない: 家のボタンの同じ押し方の写しが3本残る(`assistant-art-scenes-check.js:174`・`life-stand-before-after-shots.js:72`・`card-life-limit-browser-check.js:259`)。次にその辺りを直す時に `pressLife` へまとめる(窓口も了解)
5. オチナイくん5(session_0113GBaBbQGXqrPDbsyhstiV)が、`image/dye-recolor-worker-check.js` ③の固まりを30秒で止める直しをする。相談には答え済み。共通の部品は作らない
6. 12/31 の催しの後: クリスマスの検査8本を夜へ・`run-checks-known-fail.json` の home-layout の控えを消す / 2027-01-05: 夜だけの一覧を見直す

7. 窓口の頼み(12/25 夜・急がない・5では直していない。まだ何も調べていない):
   - **撮り比べの記録**: 「更新履歴の崩れ 1」のように件数しか残らない。落ちた時に中身が分かるよう、崩れの内容と違いの絵も CI の記録に出す案を作る(入口: `tools/browser/visual-compare-check.js`)
   - **gate の要否**: サクセスとビートクエストで共用の舞台のファイルを触った #10929 を「ミハリ不要」と出した。まず理由を調べ、公開中のサクセスに影響し得るファイルを触ったら知らせる案を出す(検査を重くしすぎない形で。入口: `tools/ctx.js gate` と `docs/rules/REVIEW_GATE.md`)。CI の合否に関わるならミハリの確認を通す
   - **図鑑の技の検査の「測れない」**: `tools/monster/dex-tech-foe-check.js` が CI で「844×390: Mocchi A / B 測れない」と2回赤になった。①「測れない」の時に、舞台が作り直されたか(`g === window.__msxFx`)と、描画面が生きているか(`g.ok()`)も出す ②1度測れなければ、その大きさはそこで止める(全部測れないと時間切れになり、理由が残らない)。検査は緩めない。くわしい事はミハリくん29とマージ係に聞く

### そのほか

- 長い仕事の手元の数字(12/25・各3回): 24時間前の main 95842ea23 が3回(1〜3)→ 05c538fe1 が13回(12〜19)。増えた分は、技の新しい舞台の用意と再生に重なる。実機の重さではない。ビークエくん61へ伝えた
- 残る小さな穴: `main-repairs`・`nightly-checks` は成果物を名前だけで取る。夜を途中から回し直すと前の回を読みうるので、必ず新しく起こす
- PR の無い枝: `claude/furn-crash-probe-1225`(落ちる不具合の再現・調べ用)は、直しが main に入ったので捨ててよい。`claude/handoff-shikumi-1225` はメモだけ
- 役の表の「シクミ」は、次の会話の番号に `node tools/ctx.js who set シクミ <会話>` で替える
- 守る事: 検査を消さない・緩めない・飛ばさない。yml を足さない・on: を変えない。強制 push をしない。PR は `ci-turn push` で送る。マージはマージ係。CI の合否に関わる直しはミハリの確認を通す
