# 引き継ぎメモ: 開発部 神殿とマーケットの中の画面(台帳 r1206-003)(2026-12-06)

次の会話は、CLAUDE.md → `docs/depts/dev.md` → `node tools/ctx.js decisions dev` → このメモ、の順に読んで始める。
止め絵と突き合わせ表(ここまでの全部): [`docs/progress/temple-ui-r1206-003/README.md`](../temple-ui-r1206-003/README.md)

## 済んだもの(公開済み)

| PR | 中身 |
| --- | --- |
| #9021 | 神殿の入口を1画面に(絵は `PlaceHero short`・一覧は `flex-initial`)・裏クイックの札の置き場所を見出しの右に |
| #9026 | 神殿の中の一覧7つ(再生のベースモン選び・合体・超越・魂格進化・お布施・転生・寄付): 神殿の絵の帯 `TempleBand` + 石の札・説明1行・札のふち `.mh-temple-card`・再生は `PlaceCard` |
| #9032 | マーケットの中(ダイヤショップ4タブ・3つの交換所): `MarketBalanceBar` を市場の絵の帯 + 木の札・説明の帯を消す・買うボタンを板(`.mh-market-buybtn`)・320 のダイヤショップは1列・更新履歴1件 |
| #9034 | 限界突破の一覧(gate が表示用の `normalizeMasuProgression` の行を拾い、ミハリ確認 → 窓口がマージ) |
| #9040 | 選んだ後の画面: 再生詳細(神殿の絵にモンスターを全身で立たせる `.stage`・費用の石の札 `.mhp-plate-row`・金の板)/ お布施の量・合体の副(`TempleBand mon=…`) |

## 残り(次にやる)

- 限界突破・転生の「固有技選択」、超越の儀式、魂格進化の儀、合体の確認。同じ形(`TempleBand mon` か `.stage`・費用は `.mhp-plate-row`・決めるボタンは `PlateButton`)で直す
- 撮るには条件を満たすマスモンが要る。`tools/browser/visual-shoot.js` の `SHOT_MASU=1` の種(8体・Lv上限30)に、上限まで届いた子と虹のプシュケー(`mh_owned_items` の `rainbow_psyche`)を足すと入れる
- 合体の副の石の札の文は `tools/masu/fusion-animation-browser-check.js` が「「主の名前」に絆経験値を渡す」を探している。言葉を変えるときは検査も見る

## 知っておくこと

- 中の画面の見た目(CSS)は `41-place-ui.jsx` の `PLACE_ROOM_CSS`(`ensurePlaceRoomCss`)に置いた。**index.html を変えると、公開のときに演奏の重さの比べ(1時間)が回る**
- 撮る場面: `temple-*`・`market-*` は既定では撮らない(`--only` で名指し。`SHOT_MASU=1` でマスモン入り)
- main でも落ちる検査(今回の変更と関係ない): `assistant-check`・`masu-enhance-layer`・`masu-growth-breakdown`・`unique-boost-screens`・`growth-fx-chip-place`・`landscape-screens-check`・`layout-consistency` のマーケットの3項目・`changelog-order`(5か所の逆転)
- ミハリ OK のあとの `ship --gate-ok` は、OK がほかの会話からの知らせだけだと権限で止められる。そのときは【報告】で窓口に頼む(窓口がマージする)
