# 引き継ぎメモ: ビート部 ビートクエストにまとめる ①-3(2026-12-14 朝・テンポくん session_0113GBaFKnHGDjti9tAWNX5M)

次の会話は、CLAUDE.md → `docs/depts/beat.md` → `node tools/ctx.js decisions beat`(r1213-001 追記34・38)→ `docs/progress/beat-quest-design-2026-12-11/MERGE-DUNGEON-PLAN.md` → 前のメモ `docs/progress/handoff/beat-2026-12-13-merge-gear.md`(「次」の節)→ このメモ、の順に読む。前の会話は読みに行かない。
決まり: 公開中のダンジョンの装備・記録・ランキングを壊さない。古いキーは書かない・消さない。公開の印は切ったまま。Supabase に触れない。サブエージェントは使わない。区切りごとに send_message で窓口(session_0113GBaCCe57vnmvsZ6f3TFr)へ。

## 済んだ物・待っている物

| 物 | PR | 状態 |
| --- | --- | --- |
| 共通の装備の受け皿 | #9917 | マージ済み |
| まとめた入口の直し3つ | #9919 | マージ済み |
| 2つの保存の窓口を共通のキーへ(①-3 の1つめ・保存だけ) | #9929 | **ミハリ待ち**(窓口へ依頼済み) |
| モード選びの先頭にビートクエスト + 台帳 追記39 | #9931 | 社長の止め絵 OK 待ち(OK なら窓口がマージ) |

### モード選びの並べ替え(作り直し方)
`77-screen-rhythm-multi.jsx` のボタンの並び `<div className={`grid gap-2 ${ms.multi ? 'grid-cols-2' : 'grid-cols-1'}`}>` の直後(ソロの前)に
`{ms.multi && ms.onDungeon && ms.onHub && typeof RhythmBeatHubTile === 'function' ? <RhythmBeatHubTile onHub={ms.onHub} /> : null}` を置き、
フリーマッチの後ろの `RhythmBeatHubTile` の呼び出しは `? null` にする(印が無い端末は RhythmDungeonModeTiles のまま)。
台帳 追記39(モード選びの並び・社長 12/13)を足して `node tools/ctx.js todo sync`。止め絵は #9919 の枝の tools/mode/beat-quest-hub-logo-shots.js の 0-band(縦390・横844・縦320)。

## #9929 の作り(次の段で使う)
- 計算(39-beat-gear-common.jsx): `beatGearQuestView` / `beatGearQuestApply`(共通 → ビートクエストの形・書き戻し)、`beatGearDungeonView` / `beatGearDungeonApply`
- 保存(80-screen-rhythm-dungeon.jsx の先頭): `beatGearStrictGet`(読めない時は投げる)・`BEAT_GEAR_COMMON`(ready / get / apply / restore / subscribe)
- 見え方はいま「自分の遊びで生まれた物だけ」。ダンジョン生まれの物をビートクエストの戦いで使う・ビートクエスト生まれの物をダンジョンへ持ち込むのは次の段
- 共通のビートクエストの付け方は5枠(weapon・arm・chest・charm・inst)。見え方で今の4枠(weapon・charm・deco・inst)へ戻している

## 次(この順)
1. 戦いの付け方を5枠に(前のメモの「次」2)。BEAT_QUEST_GEAR_SLOTS は残し、まとめた形のときだけ BEAT_GEAR_SLOTS・効き目は beatGearBattleFx。見え方にダンジョン生まれの物も入れる。戦いの画面の担当(session_0113GBaDHeySMXGAppoo6heU)のファイルに触る前に窓口へ一言
2. 持ち込み(rhythmDungeonCarryIn)にビートクエスト生まれの物(演奏の顔だけ・beatGearPlayStats)
3. 装備の画面を1つに(前のメモの「次」3)→ 止め絵 → 窓口 → 社長 OK → ミハリ → マージ

## ミハリの残りの注意(#9929)
- (b) 飾りの行き先: 第2章以降のビートクエストの土台を足す前に、「slot:'deco' の土台はすべて BEAT_GEAR_QUEST_SLOT_MOVE に行き先がある」を検査に1項目入れる(今の beat-gear-common-check の「土台は全部5枠のどれかへ行く」でも落ちるが、名指しの項目にする)
- (c) 済: 写し終えた端末は印が無くても共通のキーを読む(台帳 追記40・#9929 に入れた)

## はまった所
- 39-* のファイルは計算だけ(parts-purity-check が storeGet・window を止める)。保存の処理は 80-* へ
- beat-quest-save-check.js は保存の窓口の書き方を字で見張る。形を変えたら検査の字も合わせる
- 撮る道具 beat-quest-hub-logo-shots.js は #9919 の枝にしかない(マージ後は main にある)
