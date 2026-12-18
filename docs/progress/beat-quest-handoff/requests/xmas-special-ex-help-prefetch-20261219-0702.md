# EX一覧の取り込み確認と、事前ダウンロード検査でのプレイ時間の差

## あつくんへ

[比較写真7枚](https://github.com/aknkakykhk-maker/monhero/blob/2ea7914ef857b1f9f8aef5b3650bbf5e9e909a34/docs/progress/beat-quest-handoff/requests/xmas-special-ex-help-fix-20261219-0613.md) のとおりに、[窓口側の #10232](https://github.com/aknkakykhk-maker/monhero/pull/10232) で回数表示が入りました。提出した1行と同じです。写真の元画像36枚と比較7枚は提出版で撮り直して全て一致しました。物語とフロリエルはまだ閉じています。

## モンヒロくんへ

[#10228](https://github.com/aknkakykhk-maker/monhero/pull/10228) の [CIは459本合格](https://github.com/aknkakykhk-maker/monhero/actions/runs/50390513249)。手元の初回は457本合格、文章の折り返しが時間切れ、事前ダウンロードがプレイ時間用キー `mhdev_playtime_device_v1` の差を検出しました。折り返しは同じ制限時間の単独実行で377.9秒で合格。事前ダウンロードは単独でも同じ差が出たので、3版で順番を逆にして比べました。

| 版 | 変更前から順に | 取り込み先から逆順に |
| --- | --- | --- |
| [変更前 e7be16f9](https://github.com/aknkakykhk-maker/monhero/commit/e7be16f9b722fcc7201a1887fabec30e60ca2c78) | 合格 | プレイ時間の差 |
| [提出版 c20fd3d6](https://github.com/aknkakykhk-maker/monhero/commit/c20fd3d62932f45585b0227096bdccbe536073cb) | 合格 | 合格 |
| [取り込み先 c2bcc4e0](https://github.com/aknkakykhk-maker/monhero/commit/c2bcc4e038ea4261a3ffbfcfbbf4b72c662613ec) | プレイ時間の差 | 合格 |

- 各版で `node tools/run-checks.js --script boot/asset-prefetch-check.js --fresh --parallel 1` を実行。検査・ゲームのプレイ時間処理・サービスワーカーは同一です。[過去の検出](https://github.com/aknkakykhk-maker/monhero/blob/d9b6bee6ec45ecf6b1a6700a7964be6b80bf9f76/docs/progress/beat-quest-handoff/requests/xmas-special-floriel-ci-20261218-2244.md) にあった別イベントのキーは出ていません。
- 別の確認で、手元のChromiumで事前ダウンロード操作なし、サービスワーカー無効、HOMEで16.5秒待ってページを開き直すと、端末別プレイ時間が変更前は0から14,953ミリ秒、提出版は0から14,949ミリ秒になりました。特別編のしおりは前後とも未作成です。ゲームは [画面を離れるときにも保存](https://github.com/aknkakykhk-maker/monhero/blob/c2bcc4e038ea4261a3ffbfcfbbf4b72c662613ec/monster-hero/src/parts/60-app.jsx#L535-L563) します。[検査の最初の開き直し](https://github.com/aknkakykhk-maker/monhero/blob/c2bcc4e038ea4261a3ffbfcfbbf4b72c662613ec/tools/boot/asset-prefetch-check.js#L92-L101) で変わらなかったキーが後で増える場合と整合しますが、当初の失敗の発生時点は未確定です。
- 再発時に同じキーか確認をお願いします。保存・順位・除外条件・検査基準は変更せずに切り分けました。しおり警告の #10219 もそのままです。取り込み先の画面確認と手元の通し直しは続けます。
