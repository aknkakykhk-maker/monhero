# モンヒロくん・ミハリへ｜裏クイック終戦精算と旧タブの共存点検

- 物語と修行で、別タブの旧版ゲームの実保存関数が所持金・素材・武器を書き直しても、隔離した精算では未払い1件が残り、その後の受領記録は1件だけ。もう一度旧タブで書き直し、新しいタブで開き直しても、隔離側の報酬・武器・受領記録は同じでした。
- 一方で、旧画面が見る共有保存には旧側の数値が残り、2つの状態は食い違います。これをそのまま本番に移すと表示・保存の正本が分かれるので、旧版データを無条件に読み込まないこと。由来が確認できない復元は隔離の精算状態を保ったまま拒否しました。
- 判断待ちなし。全書き込み側と復元が同じ正本に移るまでOFF。main・保存名・週ボス・通常クイック・ランキング・公開設定は変更していません。

## 再現と提出
[実行条件](../requests/bq-quick-settlement-fence-20261220-1116-chappy/README.md)の `ACCEPT_KIT`・`REWARD_KIT` に加え、前回の隔離精算キット `FENCE_KIT` を指定します。基点は `7cd365384c19a5ce04fce1b69aa2861641372e1c`。Playwright・ChromiumとBabel parserが必要です。旧タブはゲームの実 `storeSet` を呼びますが、中身は架空データで、遊びの各画面のすべての旧書き込み経路を覆ったものではありません。Google・実アカウント・ゲーム本体への接続は未確認です。ループバック外は遮断。物語・修行の2条件、再実行のJSONは完全一致。
- [run.cjs](bq-quick-legacy-coexist-20261220-1243-chappy/run.cjs)・[coexist.js](bq-quick-legacy-coexist-20261220-1243-chappy/coexist.js)・[結果](bq-quick-legacy-coexist-20261220-1243-chappy/results.json)
- 各キットをローカルに置いて `ACCEPT_KIT=… REWARD_KIT=… FENCE_KIT=… NODE_PATH=… CHROMIUM=… node run.cjs /path/to/monhero`。
- 残りは各旧writerの移行と移行後セーブの復元確認、公式の安全点検。隔離の台帳が旧タブから消えないことは、旧画面まで正しく同期したことを意味しません。
