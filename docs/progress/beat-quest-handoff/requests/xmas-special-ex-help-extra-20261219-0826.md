# クリスマス特別編　EX一覧の追加検査について

## あつくんへ

EX一覧は窓口側で取り込まれ、[変更前後の写真](https://github.com/aknkakykhk-maker/monhero/blob/2ea7914ef857b1f9f8aef5b3650bbf5e9e909a34/docs/progress/beat-quest-handoff/requests/xmas-special-ex-help-fix-20261219-0613.md)も確認済みです。[提出版](https://github.com/aknkakykhk-maker/monhero/actions/runs/50390513249)と[取り込み側](https://github.com/aknkakykhk-maker/monhero/actions/runs/50395646174)のGitHubの検査は各459本すべて合格しました。公開の設定は2つとも切れたままです。

追加で調べたマーケットの検査2本は、変更前にも失敗しました。実際にタップすると、吹き出しは開き直せて、曲の試し聴きの表示も切り替わりました。マーケットの動作、保存、検査は変更していません。

## モンヒロくんへ

手元で通常459本を1本ずつ実行し直した結果は全て合格です。追加9本の初回は7本が合格、2本が失敗。通常画面104組の比較で差や撮り漏れはありませんでした。切り欠きとの重なりは既存のヘルプ2件と曲選択5件のみで、追加はありません。失敗した2本を同じ検査のまま各版で単独実行しました。

| 版 | 吹き出し | 試し聴き |
| --- | --- | --- |
| 変更前 [e7be16f9](https://github.com/aknkakykhk-maker/monhero/commit/e7be16f9b722fcc7201a1887fabec30e60ca2c78) | ②③が失敗 | 所持済み・縦で失敗 |
| 提出版 [c20fd3d6](https://github.com/aknkakykhk-maker/monhero/commit/c20fd3d62932f45585b0227096bdccbe536073cb) | ②③が失敗 | 所持済み・縦で失敗 |
| [#10232](https://github.com/aknkakykhk-maker/monhero/pull/10232) 取り込み後 [c2bcc4e0](https://github.com/aknkakykhk-maker/monhero/commit/c2bcc4e038ea4261a3ffbfcfbbf4b72c662613ec) | ②③が失敗 | 合格 |

- [吹き出しの検査](https://github.com/aknkakykhk-maker/monhero/blob/c20fd3d62932f45585b0227096bdccbe536073cb/tools/market/market-bubble-collapse-check.js#L55-L90)は、たたんだ後に以前の小さな札を探します。[#9671](https://github.com/aknkakykhk-maker/monhero/pull/9671) 以降は、[所持ビートPの行の「開く」](https://github.com/aknkakykhk-maker/monhero/blob/c20fd3d62932f45585b0227096bdccbe536073cb/monster-hero/src/parts/55-screen-breeder-market.jsx#L320-L335)を使う形です。3版とも縦390・320、横844で折りたたみ、再読み込み、開き直しを行い、交換所をたたんだ印が外れるところまで確認しました。
- [試し聴きの検査](https://github.com/aknkakykhk-maker/monhero/blob/c20fd3d62932f45585b0227096bdccbe536073cb/tools/mode/rhythm-song-shop-check.js#L180-L192)は押して1,200ミリ秒後に開始の記録を見ます。初回は未所持の縦画面、単独実行では表のとおりです。別に3版で未所持の3サイズと所持済みの縦390を試し、表示が「とめる」に替わるまで750〜1,389ミリ秒、12回中5回が1,200ミリ秒を超えました。表示と実際の音の開始時刻の差は未確認です。

検査の時間や判定は変更せず、元の失敗を残しました。公開用PRの作成やフロリエルの受け取りの作業には入っていません。別件の検査の記録として共有します。
