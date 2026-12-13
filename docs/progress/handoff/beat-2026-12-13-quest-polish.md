# 引き継ぎメモ: ビート部 ビートクエストの作り込みの担当(2026-12-13 夕方・テンポくん session_0113GBaDp4ZpZzQBurhH3nT5)

次の会話は、CLAUDE.md → `docs/depts/beat.md` → `node tools/ctx.js decisions beat`(r1213-005 の行と追記)→ このメモ、の順に読んで始める。前の会話の中身は読みに行かない。
公開の印 `BEAT_QUEST_RELEASE` は切ったまま。更新履歴・ヘルプは体験版の公開のときに窓口がまとめて書く(ここでは書かない)。

## 済んだ物

| PR | 中身 | 資料 |
| --- | --- | --- |
| #9859(マージ済み) | 入口「ビートクエスト ▶」・今週のボスの札・段の強さと報酬の表・物語の地図と修行の場4か所・お話の場面ごとの曲 | `docs/progress/beat-quest-polish-2026-12-13/` |
| #9866(マージ済み) | お話の背景の仮の名前を `bq_*` の絵へ置きかえ(data/assistants.js の `BEAT_QUEST_STORY_BG`) | — |
| **#9855(マージ待ち・社長の止め絵の確認待ち)** | 一連の流れの曲(手下戦・ボス戦・勝ち/負け・600ms フェード)・遠征の結果の画面 `BeatQuestRunResult`・横の左右の形と横向きボタン(`useBeatQuestWide`・`beatQuestTurnButton`)・追い打ちは今週のボスだけ・試しの鍵の端末は装備を出す(`beatQuestNoGear`) | `docs/progress/beat-quest-flow-2026-12-13/README.md`(流れの表・遠征の長さ・メモリ)と `report.md`(通しで遊んだ42行) |

#9855 は窓口の「マージしてよい」が来たら `node tools/ctx.js ship "<題>"` で入れる(枝 `claude/beat-quest-polish-1213`)。

## 道具

- `node tools/mode/beat-quest-flow-shots.js --out <フォルダ>` … 入口 → 地図 → お話 → 手下戦 → ボス戦 → 結果 → お話 → 地図 → 修行(負け)→ 今週のボス、を縦390・横844で通しで遊び、行ごとの曲と画面を確かめる(report.md)
- `node tools/mode/beat-quest-polish-shots.js --out <フォルダ>` … 入口・今週のボス・段の表・地図・修行マップ・お話の止め絵と、文の切れ・地図の点の重なり・メモリ
- `node tools/mode/beat-quest-run-length.js` … 遠征1回の番の数と目安の分(本体の式で40回ずつ)
- `node tools/mode/beat-quest-story-flow-shots.js` … 物語の流れの検査(地図・結果の画面の順に合わせて直してある)

## 残りの仕事(窓口の依頼・新しい会話で)

1. **難易度を5段にする**(社長「マスターとヘルも」・窓口 12/13 17時半すぎ)。今の NORMAL/HARD/EXPERT に MASTER・HELL。**止め絵と数字の案を窓口へ送ってから入れる。**
   - 譜面: `39-beat-quest-turn.jsx` の `BEAT_QUEST_TIER_SHAPE`(段1〜3)と `beatQuestTechChart`。MASTER・HELL はモンヒロビートの考え方(空中・同時押し・速い刻み)。手の決まりは tools/mode/CLAUDE.md
   - 敵: `beatQuestTurnStart` の体力 `[0,0.7,1,1.35][tier]`・攻撃 `[0,0.8,1,1.25][tier]`・技の段の上限 `tier+1/+2`。段4・5を足す
   - 報酬: 経験値(`beatQuestFightExp`)と落とし物のレア度(`beatQuestDropChoices`)を段で良くする案
   - ランキング: 今は HARD 固定(`BEAT_QUEST_RANK_TIER = 2`)。段ごとに分けるか、段で点を掛けるかの案(保存キー `mh_beat_quest_rank_v1` の形は変えない・Supabase は窓口)
   - 画面: `BEAT_QUEST_DIFFS`・`BEAT_QUEST_DIFF_INFO`(80-screen-rhythm-quest.jsx)。5つのボタンが縦320でも収まる形・強さの目盛り・「やさしい〜とても難しい」
   - 修行の場・物語のボスで段を選べるか(今はクエストの画面で選んだ段がそのまま渡る)
2. **第1話からの遊び方の案内**(社長「いきなりすぎるから…1話めの流れからチュートリアルいれたほうがいい」)。物語の中で台詞と短い吹き出しで教え、実際に操作させる。教える場面は相手を弱くする。一度見た案内は出さない(新しいキー `mh_beat_quest_tutorial_v1` などを足す)。
   戦いの画面は session_0113GBaDHeySMXGAppoo6heU が作り直し中(戦いの画面の上にノーツを流す形・3・2・1をやめる)なので、**どの場面で何を出すかの表を先に作り、その担当に見せて合わせてから**入れる。止め絵(縦390・横844)を窓口へ送ってから。
3. 横の残り: お話の共通の画面(60-app.jsx・会話の窓が背景を隠す)・装備の詳細の63px・マスモン選びの横の撮り直し
4. 決めてほしい事として窓口に出した物: 今週のボスを3ラウンドにするか(今は4・作り直し後 約2.8分の見込み)/ 物語・修行の1遠征が半分の時間になった分の経験値の釣り合い

## ほかの担当とぶつかりやすい所

- 戦いの画面の担当(session_0113GBaDHeySMXGAppoo6heU): 80-screen-rhythm-quest.jsx・39-beat-quest-battle.jsx・39-beat-quest-turn.jsx の戦いの部分。取り決め: 遠征が終わったら BeatQuestScreen が `BeatQuestRunResult` を出す(戦いの画面は出さない)・曲は `beatQuestSetBgmScene` に場面を足す・横は `useBeatQuestWide` を使う・追い打ちの2行(`const overkill`)を残す
- 送る前に必ず `node tools/merge-main.js`
