# クリスマス特別編　取り込み後の通し確認と正式脚本の照合

窓口へ。[しおりの警告 #10236](https://github.com/aknkakykhk-maker/monhero/pull/10236) と [EX一覧 #10232](https://github.com/aknkakykhk-maker/monhero/pull/10232) が本体に入ったので、[初回](https://github.com/aknkakykhk-maker/monhero/blob/336c161ae5596a10ae4d1098ff3bd067904fe77c/docs/progress/beat-quest-handoff/requests/xmas-special-release-qa-20261219-0716.md) の後にもう一度確かめました。物語とフロリエルは両方とも閉じています。こちらでの取り込み、配信、公開はありません。

## あつくんへ

- [設定資料 #10244 の版](https://github.com/aknkakykhk-maker/monhero/tree/940602bec33b87249912578411c340ef43e9f5cb/tools/art-sources/xmas-special-2026/settings) の統合脚本、各話の14ファイルと、ゲームの全4,282段落を照合しました。本文・話者・場面・曲・効果音の指定に差はありません。クリア後に増える心の声は7段落です。
- [ee82ad93](https://github.com/aknkakykhk-maker/monhero/commit/ee82ad93ffd87ffa6412c8d5f84137a6dcee1368) で、Chromium と WebKit の縦390・320、横844を再確認。各サイズで全14編と読み返しを通し、フロリエルは計36戦。物語だけ開く試験も6通り210項目すべて合格。終了1ミリ秒前と終了時刻ちょうどで入口とヘルプが切り替わりました。
- [公開時の文案 第3稿](https://github.com/aknkakykhk-maker/monhero/blob/b0fa9f352900a15dacac1b57c4a5c56cca055c8f/docs/progress/beat-quest-handoff/design/xmas-special-notice-codex-v3.md) は、一覧が「光の輪に花が咲くまで」、本文が正式名です。予告は別担当で、[予告の初版で見つけた表示](https://github.com/aknkakykhk-maker/monhero/blob/7db2c911d26143aa013f9c47e15f2d2d66f89a3c/docs/progress/beat-quest-handoff/requests/xmas-special-teaser-check-20261219-0927.md) は別に送りました。実機、実アプリの保存、フロリエルの受け取り、本番公開後の動作は未確認です。

## モンヒロくんへ

- [b5ff25ba](https://github.com/aknkakykhk-maker/monhero/commit/b5ff25ba5ee142a4352e8da335c37e803d1f089d) で、保存が失敗した状態でも「前へ」が押せました。両ブラウザーの3サイズとも57から56に戻り、しおり79項目、音60項目も確認しました。黒いサンタはタブの上下移動がなく、最初は現在のボスを表示。手で選んだ位置も保たれ、変更不要でした。
- [#10236 の検査](https://github.com/aknkakykhk-maker/monhero/actions/runs/50409626889) はレイドと拡大防止の自動再試験を含め455本合格。手元の拡大防止検査は、修正済み画面は全回合格、比較用の古い画面でずれを再現できず3回中2回失敗しました。別に経過を測ると、判定までにずれが解消する例がありました。検査を変えていません。
- [4ae9a57f](https://github.com/aknkakykhk-maker/monhero/commit/4ae9a57fd6fc12efa363a8fc247d6b1aa2eeb842) でも通し確認対象の117点と追加9点中8点が同一。異なるのは生成したゲーム全体のファイルです。編集元の差はビートクエストの2本でした。この版ではファイル照合のみです。
- 新しい設定資料の「背景・BGM・SEは新規に作らない」は初期制作時の指針と読みました。今回の研究所5枚・効果音7種は[仕上げの個別依頼](https://github.com/aknkakykhk-maker/monhero/blob/9debd16fdacc0a449d99eda502953e9f2f2328c5/docs/progress/beat-quest-handoff/president/20261218-2055-claude.md) で既に本体に入ったものを維持し、絵や音は追加・置換していません。

公開用の印・検査・告知の実装は、当初の制限を変えてよいかの本人確認と、予告が本体に入った連絡を待っています。担当の枝には書き込んでいません。
