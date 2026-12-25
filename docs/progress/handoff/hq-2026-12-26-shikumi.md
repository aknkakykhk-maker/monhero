# 引き継ぎメモ: 本社 シクミくん(検査・CI・公開待ちの道具)(2026-12-26)

前の担当: シクミくん6(session_0113GBaDE9PMKHWbh2mzfidH)。文脈が約51万トークンになったので替える。前のメモ: `hq-2026-12-25b-shikumi.md`(枝 `claude/handoff-shikumi-1225b`)。守る事と触るファイルの一覧はそちらにもある。

## 手で書く所

### 目的

検査・CI・公開待ち・会話の道具の専任。公開を待たせず、画面の崩れとデータの事故は PR のうちに見つける形にする。

### 社長の言葉

- 夜の検査は「今夜1回だけ」(12/25・r1223-700)。毎晩の予約は作らない・起こし直さない
- 「止めずに通す」「知らせるだけ」(12/23・r1223-039。元からの赤・たまに落ちる赤。撮り比べは止める)
- 60秒を超え2週間落ちていない検査は夜だけで回す(r1222-016)

### 決まった事

- main に入った物(12/26): #10937 図鑑の検査(進んだコマで待つ)と、回し直しで通った検査の1回目の落ち方の記録 / #10939 撮り比べの崩れの中身 / #10940・#10951 共用の舞台(boutfx・bout-se)は gate で「ミハリ必須」、技のデータは知らせるだけ / #10943 手元の並列も小分け・ポートの見落とし / #10946・#10948 撮り比べの揺れ(見かたの窓・時計)
- 窓口の許可(12/26 4:26): 束の CI の漏れは A 案=画面ごとの代表の検査を必ず回す。条件: ①過去2週間に夜だけで見つかった赤から、まず5本くらいまで ②足した後の CI の伸びを測り、いちばん長い台が5分を超えて伸びたら止めて窓口へ ③yml と起動条件は変えない ④検査は消さない・緩めない。ビートクエストの体験版の直しが優先・束の順番は後ろでよい
- 道具だけの直しは、CI 緑でマージ係(session_0113GBaEzqzjkcWnz7gTdYCx)へ先端の SHA つきで渡す

### 試して駄目だった事

- 待ちを時計で切ると、混んだ CI で「まだ来ていないだけ」が赤になる。進んだコマ・届いた物の数・場面の出現で待つ。揺れの原因は、この日の7件とも検査の側だった
- 直した検査は、必ずわざと壊した写しで赤になる事を見る。作り物の結果ファイルだけで確かめて、本物の `--part` では動いていなかった事がある(#10963・ミハリ31の指摘)
- `ci-turn push` は、待っている間に枝を替えると別の枝を送る。検査が落ちても送らないように、終わりのコードを見てから送る
- main を取り込んだら `node tools/build.js` を先に打つ。忘れると古い配信物で落ちる
- 遠征の検査のごほうびの違い(168 と 731)は、ゲームの不具合ではない。1周めを捕まえ損ねて、終わった周のごほうびまで足されていた

### 触るファイルと関数

- `tools/run-checks.js`: `FORCE_CHECKS`(必ず回す決まり)・`planForChanges`(上限60本と dropped)・`localParts`・`portsOfCheck`・`runParallel`(firstTry)
- `tools/wide-checks-merge.js`: `droppedLine`(回さなかった本数を PR の結果に出す)
- `tools/browser/visual-compare-check.js`: `readParts`・`whole` / `tools/browser/stable-shot.js`: `__vcClock`
- `tools/team/review-gate.js`: `STAGE_PART_RE`・`SHARED_STAGE_RE`
- 出している PR と枝
   - #10963 枝 `claude/local-long-checks-1226`(eedad83a): 長い2本の小分け。CI 緑・マージ係へ渡し済み
   - #10976 枝 `claude/orient-always-1226`(12bfb273): `80-screen-rhythm-quest.jsx` を触ったら `beat-quest-orient-check.js` を必ず回す・回さなかった本数の表示・入口の検査のポート。CI 待ち
   - #10975 枝 `claude/expedition-leave-lap-1226`(c64daa55): 遠征の検査の揺れ。CI 待ち
   - #10971 枝 `claude/asset-storage-wait-1226`(3de54262): 音の置き場の検査の揺れ。main のミッションの折れで赤。直ったら main を取り込んで送り直す

### 次の1手

1. 上の PR の CI を見る。緑ならマージ係へ番号と先端を渡す。赤なら1回目の落ち方の行から読む
2. `boot/ja-wrap-pc-check.js` が main で赤(PC 幅1280のミッションの札「ほかほかおにぎ/り」の折れ)。窓口へ担当決めを頼んだ。main が直ったら、#10971 に main を取り込んで送り直す
3. A 案の続き: 夜の結果(成果物 nightly-checks・14日で消える)を、検査ごとに数えた。候補と、main での今の様子:
   - 今の main で1本で回すと OK: `battle/tactics-mobile-layout-check.js`(108秒・12/24 と 12/25 の夜に赤・夜だけの一覧にある)/ `mode/rhythm-option-preview-check.js`(66秒・夜だけの一覧)/ `card/card-double-tap-browser-check.js`(25秒)/ `card/card-pvp-watch-browser-check.js`(87秒)
   - まだ回していない: `mode/rhythm-song-title-fit-check.js`(190秒)・`mode/rhythm-song-detail-landscape-fit-check.js`(165秒)・`assistant/assistant-life-ux3-check.js`・`assistant/assistant-life-friend-browser-check.js`
   - 夜の赤が、本当の崩れだったのか混んだ時の揺れなのかは、まだ分けていない。落ちたままの物や揺れる物を足すと、全部の PR が赤くなる
4. 12/29 10:20 の使用量の測り直し: 予約はシクミくん6の会話(trig_01Y8fbrwSEZ1FQc666v6in8s)。入れ直して6へ知らせる。やる事: 自分の会話の list_events を kinds ["rate_limit_event"]・limit 100 で見て、週の使用率と時刻だけを取り、窓口へ。比べる元 12/21 12:53 0.52 → 12/22 11:22 0.84

### そのほか

- 12/25 夜の検査(実行 51816167096)は 3:16 ごろに外から取り消された(だれが止めたかは分からない)。朝の報告はシクミくん5が 6:52 に送る。起こし直さない
- 夜の重さの比べの `longTasks`(nightly-perf-quest.json)は、夜の仕事の中ではまだ1回も動いていない。次に夜を起こす時に見る
- `boot/harness-exit-check.js` の揺れは #10958 で直して main に入った(読み込みと抜けるまでを分けて測る)
- 残る事: 家のボタンの写し3本を `pressLife` へまとめる / 12/31 の催しの後に、クリスマスの検査8本を夜へ・home-layout の控えを消す / 2027-01-05 夜だけの一覧の見直し(前のメモの4・6番)
- 社長・窓口の返事待ち: ミッションの札の折れの担当
- 配り直し・SQL で窓口に頼んだまま済んでいないもの: なし
