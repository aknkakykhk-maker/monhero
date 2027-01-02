# 引き継ぎ: ビートクエストの EX のゲージ(光の束・押した時の動き・音)

書いた人: シルシくん2。受け取る人: シルシくん3。枝 `claude/bq-ex-0102`(続きもこの枝・PR はまだ無い)。見本の説明と数字は [`beat-quest-ex-2027-01-02/README.md`](../beat-quest-ex-2027-01-02/README.md)。この書の前の版にあった「コードの取り出し方」(revert)は済んだ。もうしない。

## 目的と、社長の言葉(そのまま)

- r1226-900「重ねるほど強くする」/ 906「ゲージ側も動きほしい」/ 908「exゲージあつーるの相性ゲージ見習ってもよさそう」
- r1226-946「そんなに太くないほうがいいかも？あと音しょぼくない？」→ 束を細く・音を層から作り直し
- r1226-947「EXは押したときにもゲージが左からギュインとたまるような動きをしてバチバチするみたいなのどう？」→ 採用

- **2回目の見本への返事(2027-01-02)**
  - r1226-958: 音は **C(電気とエネルギー)**
  - r1226-959: 動きは「もっとバチバチ」
  - r1226-957: 太さは「俺が言ってるのは枠ごと細くしてほしい。そのぶん縦幅つかえるし」= 光の束でなく、**ゲージの枠ごとの高さ**を低くする

## 次の1手(製品のコードは、まだどれも直していない)

1. **枠を低くする(957)**: 高さは `39-beat-quest-ex-ui.jsx` の `.bqx-g{min-height:40px}`・`.bqx-g.full{min-height:44px}`、低い画面(655px まで)は 26px。満タンは押すボタンなので、**押せる広さ 44px は残し、見える板だけを低くする**。手本は縦の低い画面の決まり(`--in` で `.tube`・`.zap`・`.beat` を内側へ寄せ、上下の余りを前後の行に重ねる)。字(EX 19〜22px・数字 22px・撃つ 17px)も一緒に小さくする。空いた縦を何に使うかは、社長の言葉だけでは決まっていない(戦場を広げるのか、札の中をゆったりさせるのか)
   - 束の絵は「細い」を入れてある。枠を低くすると、もっと細く見える。見比べて「中くらい」も試す
2. **もっとバチバチ(959)**: 本数と太さ = `beatQuestExCrack`(ゲージの中とふち)・`BeatQuestExSurge` の `sp`(外へ散る分)。回数と長さ = `BEAT_QUEST_EX_SPARK_AT` と `bqsgCrack`・`bqsgLit`。今は 0.35〜0.72秒に3回。音の `CRACK` も同じ時刻にそろえ、`bachi` の大きさも上げる
3. **音を C に替える(958)**: `python3 tools/art-sources/battle-se/beatquest-ex.py monster-hero/audio C`(枝に入っているのは仮の A)。2 を直した後に作り直す
4. `node tools/build.js` → 見本(4つの大きさの写真・曲ありの動画・CPU)を窓口へ → 社長の OK → 更新履歴・ヘルプ(`changelog-help-update` スキル)→ 最新の main を取り込む → `run-checks.js --changed` → `ctx.js gate` → PR

ほかの道具: 束の太さ = `python3 tools/art-sources/beat-quest-ex-beam/make.py monster-hero/images/ui/beat-quest-fx <hoso|naka|futo>` / 聞き比べの動画 = `tools/mode/beat-quest-ex-sound-films.py`

## 触るファイルと関数

| 物 | 場所 |
| --- | --- |
| ゲージの絵・たまる動き | `39-beat-quest-ex-ui.jsx`(`BEAT_QUEST_EX_CSS`・`useBeatQuestExRise`・`BeatQuestExGauge`) |
| 押した時の時刻・光・稲妻・音 | `39-beat-quest-ex-surge.jsx`(`BEAT_QUEST_EX_SURGE_T`・`BeatQuestExSurge`・`beatQuestExCrack`・`BEAT_QUEST_EX_SURGE_CSS`) |
| 置いている間の時計 | `39-beat-quest-calm.jsx`(`BEAT_QUEST_CALM_MOVES`) |
| 撮る・指で押して確かめる | `tools/mode/beat-quest-mark-shots.js`(`--short 1`・`--rise 1`・`--touch`・`--all`) |
| 熱の見張り | `tools/mode/beat-quest-heat-check.js` |

時刻を変える時は、`BEAT_QUEST_EX_SURGE_T`・`BEAT_QUEST_EX_SPARK_AT`・CSS の割合(0.8秒)・音の台本の `FULL`・`HIT`・`CRACK` を全部そろえる。

## 分かった事・試して駄目だった事

- ゲージや撃つ板に止まらない動きを足す時は、必ず時計に入れる。入れないと、板を開いた間の CPU が 138 → 157% に増えた
- WebKit の CPU は、機械の調子で全体が1割ほど動く。**前の版と同じ時間に交互に測る**。台本は枝 `claude/bq-netsu-0102` の `docs/progress/handoff/netsu-2027-01-02/`、場面は `beat-quest-ex-2027-01-02/c-ex.js`
- 前の版を別フォルダで検査する時は、`first-tap.js` の二重読み込みで落ちる(`heat-kit.js` の頭の書き換えが見本)
- 音は低い所に寄せるとスマホで痩せる。350Hz より下を切った大きさも測る(台本が出す)
- 当たる音より「ギュイン」を大きくすると、決めの一発が弱くなる(A と C で起きて直した)
- 会話は音を聞けない。良し悪しは社長の耳で決めてもらう
- `novel/xmas-novel-ed-browser-check.js` が、まとめて回した時に1度落ちた。単独では前の版も今の版も緑。原因は分かっていない

## 検査の結果

`node tools/run-checks.js --changed` を `774ab63c`(この後は資料だけを直した)で回した: **482本が全部緑**(赤0・時間切れ0・飛ばし0)。1回目に落ちた2本も緑。

- GitHub の CI で回る90本・撮り比べ(`tools/browser/visual-compare-check.js`)・夜だけの重い検査2本は、まだ回していない
- ミハリの確認は**要る**と出ている(新しい部品 `39-beat-quest-ex-surge.jsx` を足したため)
