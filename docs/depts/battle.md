# バトル部(モンヒロバトル)の手引き

<!-- tools/team/depts.json から作っている。作り直し: node tools/team/dept-guide.js --write -->

部長: ジンくん / 受け持ち: モンヒロバトル(難易度とルール・敵・戦闘画面・演出・タクティクス・レイドのジャック・編成・結果)

## 最初に打つもの

```
node tools/ctx.js decisions battle     社長の決めごと(進め方 + この部に関わる行だけ)
node tools/ctx.js brief               いまの状態
```

## 受け持つファイル

- `monster-hero/src/parts/19-difficulties-and-rules.jsx`
- `monster-hero/src/parts/22-enemy-and-bond-entries.jsx`
- `monster-hero/src/parts/24-*`
- `monster-hero/src/parts/32-*`
- `monster-hero/src/parts/33-ai-copy*`
- `monster-hero/src/parts/34-tactics-ex-effects.jsx`
- `monster-hero/src/parts/35-raid-jack.jsx`
- `monster-hero/src/parts/36-raid-jack-api.jsx`
- `monster-hero/src/parts/37-raid-jack-aura.jsx`
- `monster-hero/src/parts/38-raid-jack-home-lines.jsx`
- `monster-hero/src/parts/35-raid-xmas.jsx`
- `monster-hero/src/parts/36-raid-xmas-api.jsx`
- `monster-hero/src/parts/67-screen-pick.jsx`
- `monster-hero/src/parts/68-screen-run-result.jsx`
- `monster-hero/src/parts/71-screen-battle.jsx`(0.4MB・開かない)
- `monster-hero/src/parts/78-screen-raid-jack-debug.jsx`
- `monster-hero/src/parts/79-screen-raid-jack.jsx`
- `monster-hero/src/parts/79-screen-xmas-event.jsx`
- `monster-hero/src/parts/79-screen-xmas-novel.jsx`
- `monster-hero/src/parts/79-xmas-novel-engine.jsx`
- `monster-hero/src/parts/79-xmas-novel-script.jsx`(1.4MB・開かない)
- `monster-hero/src/parts/79-xmas-novel-map.jsx`
- `monster-hero/src/parts/79-xmas-novel-ends.jsx`
- `monster-hero/src/parts/79-xmas-novel-rank.jsx`
- `monster-hero/src/parts/79-xmas-novel-profile.jsx`
- `monster-hero/src/parts/79-xmas-novel-floor.jsx`
- `monster-hero/src/parts/79-xmas-novel-deaths.jsx`
- `monster-hero/src/parts/79-xmas-novel-se.jsx`
- `monster-hero/src/parts/79-xmas-novel-sil-art.jsx`
- `monster-hero/src/parts/79-xmas-novel-end-notes.jsx`
- `monster-hero/src/parts/79-xmas-novel-guide.jsx`
- `monster-hero/src/parts/56-monhero-success-cup.jsx`
- `monster-hero/src/parts/56-monhero-success-arena.jsx`
- `monster-hero/data/enemy-monsters.js`
- `monster-hero/data/skills.js`
- `tools/battle/*`

## 入口の関数

本体だけ読む: `node tools/ctx.js read <名前>` / 使っている場所: `node tools/ctx.js refs <名前>`

`BattleScreen` / `BattleUnitDetailPanel` / `ExtremeRuleOverlay`

## 回す検査

- node tools/run-checks.js --changed(tools/battle から選ばれる)
- `run-checks.js --changed` は手元で15分ほどの分(必須・変えた所に近い検査・保存/ランキング/譜面の錠)だけ回し、広く読む検査は PR の CI「広い検査」が回す(最後の「回した場所」の行。手元で全部なら `--full`)
- 公開の前: `node tools/ctx.js gate`(ミハリ確認が要るか。`run-checks.js --changed` の最後にも出る)

## 関係する決まり

- 画面を作る・直す前に `ui-rules` スキル(見た目の決まり)
- 敵の数字・まだ出ていない敵は更新履歴・ヘルプに書かない(ネタバレ)
- ランキング対象外の遊び方(スキップチケット・クイック)は、送信しないだけでなく自己ベストも上書きしない(CLAUDE.md ⑦)
- 数字の釣り合いは自分で決めず、案を窓口へ
- モンサクの画面を作る・直す前に docs/reference/line-mf/REF-MAP.md でその画面の行を引き、参考の実物(画像・動画のコマ)を自分の目で見てから作る(要約のメモだけで作らない)
- モンサクの画面は docs/spec/MONSUC_UI.md の決まり(画面の使い方・数字のそろえ方・結果の出し方・札の形)にそろえる

## 資料(要る節だけ `node tools/ctx.js doc <ファイル> <見出し>`)

- [`docs/spec/BATTLE_SYSTEM.md`](../../docs/spec/BATTLE_SYSTEM.md)
- [`docs/spec/TACTICS_EX_SKILLS.md`](../../docs/spec/TACTICS_EX_SKILLS.md)
- [`docs/spec/RAID_BOSS_JACK.md`](../../docs/spec/RAID_BOSS_JACK.md)
- [`docs/spec/BATTLE_LOG.md`](../../docs/spec/BATTLE_LOG.md)

## 仕事の板・残りの仕事

- [`docs/progress/battle-board.md`](../../docs/progress/battle-board.md)
- [`docs/progress/battle-backlog.md`](../../docs/progress/battle-backlog.md)

会話が長くなったら: `node tools/ctx.js handoff battle --write`(引き継ぎメモ → 新しい会話。[`SESSION_HANDOFF.md`](../rules/SESSION_HANDOFF.md))
