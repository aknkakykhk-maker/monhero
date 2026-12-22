# 引き継ぎメモ: 新しいホーム(トビラくん・開発部・2026-12-22)

次の会話は、CLAUDE.md → `docs/depts/dev.md` → このメモの順に読む。前の会話の中身は読みに行かない。

## 次の1手

1. **#10483**(枝 `claude/home-refresh-20261222`・印は切)を main へ入れる。社長の OK・ミハリ2の OK(8edea977)は済み。残りは CI の1本だけ
   - 落ちているのは `ui/rhythm-multi-assist-result-check.js`。main でも同じ理由で落ちる(マルチの結果画面のあいさつの列が CI の字体で4px足りない・長い曲名で下の行が隠れる)。**回し直しても通らない**。ナオシ係3の直し(#10557・社長の OK 待ち)が main に入ったら取り込み、`node tools/ctx.js ci-turn push` で送る
   - 取り込みで手直しが出たら、その差だけミハリ2へ。緑になったらマージ係(`node tools/ctx.js who` で今の担当を見る)へ、先端の40桁を渡す
   - 後から取り込む時に気を付ける所: `claude/sumizumi-screen-fixes`(スミズミくんの直し4本。大型アップデートより先に main へ入る予定。HOME の `onOpenMarket` に足される `setMarketReturnToCard(false)` と `if(cardMarketVisible){try{await loadCardShop();}catch(_){}}` の2行を、`60-app.jsx` の `openHomeMarket` の中へ移す。落とすと HOME から入ったマーケットにカードの売り場が出ない。`tools/mode/rhythm-event-window-check-core.js` は `openHomeMarket` を見るこちらの書き方を残す)・#10547 と #10534(モンサクの部品。両方の直しを残す)
2. 入ったら、全画面の一新(イッシンくん)とモンサクの部屋(ミガキくん)に知らせる。2人とも #10483 を待っている。石の値 `--st-*` は、イッシンくんの共通の層ができたら、ホームもそれを読む形にする
3. 公開は大型アップデートの日。社長の合図で印を入れる(下の「公開する時」)

## 決まっていること(社長)

- ホーム: 上は1枚の帯、下は前回の額縁の形で名前は題字(案2)。横は下の1列。**この形で仕上げる**と決まった
- モンヒロビート・モンヒロバトルの入口: 選んだ助手が、着ている服で立つ。**この形で進める**と決まった
- ホームの看板の人物は固定。助手の印は4人以上なら数だけ
- 新しい絵は足さない(ぽっけの届いた物と、今ゲームにある物だけ)
- 重さは今の本番以下
- 縦・端末を横・縦横ボタンで回した横の3つを、上から下まで送れる・全部押せる・切れない・戻れる、まで見る
- 下のボタンの形と色は、全画面の一新でそろえる(担当はイッシンくん)
- 額縁の素材は円盤石(彫った石と金の縁)。社長の OK 済み(`11-home-stone.webp`)。イッシンくんの共通の部品ができたら、`--st-*` の値をそちらから読む形にそろえる
- 絵がそろうまでの時間だけ本番より約4ミリ秒遅い。公開の前に iPhone の実機で見て決める

## しくみ

- 公開の印は1つ: `HOME_REFRESH_PUBLIC_RELEASE`(切 = 今までのホーム)。見る印は端末の `mh_home_refresh_preview_proto` = `1`
- 主なファイル: `69-home-refresh.jsx`(ホーム)・`21-home-refresh-nav.jsx`(下の共通メニュー)・`41-home-refresh-battle.jsx`・`77-screen-rhythm-multi.jsx` の `.mhbr-*`・`79-casebook.jsx`(事件の一覧。両方のホームで同じ部品)
- 写真と決まり: [`docs/progress/home-refresh-2026-12-22/`](../home-refresh-2026-12-22/README.md)。部品の決まりは同じ所の `UI-BASE.md`。`7-parts.webp` は社長にまだ見せていない

## やってはいけないこと

- 印が切の時に、画面を変える・新しい絵を読む。確かめは `tools/browser/visual-compare-check.js`(34画面)と、ダウンロードの一覧(`tools/build-asset-manifest.js`)
- 高さに `100dvh` をじかに書く(`var(--mh-vh, 100svh)` を使う)
- #10507 と #10483 を順に入れるだけにする。**ぶつかりが出ないまま同じ指定が2つ残る**。見る所: `60-app.jsx` の `CASE_RECORDS:`・`onOpenCasebook=`・`gameState==='CASE_RECORDS'&&` と、`data/help.js` の `casebook`(項目と `HELP_SCREEN_COVERAGE`)。どれも1つずつが正しい

- 事前ダウンロードの一覧から `images/home-refresh/` を丸ごと外す。常設の事件簿の看板(`79-casebook.jsx`)の絵2枚は、今のホームでも使う(検査: `tools/image/home-refresh-manifest-check.js`)

## 公開する時

- 印を入れる PR は、マージの前にもう1度ミハリに見せる
- 印を入れる・更新履歴を書く(文は窓口へ)・ヘルプを新しいホームに合わせる
- **`claude/ui-se-release`(ボタンの音・オンガクくん)の PR を、印を入れる時に一緒に入れる**(2026-12-22 窓口の決め)。この枝には印が無く、更新履歴とヘルプも入っているので、先に入れるとボタンの音だけ公開される
- 印を入れると、新しい絵がダウンロードの一覧へ戻ることを確かめる(ミハリの注意)
- **iPhone の実機では、まだ1度も見ていない**

