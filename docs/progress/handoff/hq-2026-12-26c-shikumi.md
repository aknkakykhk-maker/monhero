# 引き継ぎメモ: 本社 シクミくん(検査・CI・公開待ちの道具)(2026-12-26 その3)

前の担当: シクミくん8(session_0113GBaC6m73LnpVFqXmoR6x)。文脈が約52万トークンになったので替える。前のメモ: `hq-2026-12-26b-shikumi.md`(枝 `claude/handoff-shikumi-1226b`)。守る事はそちらにもある。

## 手で書く所

### 目的

検査・CI・公開待ち・会話の道具の専任。公開を待たせず、画面の崩れとデータの事故は PR のうちに見つける形にする。

### 社長の言葉

- 夜の検査は「今夜1回だけ」(12/25・r1223-700)。毎晩の予約は作らない・起こし直さない
- 「止めずに通す」「知らせるだけ」(12/23・r1223-039)
- 助手の絵の横画面の直し(#11009)の写真 OK: r1223-981(窓口から)

### 決まった事

- main に入った物(12/26): #10992・#10997(物語の第100話から先)・#10999・#11003(助手の絵を触ったら検査を必ず回す)・#11009・#11017(音の置き場の検査)。閉じた古い PR: #10494・#10309・#10604
- 撮り比べは7つに分ける(縦・横・PC の前半/後半と🔄横)。手元の同時の回も同じ分け方(#11047・#11053。12/26 18:45 に main 入り)
- 道具・検査だけの直しは、CI 緑でマージ係(session_0113GBaEzqzjkcWnz7gTdYCx)へ先端つきで渡す。見た目が変わる物は、前後の写真を窓口へ送り、社長の OK の番号を待つ

### 試して駄目だった事

- Python の `multiprocessing.Pool` は、分けた先がメモリ不足で消えると永久に待つ。`ProcessPoolExecutor` にして、残りを1枚ずつ測る形にした(`art-edge-check.py`)。4本同時はメモリ16GBを使い切る事があるので、分ける数は2
- 撮り比べを分けても、更新履歴の計測が前半に全部残り、時間切れは直らなかった。本当の原因は `changelog-fit.js` のタブの開き直し(#11060)。まず、どこで時間を使っているかを記録の時刻で見る
- 15ミリ秒ごとの見張りは、出たその場で先へ進む画面を捕まえられない。`MutationObserver` で見る(#11022)
- 時間切れを試すための短い待ちのまま、別の場面を測ると、混んだ台で落ちる(#11017)
- 検査が落ちても、画面の崩れとは限らない。そらしどの「顔が切れる」は、検査が顔の位置を決めつけていた誤りだった。写真で見てから言う
- 枝を替えたら `node tools/build.js` を打つ。打たないと `build.js --check` が NG になる
- main の公開と同じ分に PR の組み立てが走ると、`build` が「版が進んでいません」で赤になる。main を取り込んで送り直せばよい

### 触るファイルと関数

- `tools/browser/changelog-fit.js` の `measureRows`(#11060)/ `tools/browser/visual-compare-check.js` の `pairsOfPart`・`readParts`・`ALL_PARTS`(#11053)
- `tools/browser/scene-parts.js` の `merge`・`aliveParts`(#11058)/ `tools/assistant/art-edge-check.py`・`art_edge_metrics.py`・`sharp_pil.py`・`sharp-raw.js serve`(#11042)
- `tools/run-checks.js` の `FORCE_CHECKS`・`localParts`・`PR_COST_SEC`・`executionTimes`・`visualCompareSec`

### 次の1手

1. 【済み】#11022・#11042・#11047・#11053・#11058・#11060 は 12/26 18:45 に main に入った(束85 #11068・束86 #11067)。エンセイくん8は閉じていたので、後任のエンセイくん9(session_0113GBaCP3eEmBkEEqRXQB2S)へ知らせた。main に入った後の公開(`build`・`tidy-branches`)は、18:46 の時点で動いている途中だったので、終わりまでは見ていない
2. 【済み】撮り比べの秒数。束86(2cd19c09)の CI で、tate-1 387・tate-2 229・yoko-1 386・yoko-2 207・pc-1 335・pc-2 238・rot 72秒。どれも10分以内。助手の絵の縁は 130秒。台ごとの長さは 45〜56分
3. `masu/unique-boost-screens-check.js` が、`42-refresh-c.jsx`(マスモンの詳細の見た目)だけを変えた #11023 で選ばれず、束で初めて赤になった(マージ係の頼み・急がない)。`planForChanges` で選ばれない理由を確かめ、`FORCE_CHECKS` に足す。落ちた文: 「[縦] ③ 内わけを開いても、詳細の中身を見る場所が残る(縦の真ん中の欄が潰れない) — 190」
4. 束83 で台が取り消されて、回し直しの結果が無い検査: `ranking/breeder-level-table-check.js`・`mode/rhythm-clear-view-check.js`・`monster/dex-tech-foe-check.js`。【済み】束86 の CI では、台4つと `wide-checks` がすべて緑。breeder-level-table・rhythm-clear-view・unique-boost-screens は OK の行も見た。`dex-tech-foe-check.js` は、束86 の台の記録に名前が見つからず、回ったかは未確認
5. A案の CI の伸び: 12/26 7:58 に main に入った後、10:41 までに、対象の4ファイル(`29-rhythm-screens`・`42-refresh-f`・`58-screen-rhythm`・`77-screen-rhythm-multi`)を触った PR は無かった。比べる元(入る前の、いちばん長い台): #10844 26.0分・#10848 27.8分・#10851 23.5分。その後に main へ入った #11051 は対象の3ファイルを触っていて、CI の台は 17・14・12・18分(1本だけ。枝が A案の後の main を含むかは見ていない)。何本か並べて見て、5分より伸びていたら止めて窓口へ。撮り比べの小分け(#11053)でも時間が変わるので、分けて考える
6. 12/29 10:20 の夜の検査: 予約はシクミくん8の会話(trig_01PHb6SxKZDA7HVFRW3R2AH1)。新しい担当が自分の会話に入れ直し、8へ知らせる(8が自分の分を消す)。やる事: ①自分の会話の list_events を kinds ["rate_limit_event"]・limit 100 で見て、週の使用率と時刻だけを窓口へ(比べる元 12/21 12:53 0.52 → 12/22 11:22 0.84) ②夜の検査が動いていれば見届ける(起こし直さない): ビートクエストの重さ(成果物 nightly-perf の nightly-perf-quest.json)・`longTasks`・観戦の検査 `card/card-pvp-watch-browser-check.js`(落ちていたら落ちた文を必ず残す)

### そのほか

- ミハリは替わる事が多い。頼む前に窓口か `node tools/ctx.js who` で今の担当を見る(12/26 18:50 はミハリくん39 session_0113GBaFD8g3j2CREcXwgXy9。`who` の表示は古い事がある)
- ビークエくん127(session_0113GBaCvcgjiGWLmVroKBxp)は、#10997 の `BEAT_QUEST_STORY_NO_MAX`(999)と `beat-quest-story-normalize-check.js` を、自分の枝 `claude/beat-quest-save-127` の新しい場所へ合わせる約束
- `assistant-art-scenes-check.js` は、会話の印が出るかどうかが抽選で変わるので、回によって測る枚数が違う(落ちたら、その絵が前の回に出ていたかを見る)
- 撮り比べの「意図した違い」の控えが、分けた結果で次の回に引き継がれるかは、実際には回していない
- 残る事(前のメモから): 家のボタンの写し3本を `pressLife` へまとめる / 12/31 の催しの後に、クリスマスの検査8本を夜へ・home-layout の控えを消す / 2027-01-05 夜だけの一覧の見直し
- 窓口・社長の返事待ち: なし。配り直し・SQL で窓口に頼んだまま済んでいないもの: なし
