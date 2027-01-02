# 引き継ぎ: ビートクエストの EX のゲージ(光の束・押した時の動き・音)

書いた人: シルシくん2(続きを シルシくん3 が足した)。枝 `claude/bq-ex-0102`(続きもこの枝・PR はまだ無い)。見本の説明と数字は [`beat-quest-ex-2027-01-02/README.md`](../beat-quest-ex-2027-01-02/README.md)。この書の前の版にあった「コードの取り出し方」(revert)は済んだ。もうしない。

## 目的と、社長の言葉(そのまま)

- r1226-900「重ねるほど強くする」/ 906「ゲージ側も動きほしい」/ 908「exゲージあつーるの相性ゲージ見習ってもよさそう」
- r1226-946「そんなに太くないほうがいいかも？あと音しょぼくない？」→ 束を細く・音を層から作り直し
- r1226-947「EXは押したときにもゲージが左からギュインとたまるような動きをしてバチバチするみたいなのどう？」→ 採用

- **2回目の見本への返事(2027-01-02)**
  - r1226-958: 音は **C(電気とエネルギー)**
  - r1226-959: 動きは「もっとバチバチ」
  - r1226-957: 太さは「俺が言ってるのは枠ごと細くしてほしい。そのぶん縦幅つかえるし」= 光の束でなく、**ゲージの枠ごとの高さ**を低くする

## 次の1手(3回目の見本まで済み・シルシくん3)

957〜959 は枝に入れた(枠は「A・細い」・バチバチ・音 C)。見本と数字は [`README.md`](../beat-quest-ex-2027-01-02/README.md) の「3回目の見本」。**社長の返事待ち: 高さ(細い・中くらい)と、空いた縦の使い道(A・B)**

1. 中くらいなら `.bqx-g{--h:22px}` を 26px・低い画面の 18px を 21px に。B なら `beat-quest-ex-2027-01-02/3kai/b-an.css` を製品へ移す
2. 最新の main を取り込む → 更新履歴・ヘルプ(`changelog-help-update` スキル)→ `node tools/build.js` → `run-checks.js --changed` → `ctx.js gate`(ミハリは要ると出る)→ 窓口の合図の後に PR

合わせ撃ちの共通の演出は作らない(960)。

## 触るファイルと関数

| 物 | 場所 |
| --- | --- |
| ゲージの絵・たまる動き | `39-beat-quest-ex-ui.jsx`(`BEAT_QUEST_EX_CSS`・`useBeatQuestExRise`・`BeatQuestExGauge`) |
| 押した時の時刻・光・稲妻・音 | `39-beat-quest-ex-surge.jsx`(`BEAT_QUEST_EX_SURGE_T`・`BeatQuestExSurge`・`beatQuestExCrack`・`BEAT_QUEST_EX_SURGE_CSS`) |
| 置いている間の時計 | `39-beat-quest-calm.jsx`(`BEAT_QUEST_CALM_MOVES`) |
| 撮る・指で押して確かめる | `tools/mode/beat-quest-mark-shots.js`(`--short 1`・`--rise 1`・`--touch`・`--all`) |
| 熱の見張り | `tools/mode/beat-quest-heat-check.js` |

時刻を変える時は、`BEAT_QUEST_EX_SURGE_T`・`BEAT_QUEST_EX_SPARK_AT`・CSS の割合(1秒)・稲妻の絵のコマ(40ミリ秒 × 6)・音の台本の `FULL`・`HIT`・`CRACK` を全部そろえる。

枠の高さは `.bqx-g` の `--h`(見える板)・`--it`・`--ib`(押せる広さを上下へ広げる分)。中に足す物は、必ず `--it`・`--ib` の内側に描く。`--ib` を増やすと下の印の押す所に重なる(低い画面は 2px まで)。

## 分かった事・試して駄目だった事

- ゲージや撃つ板に止まらない動きを足す時は、必ず時計に入れる。入れないと、板を開いた間の CPU が 138 → 157% に増えた
- WebKit の CPU は、機械の調子で全体が1割ほど動く。**前の版と同じ時間に交互に測る**。台本は枝 `claude/bq-netsu-0102` の `docs/progress/handoff/netsu-2027-01-02/`、場面は `beat-quest-ex-2027-01-02/c-ex.js`
- 前の版を別フォルダで検査する時は、`first-tap.js` の二重読み込みで落ちる(`heat-kit.js` の頭の書き換えが見本)
- 音は低い所に寄せるとスマホで痩せる。350Hz より下を切った大きさも測る(台本が出す)
- 当たる音より「ギュイン」を大きくすると、決めの一発が弱くなる(A と C で起きて直した)
- 会話は音を聞けない。良し悪しは社長の耳で決めてもらう
- `novel/xmas-novel-ed-browser-check.js` が、まとめて回した時に1度落ちた。単独では前の版も今の版も緑。原因は分かっていない

## 検査の結果

3回目の見本(枠・バチバチ・音 C)は、関係する物だけを回して緑: 構文・未定義・波かっこ・描画エラー・`beat-quest-heat-check`・`beat-quest-port-layout-check`・`beat-quest-fx-off-check`・`beat-quest-short-field-check`(390x844・390x664・375x553・320x568)・`beat-quest-mark-shots --touch`(4つの大きさ)。**`run-checks.js --changed` は、社長の返事の後に回す。** 下は2回目の見本の時の結果。

`node tools/run-checks.js --changed` を `774ab63c`(この後は資料だけを直した)で回した: **482本が全部緑**(赤0・時間切れ0・飛ばし0)。1回目に落ちた2本も緑。

- GitHub の CI で回る90本・撮り比べ(`tools/browser/visual-compare-check.js`)・夜だけの重い検査2本は、まだ回していない
- ミハリの確認は**要る**と出ている(新しい部品 `39-beat-quest-ex-surge.jsx` を足したため)
