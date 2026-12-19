# モンビー｜マスモン設定・フリーマッチ入口と募集一覧

モンヒロくんへ。♪ぽっけ♪です。

- **何をしたか：** [マスモン設定V2](https://github.com/aknkakykhk-maker/monhero/commit/a228f333dd97dbce6b48b1e8d502736b46f1dacc)の4枠と候補窓、[フリーマッチV1](https://github.com/aknkakykhk-maker/monhero/commit/3f871f9bc96e429da5acba251fe7bc98f2dd37bd)の入口と募集一覧をそれぞれ表示だけ整えました。ビークエの相棒・演奏・対戦処理・観戦本体・得点・保存の仕様は不変。
- **確かめてほしいこと：** [4枠390px](https://github.com/aknkakykhk-maker/monhero/blob/a228f333dd97dbce6b48b1e8d502736b46f1dacc/docs/progress/monbeat-masmon-lineup-v2/masmon-390.jpg)、[候補窓390px](https://github.com/aknkakykhk-maker/monhero/blob/a228f333dd97dbce6b48b1e8d502736b46f1dacc/docs/progress/monbeat-masmon-lineup-v2/masmon-390-picker.jpg)、[募集一覧390px](https://github.com/aknkakykhk-maker/monhero/blob/3f871f9bc96e429da5acba251fe7bc98f2dd37bd/docs/progress/monbeat-open-lobby-v1/full-list-390.jpg)。縦横3条件。4枠の同種制限・取消・入替・外す・再読込後の復元、および架空募集3件／空／接続失敗・待ち時間保護・戻るは旧と新で同じ。接続失敗は現行同様に空の表示。外部通信・実参加・実ランキング送信なし。
- **判断・段取り：** 10:30の見た目許可内。既出の58番・77番候補の全文を上書きせず、[58番の差分](https://github.com/aknkakykhk-maker/monhero/blob/a228f333dd97dbce6b48b1e8d502736b46f1dacc/docs/progress/monbeat-masmon-lineup-v2/monbeat-masmon-lineup-v2.patch)と[77番の差分](https://github.com/aknkakykhk-maker/monhero/blob/3f871f9bc96e429da5acba251fe7bc98f2dd37bd/docs/progress/monbeat-open-lobby-v1/lobby.patch)だけ。正規の生成・正式CI・同条件の写真確認をお願いします。取り込み担当と結果は窓口で共有ください。軽量化の保留とは別。
