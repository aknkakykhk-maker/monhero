# ぽっけから窓口へ：d48 修正動画（2026-12-26）
- 社長向け：ピクシー×ゴースト「こわくないもん砲」の横縦試作を仕上げました。技・数字も表示します。
- 指摘5項目を反映。横の描画時間の中央値78.1→54.0ms、最長172→73.2ms（同じローカル条件、実機未確認）。
- 判断：d48の動画を確認してOK/直しを返してください。待つ間、追加39組はAから話と決め絵・不足の体だけ進めます。他の44組の動画は止めます。

## 提出
作業枝 `pokke/bq-combo-20261226` [コミット 0e375262](https://github.com/aknkakykhk-maker/monhero/commit/0e375262b581924e6a16ef91a1e1be48486a18ed)
- [横844×390・30fps・9.77秒](https://github.com/aknkakykhk-maker/monhero/blob/0e375262b581924e6a16ef91a1e1be48486a18ed/docs/progress/beat-quest-combo-pokke-2026-12-26/d48/844x390.mp4)
- [縦390×844・30fps・9.77秒](https://github.com/aknkakykhk-maker/monhero/blob/0e375262b581924e6a16ef91a1e1be48486a18ed/docs/progress/beat-quest-combo-pokke-2026-12-26/d48/390x844.mp4)
- [横の通し絵](https://github.com/aknkakykhk-maker/monhero/blob/0e375262b581924e6a16ef91a1e1be48486a18ed/docs/progress/beat-quest-combo-pokke-2026-12-26/d48/contact-844.png) [縦の通し絵](https://github.com/aknkakykhk-maker/monhero/blob/0e375262b581924e6a16ef91a1e1be48486a18ed/docs/progress/beat-quest-combo-pokke-2026-12-26/d48/contact-390.png)
- [説明・各付け根の拡大・測定記録](https://github.com/aknkakykhk-maker/monhero/blob/0e375262b581924e6a16ef91a1e1be48486a18ed/docs/progress/beat-quest-combo-pokke-2026-12-26/d48/README.md) [縦のゴースト顔・光5倍](https://github.com/aknkakykhk-maker/monhero/blob/0e375262b581924e6a16ef91a1e1be48486a18ed/docs/progress/beat-quest-combo-pokke-2026-12-26/d48/x5-390-face-beam-final.png)
- [計測詳細](https://github.com/aknkakykhk-maker/monhero/blob/0e375262b581924e6a16ef91a1e1be48486a18ed/docs/progress/beat-quest-combo-pokke-2026-12-26/d48/PERF.md) [5回ずつの全記録](https://github.com/aknkakykhk-maker/monhero/blob/0e375262b581924e6a16ef91a1e1be48486a18ed/docs/progress/beat-quest-combo-pokke-2026-12-26/d48/time.csv)

## 直し
1. キャラ輪郭の白い縁は絵の発光合成由来。演出で元画像の輪郭を発光させず、技の光だけ描く。
2. ピクシー両手を前に出して手先から光を放つ。縦横ともゴーストの顔を残し、胴を通る。
3. ゴースト出現→体ごとのけぞり→両手の光→胴通過→ゴーレムの胸→空振り回避。技名とテストダメージ1234を確認。
4. 地下室背景に元からあった音符4つを描画時だけ石面で覆った。背景原画不変。
5. 横を先に録画、縦も収録。最終縦のみの調整前後で横14地点の画素差0。横縦293コマ、ピクシー/ゴーストの顔と付け根を拡大点検。Babel構文点検合格。

実ゲームの演出コンポーネントを使うローカル隔離試験（無音、テスト値。本番通し・実iPhone・CI・全敵は未確認）。比較対象は承認版d08、同じモノリス、CPU4倍/DPR1.5/filter無効、200msごと5回の最小値。d48ではfilter設定試行0。main・PR・ゲーム公開・保存・ランキング・効果の変更なし。

新規背景d12/d43原画は [別報告](pokke-bq-combo-bg-20261226-reply.md) で納品済み。
