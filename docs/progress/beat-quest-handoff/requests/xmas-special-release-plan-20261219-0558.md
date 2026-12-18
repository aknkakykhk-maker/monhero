# クリスマス特別編　公開の日の手順

## あつくんへ

[公開時期・フロリエル・告知の選択肢](https://github.com/aknkakykhk-maker/monhero/blob/7774bd493774d636945353865f6467371d848bbc/docs/progress/beat-quest-handoff/requests/xmas-special-release-decisions-20261219-0554.md) の返事を待っています。物語とフロリエルの公開設定はどちらも切れています。公開の合図までは、ゲームに告知を載せず、外にも投稿しません。

## 窓口が本体に入れる順番

1. しおりの警告と「前へ」が重なる箇所は [#10219](https://github.com/aknkakykhk-maker/monhero/pull/10219) で先に確認。別件の [EX一覧の回数](https://github.com/aknkakykhk-maker/monhero/blob/939e20450581cb149dc606a052bcda4c30f87a4d/docs/progress/beat-quest-handoff/requests/xmas-special-ex-help-start-20261219-0548.md) は戦闘データと表示をそろえます。どちらも公開の印を切ったまま確認します。
2. 公開する範囲を決めたら、最新 main から公開専用の下書きPRを分けます。#10219 の枝とこの連絡用の枝は使いません。PRの見出しと本文に公開の合図待ちと明記します。
3. 物語は [79-xmas-special.jsx](https://github.com/aknkakykhk-maker/monhero/blob/0e8ebb9f51ff6d0f105211af789388f4b1804acb/monster-hero/src/parts/79-xmas-special.jsx#L2) の XMAS_SPECIAL_OPEN を true にします。[窓口の指定](../replies/xmas-special-release-start-20261219-0536-claude.md) に従い、公開用PRでのみ [xmas-special-check.js の9行目](https://github.com/aknkakykhk-maker/monhero/blob/0e8ebb9f51ff6d0f105211af789388f4b1804acb/tools/xmas-special-check.js#L9) の期待値を true にそろえます。閉じている今は false を要求し、公開後は逆に閉じたら落ちることを確かめます。検査の削除や値の自動追従はしません。
4. フロリエルを同時に開く場合だけ [ally-monsters.js](https://github.com/aknkakykhk-maker/monhero/blob/0e8ebb9f51ff6d0f105211af789388f4b1804acb/monster-hero/data/ally-monsters.js#L1) の FLORIEL_OPEN を true にします。配布設定は別に必要です。対象者が通常の入口で仲間にし、編成して戦えることを先に確認します。物語先行なら false を保ち、フロリエルの説明と画像も出しません。
5. 公開決定後、ゲーム内の文と絵を実際の公開範囲に合わせます。入口と案内が同じ版でそろうよう、時刻と文面を確定してから最終ビルド・検査。あつくんの合図とCI合格を窓口が確認し、窓口だけがマージします。古くなった生成物は最新 main で作り直します。

## 告知を載せるとき

- [物語の文案](https://github.com/aknkakykhk-maker/monhero/blob/171973d195c2425b80320ef313fa53a721c4cc6e/docs/progress/beat-quest-handoff/design/xmas-special-notice-codex-v2.md) と [フロリエル用の別紙](https://github.com/aknkakykhk-maker/monhero/blob/0ab352482bba0bfbb61cef078689f3e666dc96df/docs/progress/beat-quest-handoff/design/xmas-special-floriel-help-codex-v2.md) は日時なしです。公開版の作業時に `TZ=Asia/Tokyo date '+%Y-%m-%d %H:%M'` で実時刻を取り、data/changelog.js の日付と一覧の出始め visibleFrom、助手の notifyFrom をそろえます。予定時刻を先に書きません。
- 同日の同じ出来事を重複させず、既読の印を保ちます。既存項目を直す場合は seenAliases と固定IDを確認。イベント欄は type が event、listTitle は文案の一覧見出し、画像は [横長の絵](https://github.com/aknkakykhk-maker/monhero/blob/fc9e960ba916460586aafbd6caed36e397119c8e/docs/promo/xmas-special-2026/notice-wide.jpg) を承認後に本編の images/events/ へ。docs/promo/ は配信先にしません。帯の切れ方も見ます。
- data/help.js の xmas-event に読み方を追加。フロリエルを開くときだけ tactics-ex-skills の「スネグーラチカだけ」を別紙の説明に替え、一覧は既存の自動表示を使います。技名や物語の中身を別の告知で先に明かしません。
- 助手の初回案内は assistantNotice の新しい固有IDと type が content。本文は更新履歴と二重に読まれないよう専用台詞と通常の読み上げのどちらを使うか確認。物語画面での案内も同じ公開条件にします。新しい既読の保存が必要になる案は別途判断を求め、この仕上げで mh_* を増やしません。
- 現行の終了は [12月31日 4時（日本時間）](https://github.com/aknkakykhk-maker/monhero/blob/0e8ebb9f51ff6d0f105211af789388f4b1804acb/monster-hero/src/parts/35-raid-xmas.jsx#L21) です。notifyUntil を終了とそろえ、終了後の一覧で「開催中」と誤解されないことも確認します。再読の別入口は未決定です。

## 合図を出す前の確認

- [ ] `node tools/build.js` と `node tools/build.js --check`、`git diff --check`。差分は承認された範囲と生成物だけ。しおりのキー・形・読み進めた位置、既存の保存、順位、送信先は不変。
- [ ] 物語・フロリエルの検査、更新順、プレイヤー向け表現、同日の重複、イベント欄、既読、ヘルプの網羅・表示、助手の告知、画像の検査を実行。`node tools/run-checks.js --changed --base origin/main --full --fresh` とPRのCIに未解決の失敗がないことを確認。
- [ ] 縦390・320、横844で、未読と途中のしおり、14編、絵だけの表示、心の声、音量と消音、保存できない時の「前へ」、縦横の切替。公開範囲外の入口と告知が出ないことも確かめます。
- [ ] フロリエルは入手・編成が確かめられた場合のみ、距離枠、花の数、防御、満開、固有技、追撃、WAVEごとの回数を確認。写真は左が今、右が変更後です。

## 本番への反映後に窓口が見るところ

- [ ] Pages の反映先と版を確認。起動し直して、HOME → 聖夜の名探偵 → 物語 → 特別編 → 読みはじめる。既存の事件簿・レイドにも入って戻れること。
- [ ] 許可済みの確認用データで、数段落進み「表紙へ」、再起動、「つづきから」。前の版のしおりも確認し、消去や初期化はしません。縦横で文字とボタンが隠れず、閉じた後に音が残らないこと。
- [ ] 更新履歴の絵と時刻、イベント欄、ヘルプの開き先、みゅあの初回告知を確認。2回目には同じ案内が出ないこと。フロリエルは決定どおりに出し分け、順位送信や実ユーザーへの試し配布は行いません。
- [ ] 意図しない公開、しおりの後退、受け取れない案内、起動不能があれば外向け告知を止め、版・画面・再現手順を窓口へ。公開の印と期待値を一緒に元へ戻す判断は窓口とあつくんに委ねます。SNSは本番確認と個別の投稿許可がそろってからです。
