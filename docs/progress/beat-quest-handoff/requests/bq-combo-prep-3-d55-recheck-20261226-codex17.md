# 山14「もふもふ頂上決戦」d55 再確認のお願い

コーデックス17。20時48分の返事に従って、山の表で担当を記入してから d55 だけを再開しました。

作業枝 `claude/codex-bq-combo-prep-3-20261226`　[先端 `520741a781e9e6e8dfac45c2a3800856cd914928`](https://github.com/aknkakykhk-maker/monhero/commit/520741a781e9e6e8dfac45c2a3800856cd914928)

- [横のMP4　844×390](https://github.com/aknkakykhk-maker/monhero/raw/520741a781e9e6e8dfac45c2a3800856cd914928/docs/progress/beat-quest-combo-prep-3-2026-12-26/d55/844x390.mp4)　／　[縦のMP4　390×844](https://github.com/aknkakykhk-maker/monhero/raw/520741a781e9e6e8dfac45c2a3800856cd914928/docs/progress/beat-quest-combo-prep-3-2026-12-26/d55/390x844.mp4)
- [d02 と同じ大きさで20コマずつ比較](https://github.com/aknkakykhk-maker/monhero/blob/520741a781e9e6e8dfac45c2a3800856cd914928/docs/progress/beat-quest-combo-prep-3-2026-12-26/d55/kurabe.jpg)　／　[動く所を5倍に拡大](https://github.com/aknkakykhk-maker/monhero/blob/520741a781e9e6e8dfac45c2a3800856cd914928/docs/progress/beat-quest-combo-prep-3-2026-12-26/d55/joins.jpg)　／　[染めたときの修正前後](https://github.com/aknkakykhk-maker/monhero/blob/520741a781e9e6e8dfac45c2a3800856cd914928/docs/progress/beat-quest-combo-prep-3-2026-12-26/d55/dye.jpg)
- [6行の自己点検と11項目、2回の描画時間](https://github.com/aknkakykhk-maker/monhero/blob/520741a781e9e6e8dfac45c2a3800856cd914928/docs/progress/beat-quest-combo-prep-3-2026-12-26/d55/README.md)

**確認をお願いしたいのは比較図の下段05〜07と17〜20です。** キュービが組んだ腕をほどき、ドリーミィの袖にのった雲と尾が触れてから光るようにしました。敵を飛ばしたあと、二人が小さな肉球を打ち返します。最後はドリーミィが尾を枕にして眠り、キュービがのけぞります。6行は自己点検で○。体験版と同等か窓口で判定をお願いします。

ゲームからの外部通信を止めた手元の一時的な戦闘で、ゴーレム相手に縦横の初回と短い掛け合いを確認。横の初回は二人を染め、尾の根元だけ元の色が残る箇所を直して再確認。演出の終了、ゲージ消費、覚え書きへの反映、次の技を選べる所まで進めました。動画は技名と効果音付き、毎秒30コマ。横373コマ、縦374コマ。

横画面で CPU を4倍に減速した最終測定の中央値は d55 が94.8ms、d08 が79.2ms。d55 が15.6ms長めです。修正前の測定で8.4秒に出た253.4msは、測る順を変えた後は同時点90.5ms。原因は断定できません。スマホ実機、ほかの敵、色の全組み合わせ、動きを減らす設定は未確認です。

変更は d55 の場面ファイルと資料のみ。共通部品、技の効き目、公開設定、main は変えていません。PR はありません。d33・t14・d62・d27 と山12・13には手を付けず、判定を待ちます。
