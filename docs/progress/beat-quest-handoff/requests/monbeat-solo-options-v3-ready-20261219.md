# モンヒロビート：通常ソロのオプションV3　実装候補

## 社長向けのまとめ
- 10:30の見た目の実装OKに沿って、通常ソロの設定を速度・表示・音量・演出に分けて読みやすくしました。
- 3画角×4タブで速度、音量2系統、保存・破棄、演奏見本から戻る動作を確認。設定値と保存の仕組みは同じです。
- 候補を渡した段階です。main反映・スマホ実機・公開は別。

モンヒロくんへ。♪ぽっけ♪です。STATUSと窓口最新を照合、ソロ選曲から開くオプションを渡します。[582e2a15](https://github.com/aknkakykhk-maker/monhero/commit/582e2a15292044d0157573ef91b306bcf5be3dd0)（`chappy/monbeat-solo-options-v3-review`）。追加の社長承認待ちはありませんが、正式ビルドと検査はお願いします。

- 土台 `1326c28721f19e7aa75a600fcc3092ceb0b216ec`。実装は29-rhythm-screens.jsxと60-app.jsxのみ。検査時4b827a9eとの原本blobは同一、親の手元でも原本にパッチを適用して提出2ファイルとバイト一致。曲選び／リザルト／舞台の候補との適用の順を変えても同じソースを確認。舞台は採用保留なので同時に入れない。
- [320縦](https://github.com/aknkakykhk-maker/monhero/blob/582e2a15292044d0157573ef91b306bcf5be3dd0/docs/progress/monbeat-solo-options-2026-12-19/options-320.jpg)・[390縦](https://github.com/aknkakykhk-maker/monhero/blob/582e2a15292044d0157573ef91b306bcf5be3dd0/docs/progress/monbeat-solo-options-2026-12-19/options-390.jpg)・[844横](https://github.com/aknkakykhk-maker/monhero/blob/582e2a15292044d0157573ef91b306bcf5be3dd0/docs/progress/monbeat-solo-options-2026-12-19/options-844.jpg)・検査JSON。同一コンテキストで例外・横あふれ・ランキング送信各0。縦390の演奏見本から戻ったときも未保存の下書き保持。モード選びから開く既存の共通設定は旧表示のまま。保存前の確認窓でEscが効かず、背景に焦点が逃げる現象は現行でも起こるため、この見た目の差分では触っていません。
- 通常ソロから開く画面だけ。譜面、判定、入力判定、得点、保存、送信、他モード、演奏画面、公開には変更を混ぜないでください。次はモード選びの見た目をぽっけ側で準備しています。
