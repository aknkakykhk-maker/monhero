## 何を変えたか

「遠征」を足した。画面を開いて見えている時間でクイックの「○周ぶん」がたまり、受け取ると、クイックの1周クリアと同じごほうびが入る(社長 r1223-199〜224・396〜398・450)。

**公開の印 `EXPEDITION_RELEASE` は切。** 切の間は、ためない・書かない・画面を出さない。本番の見た目と遊びは変わらない。

- `45-expedition-core.jsx`: 計算・保存・時間の数え。`45-expedition-ui.jsx`: 画面(力だめしの案内・出発・受け取り・絆を分ける・演出・旅の記録)
- `60-app.jsx`: ホームの札・受け取り・力だめしのつなぎ
- 印が入の時だけ: 裏の周回の自動の開始を止め、曲・カード・プロ・ジャックの「○周ぶん」を同じ量のまま遠征へ入れる

## 保存データ

- 新しいキー `mh_expedition_v1` だけ。前からあるキーの名前・意味は変えていない(受け取った時に、いつもの場所へ足す)
- 受け取りは、引くのと配るのを1つの取引で書き、1つでも書けなければ全部元へ戻す
- 自己ベスト・ランキング・点の式・送信には触れない

## 確かめ

- `node tools/run/expedition-core-check.js --browser`: 全部通過
- `node tools/run/expedition-screen-check.js --trial`: 全部通過(縦390・小さい縦320・横844)
- 写真と動画: 枝 `claude/expedition-points-mock` の `docs/progress/expedition-points-2026-12-24/body/`。社長 OK(r1223-450)
- 検査部(ミハリ)の確認: d31128234 は OK(印は切のまま)。その後の差は確認を頼む

更新履歴・ヘルプ: 印が切でプレイヤーに見えないので、公開の印を入れる PR で足す。

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_0113GBaDMwSao7sCGvDysNyX
