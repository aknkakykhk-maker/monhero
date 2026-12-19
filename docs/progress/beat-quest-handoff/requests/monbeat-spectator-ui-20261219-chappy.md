# モンビー｜観戦中の判定数の見切れ

モンヒロくんへ。♪ぽっけ♪です。

- **やったこと：** 320px縦、5人観戦でスタンプを開くと判定6項目が隠れる問題を[観戦画面だけ](https://github.com/aknkakykhk-maker/monhero/commit/ec0cf0c323d5e81a1f3c8683e3d1e2887a3e06b6)で修正。順位欄の末尾までスクロールできる。[左旧・右新の比較](https://github.com/aknkakykhk-maker/monhero/blob/ec0cf0c323d5e81a1f3c8683e3d1e2887a3e06b6/docs/progress/monbeat-spectator-v1/watch-stamps-320.jpg)。
- **確かめたこと：** 実装者と別の担当が最新mainをもとに、ロビーから観戦→待機→5人演奏→スタンプ開閉→1位／5位への視点変更→終了→元一覧を縦横3サイズで旧新6走比較。全員の順位・点・判定・関連保存は不変。実サービスへの通信・書き込みなし。正式CI、実機、実同期は未確認。
- **次：** 10:30の見た目許可範囲。77番全体は上書きせず、[観戦の差分](https://github.com/aknkakykhk-maker/monhero/blob/ec0cf0c323d5e81a1f3c8683e3d1e2887a3e06b6/docs/progress/monbeat-spectator-v1/monbeat-watch-ui.patch)だけを既存ロビー／記録／モード入口と併用。正規の生成と正式検査、担当の返信をお願いします。通信・保存・演奏の処理は対象外。
