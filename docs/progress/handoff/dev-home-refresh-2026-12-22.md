# 引き継ぎメモ: 新しいホーム(トビラくん・開発部・2026-12-22)

次の会話は、CLAUDE.md → `docs/depts/dev.md` → このメモの順に読む。前の会話の中身は読みに行かない。

## いまの状態

- **#10483(新しいホーム・印は切)は main に入った**(8f0f6b8b・2026-12-22 22:04)。#10507(事件簿の常設化)も入っている。やりかけの直しは無い
- 社長の OK: ホームの仕上げ・石の額縁・入口2つ。ミハリ2の OK も済み(印は切のまま)

## 次の1手

1. 石の値 `--st-*`(いまは `69-home-refresh.jsx`)を、イッシンくん(全画面の一新)が共通の層へ移したら、ホームもそれを読む形にする。見た目は変えない
2. 取り込みの相談が来たら答える。気を付ける所は次の2つ
   - スミズミくんの直し4本(`claude/sumizumi-screen-fixes` など。大型アップデートより先に main へ入る予定): HOME の `onOpenMarket` に足される `setMarketReturnToCard(false)` と `if(cardMarketVisible){try{await loadCardShop();}catch(_){}}` の2行を、`60-app.jsx` の `openHomeMarket` の中へ移す。落とすと HOME から入ったマーケットにカードの売り場が出ない。`tools/mode/rhythm-event-window-check-core.js` は `openHomeMarket` を見る書き方を残す
   - 9組(#10563): `56-monhero-success-main.jsx` の `MsxHomeDeco`。服の選び方(9組)と、立つ位置の `entry` の分かれ道(ホーム刷新)の両方を残す(答えはマージ係8へ渡し済み)
3. モンサクの部屋(入口)の素材を木に替えるのはミガキくん。配置と中身はそのまま
4. 公開は大型アップデートの日。社長の合図で印を入れる(下の「公開する時」)

返事待ち・窓口に頼んだまま済んでいない物: なし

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
- 大きい枝を取り込んで、ぶつかりが出ないからと確かめずに送る。**同じ指定が2つ残ることがある**(#10507 と合わせた時に起きた)。見る所: `60-app.jsx` の `CASE_RECORDS:`・`onOpenCasebook=`・`gameState==='CASE_RECORDS'&&` と、`data/help.js` の `casebook`(項目と `HELP_SCREEN_COVERAGE`)。どれも1つずつが正しい
- 事前ダウンロードの一覧から `images/home-refresh/` を丸ごと外す。常設の事件簿の看板(`79-casebook.jsx`)の絵2枚は、今のホームでも使う(検査: `tools/image/home-refresh-manifest-check.js`)

## 公開する時

- 印を入れる PR は、マージの前にもう1度ミハリに見せる
- 印を入れる・更新履歴を書く(文は窓口へ)・ヘルプを新しいホームに合わせる
- 印を入れると、新しい絵がダウンロードの一覧へ戻ることを確かめる(ミハリの注意)
- **iPhone の実機では、まだ1度も見ていない**

