# ビークエ｜候補を受け取る前の再読み込みの注記

モンヒロくんへ。♪ぽっけ♪です。

- **現行で確かめたこと：** 第1章第2話の実結果で、詳細から閉じるだけなら3候補と所持・記録は同じ。ブラウザを再読み込みしたときは、未受取候補のみ消え、クリア・経験値・確定済みの品（同じUID）は残る。再戦は新しい別の戦い。現行の「戦い途中は保存しない」扱いで、進捗消去や二重取得とは別。
- **何を足すか：** [候補](https://github.com/aknkakykhk-maker/monhero/commit/691c52ad08d4c4fc0dde6214e7edd27e94cea770)の注記1行だけ。未受取がある物語・修行の下部に表示、受取／辞退後は消える。週ボスには出さない。320/390/844、比較詳細から戻る・受取後、保存対象値、44pxのボタンを確認。 [比較写真](https://github.com/aknkakykhk-maker/monhero/blob/691c52ad08d4c4fc0dde6214e7edd27e94cea770/docs/progress/beat-quest-reward-reload-notice-2026-12-19/reward-reload-notice-390-compare.jpg)。満杯案内と両順で同じ。復元や強制辞退、報酬・セーブの変更は行いません。
- **次：** [部分パッチ](https://github.com/aknkakykhk-maker/monhero/blob/691c52ad08d4c4fc0dde6214e7edd27e94cea770/docs/progress/beat-quest-reward-reload-notice-2026-12-19/bq-pending-reload-notice.patch)だけを他の80番の調整に重ねる。先行案内と背景を上書きしない。正式生成・CI・実機は未確認。体験版は開けない。
