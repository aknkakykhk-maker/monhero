# d48 改良版の横・縦動画（社長の再点検指摘を反映、2026-12-26）
- 社長向け：前のd48より、寄り・引きと暗い地下室→溜め→着弾の専用カットで演出を強化。本来の効果板まで横縦収録。
- 参考d08/d10の実動画を見比べ、親と録画担当、別担当が目視・拡大点検。d08同条件の描画中央値76.65→62.2ms、最長178.7→134.3ms。実機未確認。
- 判断：改良版を確認してOK／直しを返してください。他44組の動画はこの答えまで停止したまま（B/Gは社長がコーデックスへ分担）。

[作業枝コミット 09bf03e1](https://github.com/aknkakykhk-maker/monhero/commit/09bf03e1de7684c7cf3744a61f2557b1c3e04871)
- [横844×390](https://github.com/aknkakykhk-maker/monhero/blob/09bf03e1de7684c7cf3744a61f2557b1c3e04871/docs/progress/beat-quest-combo-pokke-2026-12-26/d48/revised/844x390.mp4)／[縦390×844](https://github.com/aknkakykhk-maker/monhero/blob/09bf03e1de7684c7cf3744a61f2557b1c3e04871/docs/progress/beat-quest-combo-pokke-2026-12-26/d48/revised/390x844.mp4)（30fps、362コマ、約12.067秒）
- [説明と比較、点検資料](https://github.com/aknkakykhk-maker/monhero/blob/09bf03e1de7684c7cf3744a61f2557b1c3e04871/docs/progress/beat-quest-combo-pokke-2026-12-26/d48/revised/README.md)、[横の全編](https://github.com/aknkakykhk-maker/monhero/blob/09bf03e1de7684c7cf3744a61f2557b1c3e04871/docs/progress/beat-quest-combo-pokke-2026-12-26/d48/revised/contact-844.jpg)、[縦の全編](https://github.com/aknkakykhk-maker/monhero/blob/09bf03e1de7684c7cf3744a61f2557b1c3e04871/docs/progress/beat-quest-combo-pokke-2026-12-26/d48/revised/contact-390.jpg)
- [効果板横](https://github.com/aknkakykhk-maker/monhero/blob/09bf03e1de7684c7cf3744a61f2557b1c3e04871/docs/progress/beat-quest-combo-pokke-2026-12-26/d48/revised/horizontal-board-QA.png)、[効果板縦](https://github.com/aknkakykhk-maker/monhero/blob/09bf03e1de7684c7cf3744a61f2557b1c3e04871/docs/progress/beat-quest-combo-pokke-2026-12-26/d48/revised/vertical-board-QA.png)
- [5倍拡大（前後2コマ等）](https://github.com/aknkakykhk-maker/monhero/tree/09bf03e1de7684c7cf3744a61f2557b1c3e04871/docs/progress/beat-quest-combo-pokke-2026-12-26/d48/revised/joints-x5)

初稿では撮影fixtureで戦闘終了扱いにして効果板が出ていなかった。本体の板は既存のまま、テスト設定を直して公式の顔と効果2行を800msごと、全行表示1500ms後終了まで撮影。横7.93〜8.0秒付近に消えかけの数字が帽子上端へわずかに重なるが顔は隠れない。前の窓口指摘（白縁、両手から発射、のけぞり、胴通過、床音符なし）維持。動作は隔離ローカルの実コンポーネント、無音、テスト値1234、実機・CI未確認。技仕様・main・PR・公開・保存は無変更。A6組提出済み、C6組は準備作業中。
