# 引き継ぎメモ: ビート部 専用武器 段2後半の画面・段3(2026-12-14・テンポくん 3本目)

読む順: CLAUDE.md → docs/depts/beat.md → `node tools/ctx.js decisions beat`(12/13〜12/14 の専用武器・装備・式・ヘイトの行)→ 前のメモ `beat-2026-12-14-weapon.md` → このメモ。
設計: `docs/progress/beat-quest-design-2026-12-11/LEVEL-AND-TECH-PLAN.md` §16(要る節だけ・§16-8〜16-10 が③)。

## この会話で進めた所
| 段 | PR | 状態 |
| --- | --- | --- |
| ① 段2後半の画面(5枠・サブの札3つ・付けているだけで効く力の名前) | #9962 | マージ済み・社長OK(12/14) |
| ② 段3(持たせる・サブ・熟練の保存・技セットの長い id) | #9964 | **ミハリ待ち**(先頭 a0c68c54)。OK が来たら `node tools/ctx.js ship --gate-ok "ミハリ 12/14 PR#9964 <先頭> 確認 OK"` |

- 止め絵: `docs/progress/beat-quest-weapon-2026-12-14/gear5/`(撮り直し `node tools/mode/beat-quest-gear5-shots.js`・縦390・横844・持たせる窓と保存の確かめも入る)
- 画面の作り(39-beat-quest-gear-ui.jsx の BeatQuestGearScreen): 共通の装備キーが読めている時(`BEAT_GEAR_COMMON.get()`)だけ5枠。付け替えは `beatQuestEquip5`(共通の付け方から全員分を組み直す・39-beat-gear-common.jsx の `beatGearQuestEquip5`)。サブは縦=武器の枠の右・横=左の列の下(枠を選んでいる間は5枠の下の段)
- 戦いと画面の数字は同じ関数 `beatQuestMemberEquipFx`(39-beat-quest-turn.jsx)
- 段3の保存(80-screen-rhythm-quest.jsx の BEAT_QUEST_STORE): 新しいキー3つを BEAT_QUEST_SAVE_KEYS に足した(weapons・wield・wsub)。読めない・形が違う時は `wok=false` で書かない。今は読めない武器は `wkeep` に残して書くとき後ろへ戻す(`beatQuestWeaponsForSave`)
- 熟練: `beatQuestTurnDone` で、新しく足された記録のうち id が `wq:uid:枠` の味方の手から `beatQuestWeaponsAddFromLog`(1手ごとに保存)。段が上がった事は state の `wup`(保存しない)に置いた。**まだ画面で知らせていない**(案内の段⑤か結果の画面で使う)
- 技セットの id: `beatQuestNormalizeParty` は武器のわざの形なら24字を超えても残す
- 武器の絵は仮(`BQG_WEAPON_FORM_LOOK`・今の装備の形を流用)。段4で20の形の絵に替える
- まだ: 技セットの窓で武器のわざの「前の段」を選ぶ(`beatQuestWeaponPick` は有る・画面が無い)

## 窓口からの決まり(12/14)
- **画面が変わる PR は、止め絵 → 窓口 → 社長OK のあとでマージする(公開の印の中でも)**。#9964 も画面(持たせる窓)が入るので、ミハリOK と社長OK の両方を待つ
- **「防ぎ +○%」を画面・資料に出さない**(台帳 r1214-001)。③で画面の数字を 攻撃・防御・体力・素早さ の数値にし、重い盾などの効き目は防御の数値への上乗せに読み替える

## 次にやる事(この順)
1. ③ 式(モンサクバトルの rawDamage に成績を攻撃の値・防御の値へかける・案A §16-8)・ステータス(ライフ・ちから・かしこさ・丈夫さ+速さ・味方の防御・敵のステータス §16-9)・ヘイト(モンヒロバトルの TACTICS_HATE などを読む・案A §16-10・敵の次の行動の札に「狙い」)→ 戦いの画面の止め絵 → 窓口 → 社長OK → ミハリ(ランキングの点が変わる)
2. ④ 段4 落ちる場所と落とし物の札(武器の絵も)→ ⑤ 遊び方の案内(§16-11)
- ミハリの気がかり: `beatQuestSubFx` は武器の数字を全部 30% にして足す。有る/無しの印(gamble・healer・chain など)が付く時は `BEAT_QUEST_FX_SUM_KEYS` に絞る(まだ直していない)
- 画面・資料は「クエスト」「ダメージ」と書く。公開の印は切ったまま

## はまった所
- ship の取り込みで `monster-hero/game/10-core.js` と `index.html` がぶつかる(どちらも build の生成物): `git checkout --theirs` の2つ → `node tools/build.js` → `git add -A` → `node tools/merge-main.js --continue` → ship をもう一度
- `beat-quest-save-check.js` は 80-screen-rhythm-quest.jsx の最初の `return {` までを readAll として読む。readAll より前に `return {` を書くと落ちる(関数は 39-beat-quest-weapon.jsx へ置いた)
- gate は新しい保存キーへ書く変更でも「要らない」と出た。段3は依頼どおり `ship --no-merge` で止めた
