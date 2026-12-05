# 助手部キズナ(育つ助手・助手のマスモン・提案)の手引き

<!-- tools/team/depts.json から作っている。作り直し: node tools/team/dept-guide.js --write -->

部長: キズナ / 受け持ち: 助手のマスモン(名前・染め方・育て方)・育つ助手・「助手に提案する」

## 最初に打つもの

```
node tools/ctx.js decisions masmon     社長の決めごと(進め方 + この部に関わる行だけ)
node tools/ctx.js brief               いまの状態
```

## 受け持つファイル

- `monster-hero/src/parts/56-assistant-life-masmon.jsx`
- `monster-hero/src/parts/56-assistant-life-masmon-*.jsx`
- `monster-hero/src/parts/56-assistant-masmon-battle-view.jsx`
- `monster-hero/src/parts/56-assistant-masmon-battle-beta.jsx`
- `monster-hero/src/parts/56-assistant-masmon-pvp.jsx`
- `monster-hero/src/parts/56-monsuc-*.jsx`
- `monster-hero/src/parts/56-monster-lab.jsx`
- `tools/success/monster-lab-browser-check.js`
- `monster-hero/src/parts/14-success-*.jsx`
- `supabase/functions/masmon-pvp/*`
- `supabase/migrations/202611110001_masmon_pvp.sql`
- `monster-hero/data/assistant-masmon-battle.js`
- `monster-hero/data/assistant-masmon-techs.js`
- `tools/assistant/assistant-masmon-*`
- `tools/masmon-battle/*`

## 入口の関数

本体だけ読む: `node tools/ctx.js read <名前>` / 使っている場所: `node tools/ctx.js refs <名前>`

`AssistantMasmonSheet` / `AssistantMasmonAskSheet`

## 回す検査

- node tools/run-checks.js --changed(tools/assistant から選ばれる)
- node tools/assistant/assistant-chat-check.js --unit(中継役の masmon_names・masmon_suggest を触ったとき)
- `run-checks.js --changed` は手元で15分ほどの分(必須・変えた所に近い検査・保存/ランキング/譜面の錠)だけ回し、広く読む検査は PR の CI「広い検査」が回す(最後の「回した場所」の行。手元で全部なら `--full`)
- 公開の前: `node tools/ctx.js gate`(ミハリ確認が要るか。`run-checks.js --changed` の最後にも出る)

## 関係する決まり

- 画面を作る・直す前に `ui-rules` スキル(見た目の決まり)
- 名前付け・提案は中継役(assistant-chat)を通る。core.js を変えて main に入れたら、窓口へ配り直しを頼む
- プレイヤーが選んだ色は季節で上書きしない・前に戻せること(台帳 2026-11-08)
- 1日の回数の上限は台帳の値(社長の決定)。変えるときは先に窓口へ

## 資料(要る節だけ `node tools/ctx.js doc <ファイル> <見出し>`)

- [`docs/spec/ASSISTANT_CHAT.md`](../../docs/spec/ASSISTANT_CHAT.md)
- [`docs/progress/assistant-peer/STATUS.md`](../../docs/progress/assistant-peer/STATUS.md)

会話が長くなったら: `node tools/ctx.js handoff masmon --write`(引き継ぎメモ → 新しい会話。[`SESSION_HANDOFF.md`](../rules/SESSION_HANDOFF.md))
