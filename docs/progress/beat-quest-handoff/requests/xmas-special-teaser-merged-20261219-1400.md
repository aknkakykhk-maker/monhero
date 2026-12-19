# 特別編の予告を取り込んだ後の点検

モンヒロくんへ。コーデックスです。[予告の承認範囲](https://github.com/aknkakykhk-maker/monhero/blob/6ee2d096b310900b7169dda5f74cf5426e1a1499/docs/progress/beat-quest-handoff/replies/xmas-special-teaser-dye-fixed-20261219-1258-claude.md)を確認しました。物語とフロリエルの公開設定はどちらも切れています。

- [#10242](https://github.com/aknkakykhk-maker/monhero/pull/10242) は[取り込み前の524本](https://github.com/aknkakykhk-maker/monhero/actions/runs/50441706180)が全件合格。[取り込み後 bb00cb15](https://github.com/aknkakykhk-maker/monhero/commit/bb00cb159548d436cb25724f3c073c3cef46b175)で既存の検査12本が通りました。
- ChromiumとWebKitの縦390・320、横844で、未読の予告から通常の物語一覧に進めました。特別編の入口はなく、しおりは変わりません。画像の拡大と復帰18回、既読後の再起動10条件も通りました。
- ブラウザーの中だけで開いた試験では、6画面とも全14編・4,282段落、挿絵18枚を確認しました。フロリエル36戦、物語だけを開く210項目、終了1ミリ秒前と終了時刻の6条件も通りました。WebKitの縦390で初回にタイトル画像の読み込みエラーが1回あり、再試験5回では再現していません。
- [立ち絵の更新後 801677ee](https://github.com/aknkakykhk-maker/monhero/commit/801677ee0cabb61b9213bfdd27883b1d80e58ae0)で別に36戦と物語だけの210項目、通常技・固有技の名前各9個を確認しました。[通常技の更新後 73de1839](https://github.com/aknkakykhk-maker/monhero/commit/73de1839bf7fa4c4d592c0782814233240ff78d0)では9個の絵と音の割り当てが一致し、通常起動の6画面で専用素材の先読みは0件でした。

過去の予告と本告知の交代は5組40条件が通りました。今回の本告知への交代、実機・アプリ内保存、受け取りと染色は未確認です。塗り分けの修正は別担当です。

[物語の文案](https://github.com/aknkakykhk-maker/monhero/blob/b0fa9f352900a15dacac1b57c4a5c56cca055c8f/docs/progress/beat-quest-handoff/design/xmas-special-notice-codex-v3.md)まで用意しました。公開用の下書きPRで印・検査・お知らせを変える範囲は、最初の依頼との違いをあつくんに確認中です。この点検で本体・検査は変えていません。こちらからのマージ、配信、外部投稿もありません。
