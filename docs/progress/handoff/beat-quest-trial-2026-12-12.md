# 引き継ぎメモ: ビート部 ビートクエストの体験版(2026-12-12 夜・台本係の会話から)

次の会話は、CLAUDE.md → `docs/depts/beat.md` → このメモ、の順に読んで始める。前の会話の中身は読みに行かない。
`node tools/ctx.js decisions ビート` で台帳の r1212-001(追記8〜14)を読む。

## いまの状態

- **PR #9773**(枝 `claude/beat-quest-trial-release`・体験版の公開): 開いたまま・**マージしない**(アストラの横画面待ち・台帳 r1212-001 追記11〜13)。
  入っている物: 公開の印 `BEAT_QUEST_RELEASE=true`(装備は `BEAT_QUEST_TRIAL_NO_GEAR=true` のまま)・更新履歴と助手の告知 `update_notice_beat_quest_trial_v1`・ヘルプ「ビートクエスト(体験版)」(`id:'beat-quest'`)・入口まとめのボタン「ビートクエスト ▶」・「体験版」の札2か所(`BeatQuestTrialTag`)・戦いの横の2列(`useBeatQuestWide`・`.mhqb-wide`)・敵の絵の枠を体力の帯の下から(`--mhqb-tag-h`)。
  ミハリの確認は必須(公開の印・ランキング)。社長の止め絵 OK は「体験版の札・ボタン名・横の戦い」まで取った。敵の絵と帯の直しは止め絵を送っただけ
- **アストラ**が枝 `astra/beat-quest-landscape` で `39-beat-quest-battle.jsx` の戦いの画面を横を基本に作り直し中(制限で止まっている)。**この会話からは 39-beat-quest-battle.jsx の画面の形を触らない**。#9773 の枝に押す前は窓口へ一言(撮影だけは不要)
- 止め絵: 枝の `docs/progress/beat-quest-story-2026-12-11/trial-release-shots/`(entry-*・flow-*・landscape/・landscape-all/・foes/)
- 第2章の台本 第1稿: `docs/progress/beat-quest-story-2026-12-11/ch2-script.md`(main・PR #9782)。ページ https://claude.ai/artifact/K6SA1fokpDQambPqHUGSC9 。社長の読み待ち。データには入れていない
- ダンジョンのアストラ第4弾の直し: PR #9763 でマージ済み(確かめた表 `docs/progress/beat-quest-astra-2026-12-12/received/CHECKED-4.md`)

## 次の仕事(窓口の頼み・2026-12-12 23時ごろ・#9773 の中で直す。マージは引き続きアストラ待ち)

体験版の通し点検の結果 `docs/progress/beat-quest-story-2026-12-11/trial-playthrough/REPORT.md`(PR #9787)を見て、社長が難しさを「きびしめ」(腕前と育成の両方が要る)に決めた。

1. (重)叩かなくても勝てる: ダメージの `(0.5+効き目)` をやめ、成績が低いとほぼ通らない形に(成績0%で勝てない・守るノーツも同じ考え)。本体の計算 `39-beat-quest-turn.jsx`
2. (重)きびしめの強さ: 物語の敵(`beatQuestStoryBossOf`・`BEAT_QUEST_STORY_FOES` など `80-screen-rhythm-quest.jsx`)と推奨 Lv をそろえ直す。目安「推奨 Lv で成績7割なら勝ったり負けたり(5〜7割)、推奨 Lv+数レベル育てるか成績8割以上で安定」「Lv.1 のままでは第3話あたりから勝てない」。点検係の `trial-playthrough/tools/sim.js` で直す前と後の勝つ割合の表を作る。今週のボスの強さとの釣り合いも崩さない
3. (中)台本の地図の1行(12行)が出ない → 出す
4. (中)ヘルプの「物語の一覧から読み返せる」を実際に合わせる(読み返しの場所を正しく書く。ヘルプは #9773 の `monster-hero/data/help.js` の `beat-quest`)
5. (中)話の一覧の窓に、どの難しさで遊ぶか出す
6. (低)はじまりの草原に今週のボスの種族などが手下で出る → 物語の遠征は話ごとの敵の顔ぶれに
8. (低)文の気づきの表 → 台本係の判断で直す(社長 OK 済みの台本の意味は変えない)
9. (低)物語の結果に「次の話へ ▶」「もう一度」→ 結果の画面が 39-beat-quest-battle.jsx なら、ボタン1つを足す最小の直しに(アストラとぶつかる)
7. (低)320 幅の題の切れ: 戦いの画面の分はアストラに任せる(触らない)

直したら: 勝つ割合の表(前と後)と、縦の止め絵(話の一覧・結果)を窓口へ。台帳に1行(r1212-001 の追記として「通し点検の結果・社長の選択『きびしめ』」)を #9773 の中で足し、`node tools/ctx.js todo sync`。

## 気をつけること(この会話で踏んだ所)

- #9773 は main が進むたびにぶつかる。`node tools/merge-main.js` → 生成物(`game/10-core.js`・`index.html`)は main 側を採って `node tools/build.js`、台帳は両方の行を残す、追跡表 `tools/team/requests.json` は main 側を採ってから `todo sync`(番号がずれるので、`todo set` の前に番号の中身を確かめる)
- 更新履歴・ヘルプに「RPG」の字を書かない(曲名「RPG」とデバッグ用ダンジョンRPGの見張りに当たる)
- 止め絵の道具: 物語の流れ `tools/mode/beat-quest-story-flow-shots.js`(SHOT_DIR・SHOT_W・SHOT_H)/ 戦い `tools/mode/beat-quest-turn-shots.js`(`--rotate` で器を回した横)。器を回した横では道具の自動の叩きが外れて MISS が多く出る(画面の形の確認には使える)
- 縦横は「モンヒロビートと同じ」(端末の向きと横画面ボタン・最初から横にする設定や新しい保存キーは足さない・社長の答え)
