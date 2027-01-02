# 開発部(HOME・マーケット・育成・設定・ヘルプ・土台)の手引き

<!-- tools/team/depts.json から作っている。作り直し: node tools/team/dept-guide.js --write -->

部長: クラフトくん / 受け持ち: HOME・マーケット・マスモンの育成・ミッション・プロフィール・設定・ヘルプと更新履歴の仕組み・保存と通信の土台・デバッグ・検査の道具・速さ

## 最初に打つもの

```
node tools/ctx.js decisions dev     いま効いている進め方の決めと、この部に関わる行
node tools/ctx.js brief               いまの状態
```

## 受け持つファイル

- `monster-hero/src/parts/10-core.jsx`
- `monster-hero/src/parts/11-masu-progression.jsx`
- `monster-hero/src/parts/12-training.jsx`
- `monster-hero/src/parts/13-asset-*`
- `monster-hero/src/parts/16-*`
- `monster-hero/src/parts/17-*`
- `monster-hero/src/parts/18-*`
- `monster-hero/src/parts/20-market-notices-help.jsx`
- `monster-hero/src/parts/21-home-*`
- `monster-hero/src/parts/21-boot-*`
- `monster-hero/src/parts/21-first-*`
- `monster-hero/src/parts/21-kept-*`
- `monster-hero/src/parts/21-ring-*`
- `monster-hero/src/parts/23-rpg-debug.jsx`
- `monster-hero/src/parts/25-*`
- `monster-hero/src/parts/26-*`
- `monster-hero/src/parts/27-result-widgets.jsx`
- `monster-hero/src/parts/31-debug-ui.jsx`
- `monster-hero/src/parts/40-*`
- `monster-hero/src/parts/41-*`
- `monster-hero/src/parts/42-*`
- `monster-hero/src/parts/43-*`
- `monster-hero/src/parts/44-*`
- `monster-hero/src/parts/50-*`
- `monster-hero/src/parts/51-*`
- `monster-hero/src/parts/52-mission-go.jsx`
- `monster-hero/src/parts/52-screen-*`
- `monster-hero/src/parts/53-*`
- `monster-hero/src/parts/54-*`
- `monster-hero/src/parts/55-*`
- `monster-hero/src/parts/56-quick-guide.jsx`
- `monster-hero/src/parts/56-screen-profile.jsx`
- `monster-hero/src/parts/56-playtime-ui.jsx`
- `monster-hero/src/parts/56-mon*suc*`
- `monster-hero/src/parts/59-*`
- `monster-hero/src/parts/60-app.jsx`(開かない)
- `monster-hero/src/parts/61-*`
- `monster-hero/src/parts/62-*`
- `monster-hero/src/parts/63-*`
- `monster-hero/src/parts/64-*`
- `monster-hero/src/parts/65-*`
- `monster-hero/src/parts/66-*`
- `monster-hero/src/parts/69-*home*`
- `monster-hero/src/parts/70-bootstrap.jsx`(開かない)
- `monster-hero/src/parts/72-*`
- `monster-hero/src/parts/76-*`
- `monster-hero/src/parts/82-newyear-omikuji.jsx`
- `monster-hero/src/parts/81-*`
- `monster-hero/data/breeder.js`
- `monster-hero/data/help.js`(開かない)
- `monster-hero/data/changelog.js`(開かない)
- `monster-hero/data/mhsave-backup.js`
- `tools/boot/*`
- `tools/market/*`
- `tools/masu/*`
- `tools/ui/*`
- `tools/ranking/*`
- `tools/changelog/*`
- `tools/run/*`
- `tools/repo/*`

## 入口の関数

本体だけ読む: `node tools/ctx.js read <名前>` / 使っている場所: `node tools/ctx.js refs <名前>`

`HomeScreen` / `MarketModal` / `MarketPurchaseSheet`

## 回す検査

- node tools/run-checks.js --changed
- HOME の配置を触ったら node tools/home-layout-check.js
- 公開の前: `node tools/ctx.js gate`

## 関係する決まり

- 画面を作る・直す前に `ui-rules` スキル。見た目を変えるPRは撮り比べの控えが要る(BUILD_CHECKS)
- P/60-app.jsx(2MB超)・P/70-bootstrap.jsx は全部の部が通る場所。開かずに node tools/ctx.js read <名前> で切り出す。ほかの部の場所を触るときは先に窓口へ
- P/25-storage.jsx・P/26-supabase.jsx は保存データとランキングの土台。変えたら ミハリ確認が要る
- はじめての人だけに書く印(!wasOnboarded の分岐・finishOnboarding)を足したら、復元で片づける一覧 MH_FIRST_TIMER_MARK_KEYS(data/mhsave-backup.js)にも足す。見張り: node tools/boot/restore-first-timer-marks-check.js
- モンサクの画面を作る・直す前に docs/reference/line-mf/REF-MAP.md でその画面の行を引き、実物(画像・動画のコマ)を自分の目で見る(要約だけで作らない)
- モンサクの画面は docs/spec/MONSUC_UI.md の決まりにそろえる

## 資料(要る節だけ `node tools/ctx.js doc <ファイル> <見出し>`)

- [`docs/spec/SAVE_DATA.md`](../../docs/spec/SAVE_DATA.md)
- [`docs/rules/SAVE_DATA_RULES.md`](../../docs/rules/SAVE_DATA_RULES.md)
- [`docs/rules/BUILD_CHECKS.md`](../../docs/rules/BUILD_CHECKS.md)
- [`docs/spec/UI_RULES.md`](../../docs/spec/UI_RULES.md)
- [`docs/spec/SOUL_RANK_SYSTEM.md`](../../docs/spec/SOUL_RANK_SYSTEM.md)

## 仕事の板・残りの仕事

- [`docs/progress/dev-board.md`](../../docs/progress/dev-board.md)
- [`docs/progress/craft-backlog.md`](../../docs/progress/craft-backlog.md)
- [`docs/progress/tsugihagi-backlog.md`](../../docs/progress/tsugihagi-backlog.md)
- [`docs/progress/speed-backlog.md`](../../docs/progress/speed-backlog.md)

会話が長くなったら: `node tools/ctx.js handoff dev --write`(引き継ぎメモ → 窓口へ。[`SESSION_HANDOFF.md`](../rules/SESSION_HANDOFF.md))
