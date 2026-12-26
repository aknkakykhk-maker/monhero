# 起動時に読み解く量を減らす調査（2026年12月26日）

基準は調査開始時の main [95475dbf](https://github.com/aknkakykhk-maker/monhero/commit/95475dbfc193cbfd3c9c00803d47f790e8460f3e)。手元で比較する。2枝ともPR・取り込み・公開の対象外。

## 先行調査から引き継ぐこと

- [軽量化調査](https://github.com/aknkakykhk-maker/monhero/blob/d1df0a1edb359558309baf05b97b7c53a89e0b29/docs/progress/codex-light-2026-12-26/README.md) で長かった本体の評価を対象にする。以前の圧縮なし・キャッシュなしの転送回数や時間を今回の基準値に使わない。ローカルで gzip と10分間のキャッシュを有効にし、Playwright の route は使わず、サーバー側で本体の要求を数える。
- [切り出し試験](https://github.com/aknkakykhk-maker/monhero/blob/a8220dba299dce714c65d276032c2cf3143a22b2/docs/progress/codex-refactor-trial-2026-12-26/README.md) では連結後の実行本文が同じだった。配信される JS でサイズを比べる。前後を交互に測り、組内の順も入れ替える。
- ホームに出す入口と別画面で使う処理を分ける。例えば事件簿は、ホームの看板、読んだ記録、人物調書、再開、イベントからの入口がある。保存内容を読む時点までに必ず元と同じ台本が必要になる。
- 39-beat-quest で始まる部品は候補外。保存仕様、絵、音、既存検査の変更は対象外。iPhone 実機は未確認。
