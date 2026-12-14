# 引き継ぎメモ: ビート部 専用武器と5枠(2026-12-14・テンポくん session_0113GBaCx4FfH3k4M628kyoo)

読む順: CLAUDE.md → docs/depts/beat.md → `node tools/ctx.js decisions beat`(r1213-001 追記1〜4・34・38)→ 前のメモ `beat-2026-12-14-gear-screen.md` → このメモ。
設計: `docs/progress/beat-quest-design-2026-12-11/LEVEL-AND-TECH-PLAN.md`(Q1〜Q7 は社長の答えが無いので先頭=推奨で作った)。

## 段の分け方(窓口へ報告済み)
| 段 | 中身 | PR | 状態 |
| --- | --- | --- | --- |
| ① | 専用武器のデータと計算 `39-beat-quest-weapon.jsx`・検査 `tools/mode/beat-quest-weapon-check.js`・新しいキー `mh_beat_quest_weapons_v1`・`mh_beat_quest_wield_v1`(正規化だけ) | #9940 | ミハリ待ち(OK なら `ship --gate-ok`) |
| ②前半 | 武器の技を戦いで選べる(隊員 `m.wt`・`beatQuestTechById(sp,id,m)`)・技はレベルで覚えない(自動で付くのは今の強さのまま)・記録に `full` | #9942(#9940 の上) | ミハリ待ち・技セットの窓の鍵が外れた(止め絵が要るなら撮る) |
| ②後半 | 戦いの付け方を5枠に(#9929 のマージ後・`BEAT_GEAR_SLOTS`・`beatGearBattleFx`・ダンジョン生まれの物も)| まだ | #9929 待ち |
| ③ | 熟練の進化と保存(戦いの記録 `id=wq:uid:枠`・`rate`・`full` → `beatQuestMasteryGain` → `beatQuestWeaponAddMastery`)・技セットの窓に武器の技と段を選ぶ・持たせる窓 | まだ | 保存 → ミハリ |
| ④ | 落ちる場所(第1章 6種×よく出る6形・山場の初回確定・今週のボスはエピック以上 `beatQuestWeaponRollRarity(rnd,'R')`)・武器の絵(図形の SVG・20の形) | まだ | 止め絵 → 社長OK・ミハリ |

## はまった所
- 自動で付ける技を「強さ順」にすると遠征が短くなり `beat-quest-turn-check`(譜面 20〜40本)が落ちる → おすすめは今の Lv の目安のまま、選べば何でも付く形にした
- Mocchi の技表は17(18ではない)
- `boot/quiet-boot-seed-coverage-check.js` は main でも NG(beat-quest-route-measure.js・別件)
