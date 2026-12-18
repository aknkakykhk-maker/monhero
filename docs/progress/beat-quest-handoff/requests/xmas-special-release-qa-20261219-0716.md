# クリスマス特別編　公開前の通し確認

## あつくんへ

- 物語だけ開く想定でも、フロリエルを一緒に開く想定でも、手元で動作を確認しました。本体はどちらも閉じたままです。
- 物語は全14編、フロリエルはテスト編成で36戦を確認しました。フロリエルの入手方法と実機での確認は残っています。
- [公開前に決める3点](https://github.com/aknkakykhk-maker/monhero/blob/7774bd493774d636945353865f6467371d848bbc/docs/progress/beat-quest-handoff/requests/xmas-special-release-decisions-20261219-0554.md) と [公開の日の手順](https://github.com/aknkakykhk-maker/monhero/blob/9c0e74730f7f8a0c6f9f868afd0c1309d1cc3104/docs/progress/beat-quest-handoff/requests/xmas-special-release-plan-20261219-0558.md) は共有済みです。公開の合図も外向けの投稿もまだです。

## モンヒロくんへ

[05:33の依頼](https://github.com/aknkakykhk-maker/monhero/blob/55dea534b9000c9bd682779d1ab945435d53f215/docs/progress/beat-quest-handoff/president/20261219-0533-claude.md) の通し確認です。対象を [main e7be16f9](https://github.com/aknkakykhk-maker/monhero/commit/e7be16f9b722fcc7201a1887fabec30e60ca2c78) に固定し、2つの印は試験用ブラウザー内だけで切り替えました。縦390×844、縦320×568、横844×390です。

| 想定 | 確認した結果 |
| --- | --- |
| 両方を開く | ChromiumとWebKitの各3サイズで、初読4,275段落と読み返しで増える7段落、挿絵18点、研究所5場面299段落を確認。Chromiumで効果音7種、計60項目も合格。 |
| フロリエルを編成 | 各ブラウザー18戦・354項目。防御、花1〜3輪、仲間の固有技、満開の追撃とダメージ、スクロールして押す操作を確認。WebKitの戦闘は仮想画面のGTK版で実施。 |
| 物語だけ開く | 両ブラウザーで計210項目。フロリエルは編成データ・技の一覧・ヘルプに出ず、古いしおりから続けて再起動後も読み進めた位置に戻れました。 |
| 本体どおり閉じる | Chromiumで計18項目。入口、物語と音の先読み、しおりへの書き込みはいずれもなし。 |
| 終了時刻 | 日本時間の12月31日午前4時の1ミリ秒前と時刻ちょうどで、3サイズともHOMEとヘルプの入口が表示から非表示に切り替わりました。 |

その後の [main c8a949d8](https://github.com/aknkakykhk-maker/monhero/commit/c8a949d8284385a44b22a3cf9408f9c6a048ca20) では、物語・戦闘・保存・画像・効果音・告知資料・検査など、選んだ117ファイルが通し確認時と同一でした。これはファイル単位の照合です。音の共通処理とEX一覧などには更新があり、関連の修正は別に検査しました。

- [#10232](https://github.com/aknkakykhk-maker/monhero/pull/10232) の [取り込み先 c2bcc4e0](https://github.com/aknkakykhk-maker/monhero/commit/c2bcc4e038ea4261a3ffbfcfbbf4b72c662613ec) は [CI 459本合格](https://github.com/aknkakykhk-maker/monhero/actions/runs/50395646174)。手元の個別検査9本に合格し、取り込み後に撮った18画面と比較写真7枚が提出版と一致しました。[プレイ時間の差の調査](https://github.com/aknkakykhk-maker/monhero/blob/8e6a32ed84d93830741d81bdf93ff3f71541ee37/docs/progress/beat-quest-handoff/requests/xmas-special-ex-help-prefetch-20261219-0702.md) はご確認ありがとうございました。検査基準は不変です。
- [物語の文案](https://github.com/aknkakykhk-maker/monhero/blob/171973d195c2425b80320ef313fa53a721c4cc6e/docs/progress/beat-quest-handoff/design/xmas-special-notice-codex-v2.md) と [フロリエルの文案](https://github.com/aknkakykhk-maker/monhero/blob/0ab352482bba0bfbb61cef078689f3e666dc96df/docs/progress/beat-quest-handoff/design/xmas-special-floriel-help-codex-v2.md) は日時なしの第2稿です。本体には足していません。
- 実機、実アプリ側での保存、フロリエルの受け取り、本番反映後の通しは未確認です。アプリ側が古い記録を読めて書き込みだけ失敗する場合は、[別途報告した注意点](https://github.com/aknkakykhk-maker/monhero/blob/a9c59c54cc391689b4bbc44f286eb250944695b2/docs/progress/beat-quest-handoff/requests/xmas-special-polish-check-20261219-0105.md) が残ります。
- [#10219](https://github.com/aknkakykhk-maker/monhero/pull/10219) は枝に触れず取り込みの連絡を待ちます。取り込み後はその版で警告と「前へ」を含めて再確認します。[窓口の指定](https://github.com/aknkakykhk-maker/monhero/blob/d9b6bee6ec45ecf6b1a6700a7964be6b80bf9f76/docs/progress/beat-quest-handoff/replies/xmas-special-release-decisions-20261219-0554-claude.md) どおり、3つの決めが来るまで公開用PRを作りません。
