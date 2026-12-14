# 引き継ぎメモ: ビート部 専用武器と5枠(2026-12-14・テンポくん session_0113GBaCx4FfH3k4M628kyoo)

読む順: CLAUDE.md → docs/depts/beat.md → `node tools/ctx.js decisions beat`(r1213-001 追記1〜4・34・38)→ 前のメモ `beat-2026-12-14-gear-screen.md` → このメモ。
設計: `docs/progress/beat-quest-design-2026-12-11/LEVEL-AND-TECH-PLAN.md`。**社長 12/14 の追加を入れた案のまとめ 2版は §16**(付けているだけで効く力・サブ武器の案 A〜C・参考の装備の仕組み・血統=本編の5タイプ・わざの種別・Q1〜Q14 の推奨)。§16-8〜16-11 に攻めと防ぎの式・敵のステータス・味方の防御・遊び方の案内。**社長が §16 を選ぶまで段2(5枠・サブ武器)は作らない**。段1(#9940・マージ済み)は §16 で形が変わる所を段2で直す

## 段の分け方(窓口へ報告済み)
| 段 | 中身 | PR | 状態 |
| --- | --- | --- | --- |
| ① | 専用武器のデータと計算 `39-beat-quest-weapon.jsx`・検査 `tools/mode/beat-quest-weapon-check.js`・新しいキー `mh_beat_quest_weapons_v1`・`mh_beat_quest_wield_v1`(正規化だけ) | #9940 | マージ済み(ミハリ OK) |
| ②前半 | 武器の技を戦いで選べる(隊員 `m.wt`・`beatQuestTechById(sp,id,m)`)・技はレベルで覚えない(自動で付くのは今の強さのまま)・記録に `full` | #9948(#9942 を載せ直した) | マージ済み(ミハリ OK)・技セットの窓の鍵が外れた(止め絵が要るなら撮る) |
| ②後半 | 戦いの付け方を5枠に(#9929 のマージ後・`BEAT_GEAR_SLOTS`・`beatGearBattleFx`・ダンジョン生まれの物も)| まだ | #9929 待ち |
| ③ | 熟練の進化と保存(戦いの記録 `id=wq:uid:枠`・`rate`・`full` → `beatQuestMasteryGain` → `beatQuestWeaponAddMastery`)・技セットの窓に武器の技と段を選ぶ・持たせる窓 | まだ | 保存 → ミハリ |
| ⑤ | 遊び方の案内を足す(§16-11・初めて武器を拾う・装備の画面・技セット・進化・強化と限界突破の場面) | まだ | 止め絵 → 社長OK |
| ④ | 落ちる場所(第1章 6種×よく出る6形・山場の初回確定・今週のボスはエピック以上 `beatQuestWeaponRollRarity(rnd,'R')`)・武器の絵(図形の SVG・20の形) | まだ | 止め絵 → 社長OK・ミハリ |

## はまった所
- 自動で付ける技を「強さ順」にすると遠征が短くなり `beat-quest-turn-check`(譜面 20〜40本)が落ちる → おすすめは今の Lv の目安のまま、選べば何でも付く形にした
- Mocchi の技表は17(18ではない)
- `boot/quiet-boot-seed-coverage-check.js` は main でも NG(beat-quest-route-measure.js・別件)
- 段3 の読み書きは #9917 と同じ注意(読めない時は既定値で上書きしない)でミハリへ(ミハリ 12/14)
- 段3: 付けた技を覚える `beatQuestNormalizeParty` の techs は id を24字までしか残さない(39-beat-quest.jsx)。武器の技の id は `wq:<uid>:<枠>` なので、武器の uid は19字以内で作るか上限を広げる(ミハリ 12/14)

## 2回目の会話(テンポくん session_0113GBaCaUjRNrPhZe6yixqJ・12/14 午前)で進めた所
- 社長の答え: サブ武器は案A・Q1〜Q14 は推奨・§16 のまとめはそのまま(#9950)。**攻めと防ぎの式はモンサクバトルの式に合わせる**(§16-8 の自作の式は不採用・#9951)。持ち込み方の案(攻撃の値 × 攻める補正・防御の値 × 防ぐ補正 0.3〜3.0・命中と間合いは使わない)を窓口へ出して**社長の答え待ち**。§16-9・16-10 はその答えのあとに、モンサクバトルの並び(ライフ・ちから・かしこさ・丈夫さ + 速さ)で書き直す
- 「傷」と書かない。報告・資料・ゲームの文は「ダメージ」「受けるダメージ」(台帳)
- **段2後半の計算 = #9952**(base は #9929 の枝 `claude/beat-gear-one-screen-1213`・ミハリ待ち): `beatGearCommonFx`(共通の5枠で戦いの効き目)・サブ武器 `BEAT_QUEST_SUB`・`beatQuestNormalizeWieldSub`・`beatQuestSubOf`・`beatQuestSubTech`・`beatQuestSubAtk`(新しいキー `mh_beat_quest_wield_sub_v1` は正規化だけ)・`beatGearPassiveOf`(付けているだけで効く力の名前)。戦いへは `beatQuestEquipOf` が `common`(BEAT_GEAR_COMMON.get())を添える
- #9929 がマージされたら #9952 の base を main に替える(古い base のままマージしない)

## 次にやる事
1. 段2後半の画面: 装備の画面を5枠に(今の見え方 `beatGearQuestView` は4枠の形のまま)・武器の枠の右にサブの小さな札3つ(縦は横一列・横は左の列の下)・サブのわざを ①か② で選ぶ・付けているだけの力の名前を札に。止め絵(縦390・横844)→ 窓口 → 社長OK
2. 段3: 熟練の保存(技セットの id が24字まで → `wq:uid:枠` が長いと外れる。ミハリの注意)・wield と wield_sub の読み書き
3. 式とステータス(社長の答えのあと)→ 段4 → 案内(§16-12 の並び)
