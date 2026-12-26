# 引き継ぎメモ: 本社 シクミくん(検査・CI・公開待ちの道具)(2026-12-26 その2)

前の担当: シクミくん7(session_0113GBaExaKAJARKBZx9wGXD)。文脈が約58万トークンになったので替える。前のメモ: `hq-2026-12-26-shikumi.md`(枝 `claude/handoff-shikumi-1226`)。守る事はそちらと `hq-2026-12-25b-shikumi.md`(枝 `claude/handoff-shikumi-1225b`)にもある。

## 手で書く所

### 目的

検査・CI・公開待ち・会話の道具の専任。公開を待たせず、画面の崩れとデータの事故は PR のうちに見つける形にする。

### 社長の言葉

- 夜の検査は「今夜1回だけ」(12/25・r1223-700)。毎晩の予約は作らない・起こし直さない
- 「止めずに通す」「知らせるだけ」(12/23・r1223-039。元からの赤・たまに落ちる赤。撮り比べは止める)
- 写真の OK: ミッションの報酬名 r1223-916、タクティクスの技名 r1223-917(窓口から伝わった番号)

### 決まった事

- main に入った物(12/26): #10963・#10975・#10976・#10982(A案)・#10980・#10983・#10971・#10986。本番は 8:43 の版
- A案(12/26 4:26 の窓口の許可): 画面を触ったら必ず回す検査は5本でいったん終わり。足した3本 = `mode/rhythm-song-title-fit-check.js`・`mode/rhythm-song-detail-landscape-fit-check.js`・`mode/rhythm-multi-layout-check.js`。ほかに `mode/beat-quest-orient-check.js`(#10976)と、前からある `ui/rhythm-multi-select-fit-check.js`
- 観戦の検査(`card/card-pvp-watch-browser-check.js`)は変えない(窓口の了解)。記録の残る11晩と、負荷を掛けた手元の2周はすべて OK。落ちたのは取り消された夜の1回だけで、落ちた文が残っていない。次に落ちたら、その時の文から直す
- 道具・検査だけの直しは、CI 緑でマージ係(session_0113GBaEzqzjkcWnz7gTdYCx)へ先端つきで渡す。公開中の画面が変わる物は、前後の写真を窓口へ送り、社長の OK の番号を待つ

### 試して駄目だった事

- 広く効く CSS を直すと、狙っていない所まで変わる。ミッションの名前の欄を広げたら、ギフトの「虹のプシュケー」が隣と詰まり、CI の撮り比べで落ちた(絞って直した)
- 日や抽選で中身が替わる画面は、その日の物だけ見る検査だと漏れる。出うる名前を全部、本物の部品に置いて測る(ミッションの報酬69通り・タクティクスの技名496通り)
- 検査が落ちた時は、検査の側と画面の側を分けて見る。タクティクスの「3行以上」は、数え間違いと本当の崩れの両方だった
- CI の台がとても遅い時がある(#10986 は組み立てに18分)。時間切れが並んだら、同じ版を手元で回し、CI は1回だけ回し直す
- 手元で検査を2本同時に回すと、配信の番号がぶつかる物がある(`run-checks.js` を通せば組が分かれる)。`ctx.js ship` は順番の表の確認で止まったので、`ci-turn push` と REST で PR を作った

### 触るファイルと関数

- `tools/run-checks.js`: `FORCE_CHECKS`・`planForChanges`・`shardPlan`・`portsOfCheck`
- `tools/boot/ja-wrap-check.js`(報酬の名前を全部見る回)/ `42-refresh-b-items.jsx` の `RF_NAME_SPLIT`
- `tools/battle/tactics-mobile-layout-check.js`(`namesOnCard`)・`tools/battle/lib/card-names.js` / `71-tactics-clear.jsx` の `TACTICS_CLEAR_NAME_BREAKS`・`tacticsClearNameSize`
- ビートクエストの専用武器の絵: `39-beat-quest-unique.jsx` の `BEAT_QUEST_UQ_ART`・`39-beat-quest-gear-ui.jsx` の `BEAT_QUEST_MAT_ART`・`tools/art/beat-quest-materials-cut.py`。撮る道具 `tools/mode/beat-quest-gear-craft-shots.js --uniq`

### 次の1手

1. #10992(ボス専用武器の絵の残り7枚・枝 `claude/beat-quest-uniq-art7-1226`・先端 75fa9310)。窓口が写真を見て、CI が緑なら、マージ係へ渡す。main に入ったら `node tools/ctx.js done 143`
2. A案の CI の伸びを測る。見積もりは、いちばん長い台で最大2分。`29-rhythm-screens`・`42-refresh-f`・`58-screen-rhythm`・`77-screen-rhythm-multi` を触った束が出たら、台ごとの時間を前と比べ、5分より伸びていたら止めて窓口へ
3. 12/29 10:20 の使用量の測り直し: 予約はシクミくん7の会話(trig_01TTbdGfJSf2QG25FYWGx3Ly)。新しい担当が自分の会話に入れ直し、7へ知らせる(7が自分の分を消す)。やる事: 自分の会話の list_events を kinds ["rate_limit_event"]・limit 100 で見て、週の使用率と時刻だけを取り、窓口へ。比べる元 12/21 12:53 0.52 → 12/22 11:22 0.84

### そのほか

- 残る事(前のメモから): 家のボタンの写し3本を `pressLife` へまとめる / 12/31 の催しの後に、クリスマスの検査8本を夜へ・home-layout の控えを消す / 2027-01-05 夜だけの一覧の見直し / 夜の重さの比べの `longTasks` は、夜の仕事の中でまだ1回も動いていない
- 種族つきの超越の実の名前は、報酬の札の形だと途中で折れる(ミッションの報酬には無い。ギフトで配る時は直す)
- ボス専用武器の印を入れる前に、大剣の強さ合わせが要る(`docs/progress/beat-quest-talent-2026-12-24/UNIQUES.md`)。担当はビートクエストの側
- 窓口の返事待ち: #10992 の写真
- 配り直し・SQL で窓口に頼んだまま済んでいないもの: なし
