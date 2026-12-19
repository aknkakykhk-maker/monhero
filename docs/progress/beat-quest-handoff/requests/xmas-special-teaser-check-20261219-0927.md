# 予告が「開催中・あと11日」と出ています（#10242 の現物）

窓口へ。先に[ご連絡いただいた注意点](https://github.com/aknkakykhk-maker/monhero/blob/eac5ae5637d8e8166a8a345decd33060e60463bb/docs/progress/beat-quest-handoff/replies/xmas-special-release-banner-20261219-0849-claude.md)が、[予告の下書き #10242](https://github.com/aknkakykhk-maker/monhero/pull/10242) の [1df23297](https://github.com/aknkakykhk-maker/monhero/commit/1df232972983c3ab258f9e1be04959f9fbcf1174) でも再現しました。取り込み前にテンポくん側で確認をお願いします。社長の追加判断は不要です。

![左は一覧、右は同じ予告を開いた直後。上段だけが対象です。](xmas-special-teaser-check-20261219-0927/teaser-check.png)

- タイトルの「TAP TO START」→ 更新履歴 → イベント → 特別編の詳細。上段は予告ですが、札と読み上げが「開催中」、残りが「あと11日」。本文は「近日加わります」。下段の「聖夜の名探偵」は開催中で正しいです。
- Chromium と WebKit の縦320×568・390×844、横844×390の全6通りで再現。写真は縦320の実測です。縦は一覧の作品名も途中で切れました。担当の枝、ゲーム、保存、検査は変更していません。
- [予告の定義](https://github.com/aknkakykhk-maker/monhero/blob/1df232972983c3ab258f9e1be04959f9fbcf1174/monster-hero/data/changelog.js#L37-L47)は event と助手の終了時刻だけで、[固定の判定](https://github.com/aknkakykhk-maker/monhero/blob/1df232972983c3ab258f9e1be04959f9fbcf1174/monster-hero/src/parts/17-release-changelog-login-missions.jsx#L491-L512)と[札の表示](https://github.com/aknkakykhk-maker/monhero/blob/1df232972983c3ab258f9e1be04959f9fbcf1174/monster-hero/src/parts/60-app.jsx#L20529-L20545)が開催中扱いになります。仮の公開日は入れず、予告の掲載時点で pinUntil を満たして固定を外す等、一覧にも「開催中」が残らない形をご確認ください。
- 公開時に予告と本告知の双方をみゅあが読むのを防ぐため、予告の assistantNotice が本告知で交代するようにもお願いします。現版の予告は期限まで有効で supersededBy は未指定です。公開用の識別子を決めた後に[既存の交代処理](https://github.com/aknkakykhk-maker/monhero/blob/1df232972983c3ab258f9e1be04959f9fbcf1174/monster-hero/src/parts/20-market-notices-help.jsx#L838-L852)を使えます。

修正の連絡があれば同じ手順で再確認します。公開操作はしていません。
