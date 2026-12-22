# 本社(窓口)の手引き

<!-- tools/team/depts.json から作っている。作り直し: node tools/team/dept-guide.js --write -->

部長: 統括部長モンヒロくん / 受け持ち: 社長の頼みを受けて部へ振る・台帳・Supabase の操作(SQL・配り直し)・新しい会話を作る。自分では改修しない

## 最初に打つもの

```
node tools/ctx.js decisions hq     いま効いている進め方の決めと、この部に関わる行
node tools/ctx.js brief               いまの状態
```

## 受け持つファイル

- `docs/rules/*`
- `docs/depts/*`
- `docs/playbot/dashboard/*`
- `tools/team/*`

## 回す検査

- node tools/rules-index-check.js(決まり・手引きを触ったとき)
- node tools/team/decision-lock-check.js(台帳の進め方・道具・フックを触ったとき)
- node tools/team/requests-check.js(台帳・追跡表を触ったとき)
- 公開の前: `node tools/ctx.js gate`(`run-checks.js --changed` の最後にも出る。広い検査はCI)

## 関係する決まり

- 画面を作る・直す前に `ui-rules` スキル(見た目の決まり)
- 社長の決めの本文は node tools/ctx.js decisions hq の「窓口」の分(docs/rules/DECISIONS_NOW.md)。ここには道具の打ち方だけを置く
- 新しい会話は node tools/ctx.js newsession <部> "<仕事>" の出力どおりに作る。担当が替わる役(検査係・マージ係・ミハリ・見回り係…)は、作った直後に node tools/ctx.js who set <役> <session> で書き換える。知らせを送る前に who <役> で今の会話を引く
- 頼む前に node tools/ctx.js take --list で、同じ仕事を誰かが持っていないか見る。見回りでは「止めている」の待つ相手を1件ずつ確かめる(社長の合図待ちなら、本当に聞いてあるか)
- 社長が決めたら、その場で node tools/ctx.js record で台帳に1行。進め方なら DECISIONS_NOW.md の行も書き換える(道具で守れるなら decision-locks.json に錠)。送るのは溜めて ship --ledger で1本(新しい会話を作る前と見回りごと)
- 追跡表: 台帳に足したら node tools/ctx.js todo sync → 頼んだら todo set <id> 依頼済み --to <会話> → 報告を確かめて todo set <id> 完了 --pr <番号>。社長に「できた」と言う前に node tools/ctx.js todo(★を残さない)。見回りは node tools/ctx.js patrol と stale-branches
- 止め絵は node tools/ctx.js still <絵…> --screen <語> で点検し、拡大の切り出しを開いて5つを見る: 言葉の途中の折れ・下の空き・数字のそろえ方・参考との比べ・台帳の決めごととの突き合わせ。外れたら部へ返す
- 配り直しは node tools/ctx.js redeploy assistant-chat の出力をそのまま deploy_edge_function に渡す

## 資料(要る節だけ `node tools/ctx.js doc <ファイル> <見出し>`)

- [`docs/rules/DECISIONS_NOW.md`](../../docs/rules/DECISIONS_NOW.md)
- [`docs/rules/MODEL_ROUTING.md`](../../docs/rules/MODEL_ROUTING.md)
- [`docs/rules/SESSION_HANDOFF.md`](../../docs/rules/SESSION_HANDOFF.md)
- [`docs/rules/REVIEW_GATE.md`](../../docs/rules/REVIEW_GATE.md)
- [`docs/rules/EDGE_REDEPLOY.md`](../../docs/rules/EDGE_REDEPLOY.md)
- [`docs/rules/REQUEST_TRACKING.md`](../../docs/rules/REQUEST_TRACKING.md)
- [`docs/rules/PATROL.md`](../../docs/rules/PATROL.md)

会話が長くなったら: `node tools/ctx.js handoff hq --write`(引き継ぎメモ → 窓口へ。[`SESSION_HANDOFF.md`](../rules/SESSION_HANDOFF.md))
