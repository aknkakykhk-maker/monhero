# 引き継ぎメモ: ビート部 ビートクエストにまとめる ①(2026-12-13 夜・テンポくん session_0113GBaCdVoNunAHhny2TnK9)

次の会話は、CLAUDE.md → `docs/depts/beat.md` → `node tools/ctx.js decisions beat`(r1213-001 追記34・38)→ `docs/progress/beat-quest-design-2026-12-11/MERGE-DUNGEON-PLAN.md` → このメモ、の順に読む。前の会話は読みに行かない。
依頼の決まり: 今のダンジョン・無限回廊の装備・図鑑・記録・称号・週間ランキングは消さない・形を変えない。まとめた形は公開の印の中。画面は止め絵(縦390・横844・縦320)→ 窓口 → 社長 OK。保存の移しはミハリ → マージ。Supabase に触れない。サブエージェントは使わない。区切りごとに send_message で窓口(session_0113GBaCCe57vnmvsZ6f3TFr)へ。

## 済んだ物

| 物 | PR | 状態 |
| --- | --- | --- |
| 共通の装備の受け皿(39-beat-gear-common.jsx・新しいキー mh_gear_common_v1・_loadout_v1・_book_v1・_migrated_v1・一度だけの写し beatGearMigrate・2つの顔・演奏の顔の上限)+ 台帳 追記38 | #9917 | **ミハリ OK(12/13)・マージは窓口へ頼んだ**。画面からはまだ呼んでいない。検査 tools/mode/beat-gear-common-check.js |
| まとめた入口(帯と入口と物語の始まりにロゴ・物語/今週のボス/ビートアタック/無限回廊/マスモン/装備) | #9919(#9917 の上) | **社長の OK 待ち**。止め絵 docs/progress/beat-quest-merge-hub-2026-12-13/ |

- 図鑑のキーは `mh_gear_common_book_v1`(「codex」の字はモンスター図鑑の検査 lineage-dex-check に当たるので使わない)
- 入口から開くときの行き先は `BEAT_QUEST_OPEN_AT.v`('map' 物語の地図 / 'boss')。`data-rhythm-hub-quest` は今週のボスの札(撮る道具がこれを押してクエストの画面へ行く)・物語の札は `data-rhythm-hub-story`

## 次(①の3本目): 装備の画面を1つに

1. 保存の窓口をまとめた形へ(`beatGearCommonOn()` のときだけ。偽なら今のまま)
   - `BEAT_QUEST_STORE`(80-screen-rhythm-quest.jsx)の readAll の前に `beatGearMigrate({get:storeGet,set:storeSet})` を1回。印があれば gear/loadout/codex/mats を共通のキーから読む・書く(BEAT_QUEST_SAVE_KEYS の写しの確定は共通のキーにも効かせる)
   - `RHYTHM_DUNGEON_STORE`(80-screen-rhythm-dungeon.jsx)も同じ。持ち込み(rhythmDungeonCarryIn)はダンジョン生まれの物を今の形に戻して入れる(plus は Math.floor(plus/2) ではなく演奏の顔を beatGearPlayStats で数える形に。今の rhythmDungeonGearStats を通る形を崩さない)。ビートクエスト生まれの物は演奏の顔だけ
   - 潜りの途中で 'later' のときは今のキーのまま遊べるようにし、潜りが終わったら写す
   - **ミハリの注意(12/13 #9917 の確認)**: (a) io.get に storeGet をそのまま渡さない。storeGet は読めない時も既定値(null)を返すので、空のまま写して印を置き、新しい持ち物が空になる。読めない時は投げる口(beatQuestStoryLoad のように localStorage を直に見て「無い」と「読めない」を分ける)にする / (b) ビートクエストの土台に slot:'deco' を足したら BEAT_GEAR_QUEST_SLOT_MOVE にも足す(検査「ビートクエストの土台は全部 5枠のどれかへ行く」が見張る)
2. 戦いの付け方を5枠に(BEAT_QUEST_GEAR_SLOTS は今の4枠のまま残し、まとめた形のときだけ BEAT_GEAR_SLOTS)。戦いの効き目は `beatGearBattleFx`。戦いの画面の担当(session_0113GBaDHeySMXGAppoo6heU)のファイルに触るときは窓口へ一言
3. 装備の画面: BeatQuestGearScreen(39-beat-quest-gear-ui.jsx)を土台に、ダンジョン生まれの物の絵(土台の art)・2つの顔を左右に・いまの遊びで効く方のふちを緑。レア度の名前と色は BEAT_GEAR_RARITIES。入口の「装備」の札を開く
4. 止め絵 → 窓口 → 社長 OK → ミハリ → マージ。その後 ②(無限回廊をマスモンの3体のバトルで)

## はまった所

- main を取り込むとき生成物(index.html・game/*.js)がぶつかったら `git checkout --theirs` で main 側を取り、`node tools/build.js` → `node tools/merge-main.js --continue`
- run-checks の途中でファイルを書き足さない(結果が混ざる)
