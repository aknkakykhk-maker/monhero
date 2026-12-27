# 第3章「宝箱の島」クロードへの引き継ぎ

2026年12月27日 日本時間。社長の指示で第2章の完了を待たず、**部品を作り終えた所で交代**。この枝のゲーム画面からは、まだ第3章を遊べない。次は下の「登録の順番」から。

- 作業枝は `claude/codex-bq-ch3-build-20261227`。実装の最終コミットは `661c5ae6`。第2章の `claude/codex-bq-ch2-build-20261227` の [3df1f0c4](https://github.com/aknkakykhk-maker/monhero/commit/3df1f0c416532350910e064b709ab8dba63a2ee9) から分岐。以降の港の更新は未取り込み。引き継ぎ時の港は3寸法で通し確認中。
- [連絡用の枝の依頼と決定](https://github.com/aknkakykhk-maker/monhero/blob/chappy/beat-quest-handoff/docs/progress/beat-quest-handoff/requests/codex-1227-4-ch3-answers.md) ／ [採用した企画・見本・数値表への入口](https://github.com/aknkakykhk-maker/monhero/blob/2ffb58272805ad9dd39953cb2b50e8b5c1ce145c/REPORT.md) ／ [4件の回答](QUESTIONS.md) ／ [進み具合](STATUS.md)。台帳の元の担当は codex21、作業番号177。
- 公開の印は切。main への取り込み、PR、強制 push なし。第1章の体験版、合体技、既存の絵、保存キー、ランキング、得点式を維持。新しい絵は作っていない。

## できた物

|場所|内容|
|---|---|
|[ch3-script.md](../beat-quest-story-2026-12-11/ch3-script.md)|第21〜30話。章の前後・題札込み210行、台詞163行、各話4場面、合図47か所。`islandArt` は登場する相手、`islandFx` は小道具・音、`islandBox` は操作。|
|[39-beat-quest-island.jsx](../../../monster-hero/src/parts/39-beat-quest-island.jsx)|敵の数値・42技・狙い・仕掛け・予告・素材と伝説の槍の定義。第28〜30話の周回ボスだけライフ70％・攻撃45％。|
|[island-arm.jsx](../../../monster-hero/src/parts/39-beat-quest-island-arm.jsx)|専用武器10本とグラビティ・プレッシャーの「烈火舞槍」。追い打ち、敵技の軽減、全員の攻撃上昇の順で繰り返す。|
|[island-box.jsx](../../../monster-hero/src/parts/39-beat-quest-island-box.jsx)|「次に開ける人へ」。23話で薬草、29話で箱と薬草、30話で閉じた小箱の半回転と岬の八つの箱。おまかせと残りの一括開封、8音、飛び石。|
|[island-stage.jsx](../../../monster-hero/src/parts/39-beat-quest-island-stage.jsx)・[island-story.jsx](../../../monster-hero/src/parts/39-beat-quest-island-story.jsx)|9体の関節、手前の大波、技の動き、足跡と歌、台詞の立ち絵と小道具。「チェレへ」の荷札と開け直すボタン名も用意。|
|[ART.pdf](../beat-quest-ch3-build-2026-12-27/output/pdf/ART.pdf)|欲しい絵、現状の代用、寸法・向き・使う場面を1枚に整理。|
|[tools/mode/](../../../tools/mode/)|`beat-quest-island-*-check.js` 10本と `beat-quest-island-balance.js`。通し計測の結果はまだ出ていない。|

## 登録の順番

以下はすべて未登録。元の依頼では、第2章が「完了」と書くまで共通部分の変更を保留。第2章側の完了と最終先端を確認してから、その内容をこの作業枝に反映する。港の章末、既存の検査修正、命中直後の数字と全員回避の修正を落とさない。両章の `STATUS.md` など同名の文書に注意。以下の部品は [monster-hero/src/parts/](../../../monster-hero/src/parts/) 内。大きいファイルは `node tools/ctx.js find` と `read` で関数を探す。

1. **部品と入口**　`parts.json` の純粋処理で `39-beat-quest-turn.jsx` の後、港の伝説の表より前に `39-beat-quest-island.jsx`。`39-beat-quest-arm.jsx` の後に `39-beat-quest-island-arm.jsx`。画面側は箱、戦場、物語の順で `foe-look` と `story-stand` より先に読む。`39-beat-quest.jsx` の `beatQuestIslandTryOn()` は港が入かつ `globalThis.__mhBeatQuestIslandTry === true` の時だけ。`81-debug-trials.jsx` に `data-beat-quest-island-try`「第3章を試す」を追加。港や試すを切った時と再読込で島も切。`80-screen-rhythm-quest.jsx` の `beatQuestLastChapter`、地図、話数、結果・周回への案内をつなぐ。第20話クリアから第21話へ。通算21〜30と章内1〜10を区別。
2. **台本の生成**　`monster-hero/data/assistants.js` の `STORY_GUEST_SPEAKERS` に `suezo`（スエゾー、`images/monster-face-s/Suezo.webp`）を登録。港の曲名変換を3章にも適用。`tools/mode/beat-quest-story-build.js` の読込と書出しの両方で `islandArt`、`islandFx`、`islandBox` を残し、港と同様に中間とボス前も出す。`node tools/mode/beat-quest-story-build.js --ch 3 --write-data` で旧稿を更新。`beatQuestLiveStoryOf` で戦闘の間も確認。島に新規の手渡し武器はない。
3. **物語と箱**　`60-app.jsx` の `data-event-story` を返す所で、初回進行中の第3章の `line.islandBox` だけを `BeatQuestIslandBox` へ渡す。`key` は物語IDと行、引数は `id, step, line, bg, onDone`。背景は `storySceneImg`。完了時は同じID・行なら一度だけ次の行へ進め、`sub` を0にして表示時刻を更新。操作を終えても `holdMs` で同じ箱に戻らないよう注意。回想は通常の行、周回は戦闘へ。`BeatQuestStoryStand` に島と進行中の印を渡し、`39-beat-quest-story-stand.jsx` の立ち絵に `BEAT_QUEST_ISLAND_CAST`、小道具に `BeatQuestIslandCue` と専用CSSを接続。地の文だけの行も対象。`70-bootstrap.jsx` の章別表示も確認。台詞送りは第3章の初回だけ `beatQuestIslandNext(line.islandFx)` を使い、`unseal → closed → open` の順に「ふたを閉じる」「もう一度開ける」「次へ」。
4. **戦闘処理**　`39-beat-quest-turn.jsx` で道中の敵に `islandNo` を渡す。`beatQuestTurnStart` の装備あり・物語進行・3章で `beatQuestIslandBegin` を呼ぶ。ボスは `bq_story_番号`、手下は `islandNo`。`beatQuestFoeTechNow` は一巡をラウンドで選び `beatQuestIslandTech` に渡す。会心込みの直接攻撃だけ `beatQuestIslandDamage`、被弾に `beatQuestIslandHarm`、回復前に `beatQuestIslandRoundEnd`。支援や反撃で砂・荷札・弓の印を消さない。
5. **戦場**　`39-beat-quest-foe-look.jsx` のボス選択に `beatQuestIslandStage`、関節表に `beatQuestIslandRigs(portRig, E, joint, tide, puff)`。`39-beat-quest-battle.jsx` で `BeatQuestIslandField` とCSS、`beatQuestIslandMoveLook`、`beatQuestIslandNotice`、`beatQuestIslandTechMark`、`beatQuestIslandGoal` を使う。戦場背景、演奏中、技の接写、決着の画像も確認。第24・29話は競走。第30話の相手は八音の大波。チェレに命中・撃破の絵を出さない。第24・30話は `BeatQuestIslandChime` をラウンドごとに2音、早期勝利時に残りだけ鳴らす。
6. **装備と入手**　`39-beat-quest-arm.jsx` の港の伝説表に30番を追加。`islandUq` と `legend === 30` で `st.islandGear` を作り、`island-arm` の威力・貫通・直前の一撃、`ArmApply`、`Played`、`AfterFoe`、`GearRoundEnd` を各処理の前後へ。鎌の弱体数は消費前、手甲の殻はかばった後、鈴はオートを演奏に数えない。`arm-ui` には発動前の槍の次の効果を出す。`unique`、`arm-can`、`auto`、`farm` と各画面で専用武器の解放・装備制限・初回素材2＋1・作製・周回先を接続。既存の `BEAT_QUEST_UQ_ON` は切のまま。島の専用は該当話クリア後にボス素材30、かけら100。槍は第30話クリア後、**大岩の鼓石40、ひびき石60、かけら300**。港の斧の費用は変えない。第28・29話の鼓石は第30話クリア後に指定した1周だけ。槍の別枠抽選は第30話の周回ボスだけ。
7. **計測と確認**　`tools/mode/beat-quest-measure.js` に島の純粋処理2本と `measureIsland()` を追加。計測用の港・島の印を入れ `beatQuestIslandTryOn` も返す。`beat-quest-port-balance.js` は直接実行時だけ集計し、`parties, plans, run, through, avg, median` を公開。`run(plan, rate, collect)` は第20話の予定周回後に `collect(c)`、`through(plan, rate, collect)` は勝ち残った隊だけ `collect(c, i, j)`。呼出しは省略可。`grow` は21話から3章。港の既存の結果を照合してから `beat-quest-island-balance.js` を通常と `--through` の2通りで実行。32隊、成績60・80・95％、周回なし・半分・目安。設計時の追加約29周は費用の試算。

## 赤のままの検査

分岐点との差で回した事前検査は467本中、初回集計446本合格。ブラウザの起動場所と同時実行数を調整して13本は個別に再合格。**合計459本合格、以下8本未解決**。別途、重い検査3本は合格。最後の宛名変更後は関連する個別検査のみ実施。港の最終版での結果は未確認。

|`tools/` からの場所|事前検査で止まった理由|
|---|---|
|`mode/beat-quest-island-gate-check.js`|デバッグに島の切替ボタンがない。`--port-only` は合格。|
|`mode/beat-quest-island-rewards-check.js`|`beatQuestIslandTryOn` と解放・作製の共通処理が未接続。`--storage-only` は合格。|
|`mode/beat-quest-island-rig-check.js`|本体の関節表に島の9体がない。`--source-only` は9体×180姿勢合格。|
|`mode/beat-quest-island-story-check.js`|`assistants.js` は旧稿。`--source-only` と台詞の検査は合格。|
|`mode/beat-quest-island-turn-check.js`|`measureIsland()` が未定義。手番・譜面・武器の本体検査に未到達。|
|`assistant-check.js`|分岐点の港の戦闘演出の `port` を助手の場面名として検出。|
|`assistant/kyuko-check.js`|分岐点の複数ページの送り条件と `holdMs` の検査が一致しない。|
|`viewport-height-check.js`|分岐点の `39-beat-quest-story-stand.jsx` に `100vh` が2か所。|

最後の3本は第2章の起点でも発生。まず港の最終版で再確認し、検査を弱めない。単体の規則・武器・費用・箱・戦場は合格。箱は Chromium と WebKit の6寸法で、紙とボタンの高さ、切り欠き、途中回転、1個ずつと途中からの一括開封を確認した。既存の本体の上に箱を単独で表示した確認も含む。

## 組み込み後に残る確認

- `node tools/build.js` の後、上の5本を限定オプションなしで実行。`node tools/run-checks.js --changed --full --fresh --with-heavy --base <第2章最終SHA>` で改めて検査。部分読込の検査にも港を単独で読むものがある。
- 第20話クリアの仮記録で「ビートクエストを試す」→「第2章を試す」→「第3章を試す」。縦320×568、縦390×844、横844×390で全10話、研究所、周回と再読込を確認。紙とボタンをそろえ、小さな向きの説明は表示しない。画面の文は用語、話し言葉は台詞だけ。
- 本体の通し、横844×390・縦390×844の動画、撮り比べ、最終 `REPORT.md` は未着手。先行案の動画は見本。実機と耳での確認も未実施。公開できない不具合は件数だけ書く。
