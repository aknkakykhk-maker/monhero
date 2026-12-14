# 引き継ぎメモ: ビート部 ボタン・防ぐ番・落とし物・ランクと種類(2026-12-14・テンポくん 5本目)

読む順: CLAUDE.md → docs/depts/beat.md → `node tools/ctx.js decisions beat`(12/14 の「戦いの下のボタン」〜「何もしないの直し」の行)→ 前のメモ `beat-2026-12-14-stats3.md` → このメモ。
設計: `docs/progress/beat-quest-design-2026-12-11/LEVEL-AND-TECH-PLAN.md` §16(⑤は **§16-11**)。

## この会話でマージした物(公開の印は切ったまま)
| PR | 中身 | 資料・止め絵 |
| --- | --- | --- |
| #9977 | 戦いの下の大きいボタン = 案B(紋章つきの板)。字は攻める番 = わざの名前・防ぐ番 =「防御」。色と紋章はわざの種類(攻撃 赤橙と剣・回復 緑・強化/ガッツ/守り 紫と上向き・弱体 紫と下向き・防御 青と盾)。部品 `BeatQuestActButton`・`beatQuestActTone` | `docs/progress/beat-quest-turn-buttons-2026-12-14/` |
| #9976 | 段4: 倒した敵の種族の武器が落とし物の候補に入る(手下2割・エリート/ミミック5割・ボス必ず)。札は5枠の名前・「武器」「初めての武器」。`beatQuestWeaponDropRoll`・`beatQuestWeaponFromDrop`・印 `w:種族:形:レア度[:添え]` | `docs/progress/beat-quest-weapon-drop-2026-12-14/` |
| #9979 | 防ぐ番の行動: 防御 / 支援・回復のわざ(防御しない ×0.3)/ 何もしない(生きている子の体力とガッツ +10%・縛りなし)。支援・回復のわざは当てない(回復30%・ガッツ40・強化 次の攻撃+30%・守り 次の防御×2)。わざの種類ごとの譜面の型(回復 calm 長押し・強化 stair 階段・弱体 flick・守り chord4・ガッツ trill) | `docs/progress/beat-quest-guard-support-2026-12-14/` |
| #9980・#9981 | わざのランク1〜5(案R1・`beatQuestWeaponRankOf`・名前の家族で上げる→同じ流れで下げない)と種類の表(`BEAT_QUEST_TECH_KINDS` 名前→種類・新しいわざ6本 `BEAT_QUEST_NEW_TECHS` は武器の形のわざ)。ランクは見せ方・曲線・譜面の段。威力とガッツは段のまま。曲線は ランク1=★1・2=★2・3=間・4=★3・5=きつい | `docs/progress/beat-quest-tech-kind-2026-12-14/`(DRAFT.md は `node tools/mode/beat-quest-tech-kind-draft.js --out …` で作り直す) |
| #9983 | 自身のわざと武器のわざが同じ名前なら武器の方にまとめる(r1213-001 追記41)。`beatQuestLearnedTechs` で候補から外し、`beatQuestLoadout` は保存した自身のわざの id を読むときだけ同じ名前の武器のわざとして読む(保存は書き換えない) | 止め絵なし |

## 次にやる事
1. **⑤ 遊び方の案内(§16-11)**: 装備の仕組み(武器のわざ・付けているだけの力・サブ武器・熟練と進化・強化と限界突破)を、第1話の流れの中で初めての場面ごとに短く。熟練で段が上がった事(state の `wup`)もここか結果の画面で知らせる。案内の場面の止め絵 → 窓口(ミハリは要らない)
2. 続きの小さな PR: 誰でも持てる武器3品(木の剣・連打の手甲・太鼓のばち)を武器の枠から外し、3品とも「腕」の装備として読み替える(`BEAT_GEAR_QUEST_SLOT_MOVE` に足す。太鼓のばちを楽器にすると打楽器の組がそろわない)。付けている武器の枠・ふつうの武器の熟練(`beatQuestNormalizePlainMastery`)の読み替えがあるので**ミハリへ**。持っている物は消さない
3. 技セットの窓(`BeatQuestTechSheet`)は武器のわざ(extra)を渡していないので、武器を持っていると窓では自身の同じ名前のわざが付いて見え、戦いでは武器のわざになる(ミハリの気づき・データは壊れない)。技セットの窓で武器のわざを選べるようにする時に一緒に直す
4. まだ: 武器の20の形の絵(今は装備の絵の近い形で代わり・§11-1)・「パーティに入れてみる」・今週のボスの週の初回の確定・修行マップで子を選ぶ・属性の相性の表

## 道具
- 止め絵: `node tools/mode/beat-quest-turn-shots.js --out <フォルダ> --sizes 390x844,844x390,320x568 --turns 3` に `--mock <js>`(ボタンの見た目だけ差し替え)・`--drop-weapon`(落とし物の札)・`--guard-acts`(防ぐ番の行動。撮るブラウザで杖と鈴のわざを持たせる。**2番目の番は開き直せない**ので、1番目が敵の番の時だけ撮れる)・`--sheet`(技セットの窓)
- 長さ: `node tools/mode/beat-quest-run-length.js --check`(`--idle` で何もしないを使う遊び方)
- 検査: `beat-quest-turn-check.js`(種類ごとの譜面・何もしない・支援・ランクの曲線)・`beat-quest-weapon-check.js`(落とし物・ランク・種類の表)

## はまった所
- ship の取り込みで毎回 `docs/rules/PRESIDENT_DECISIONS.md`・`tools/mode/beat-quest-turn-shots.js`・生成物がぶつかる。台帳と撮る道具は両方を残し(撮る道具は `if (!state && GACTS) {…}` の閉じかっこが消えやすい → `node --check`)、生成物は `--theirs` → `node tools/build.js`、`tools/team/requests.json` は `--theirs` → `node tools/ctx.js todo sync`
- 種類の表の置き換えで、すぐ前に足した部品(`beatQuestSupportLogText` など)を一緒に消した → `undefined-reference-check` が止める
- ランクの数のまま曲線を引くと成績50%の遊び方が速くなった(前は★の式が威力とランクを混ぜていた)→ 曲線を上へ寄せて長さの検査を OK にした
- 新しいわざの名前のひらがな(息つぎ)は `ui-kanji-check` が止める
