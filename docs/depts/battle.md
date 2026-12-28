# バトル部(モンヒロバトル)の手引き

<!-- tools/team/depts.json から作っている。作り直し: node tools/team/dept-guide.js --write -->

部長: ジンくん / 受け持ち: モンヒロバトル(難易度とルール・敵・戦闘画面・演出・タクティクス・レイドのジャック・編成・結果)

## 最初に打つもの

```
node tools/ctx.js decisions battle     いま効いている進め方の決めと、この部に関わる行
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
- `monster-hero/src/parts/45-quick-loop-time.jsx`
- `monster-hero/src/parts/45-expedition-*`
- `monster-hero/src/parts/35-raid-xmas.jsx`
- `monster-hero/src/parts/36-raid-xmas-api.jsx`
- `monster-hero/src/parts/67-screen-pick.jsx`
- `monster-hero/src/parts/68-screen-run-result.jsx`
- `monster-hero/src/parts/71-screen-battle.jsx`(開かない)
- `monster-hero/src/parts/71-tactics-clear.jsx`
- `monster-hero/src/parts/78-screen-raid-jack-debug.jsx`
- `monster-hero/src/parts/79-screen-raid-jack.jsx`
- `monster-hero/src/parts/79-screen-xmas-event.jsx`
- `monster-hero/src/parts/79-xmas-special.jsx`
- `monster-hero/src/parts/79-casebook.jsx`
- `monster-hero/src/parts/79-casebook-skin.jsx`
- `monster-hero/src/parts/79-screen-xmas-novel.jsx`(開かない)
- `monster-hero/src/parts/79-xmas-novel-engine.jsx`
- `monster-hero/src/parts/79-xmas-novel-script.jsx`(開かない)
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
- `monster-hero/src/parts/79-xmas-novel-ed.jsx`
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
- 公開の前: `node tools/ctx.js gate`

## 関係する決まり

- 画面を作る・直す前に `ui-rules` スキル。見た目を変えるPRは撮り比べの控えが要る(BUILD_CHECKS)
- 敵の数字・まだ出ていない敵は更新履歴・ヘルプに書かない(ネタバレ)
- ランキング対象外の遊び方(スキップチケット・クイック)は、送信しないだけでなく自己ベストも上書きしない(CLAUDE.md ⑦)
- 数字の釣り合いは自分で決めず、案を窓口へ
- モンサクの画面を作る・直す前に docs/reference/line-mf/REF-MAP.md でその画面の行を引き、実物(画像・動画のコマ)を自分の目で見る(要約だけで作らない)
- モンサクの画面は docs/spec/MONSUC_UI.md の決まり(使い方・数字のそろえ方・結果の出し方・札の形)にそろえる

## 資料(要る節だけ `node tools/ctx.js doc <ファイル> <見出し>`)

- [`docs/spec/BATTLE_SYSTEM.md`](../../docs/spec/BATTLE_SYSTEM.md)
- [`docs/spec/TACTICS_EX_SKILLS.md`](../../docs/spec/TACTICS_EX_SKILLS.md)
- [`docs/spec/RAID_BOSS_JACK.md`](../../docs/spec/RAID_BOSS_JACK.md)
- [`docs/spec/BATTLE_LOG.md`](../../docs/spec/BATTLE_LOG.md)

## 仕事の板・残りの仕事

- [`docs/progress/battle-board.md`](../../docs/progress/battle-board.md)
- [`docs/progress/battle-backlog.md`](../../docs/progress/battle-backlog.md)

会話が長くなったら: `node tools/ctx.js handoff battle --write`(引き継ぎメモ → 窓口へ。[`SESSION_HANDOFF.md`](../rules/SESSION_HANDOFF.md))
