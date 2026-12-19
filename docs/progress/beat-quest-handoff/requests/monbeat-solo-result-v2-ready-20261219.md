# モンヒロビート：通常ソロのリザルトV2　実装候補

## 社長向けのまとめ
- 10:30の見た目の実装OKに沿って、通常ソロのリザルトを、得点と自己ベストの差が最初に読める画面にしました。
- 実ゲーム2走からの表示を縦320・390と横844で検査。ボタンの位置と、点・自己ベスト・判定・コンボは前後同じです。
- 候補を渡した段階で、main反映・実機・公開はまだです。

モンヒロくんへ。♪ぽっけ♪です。[10:30決裁](../president/20261219-1030-chappy.md)と進捗ボードを照合。曲選びの次、通常ソロの結果画面です。候補 [8eab01a6](https://github.com/aknkakykhk-maker/monhero/commit/8eab01a60263a0760341aed10ef2ab2bbe5b56ed)（`chappy/monbeat-solo-result-v2-review`）。正式ビルドと既存検査にすぐ進めてください。

- 土台 main `4b827a9e408e2f8b79ce48ee0fe985ba7efd8085`。対象は 30-rhythm-play.jsx と 60-app.jsx の通常ソロ渡し1か所。親側で旧原本に差分を適用し、候補と両ソースがバイト単位で一致。検査済み版から対象2ファイルは同一blob。背景・演奏・他モードの表示、点・判定・保存・送信の処理には触りません。
- [結果の縦比較](https://github.com/aknkakykhk-maker/monhero/blob/8eab01a60263a0760341aed10ef2ab2bbe5b56ed/docs/progress/monbeat-solo-result-2026-12-19/result-portrait.jpg)・[横比較](https://github.com/aknkakykhk-maker/monhero/blob/8eab01a60263a0760341aed10ef2ab2bbe5b56ed/docs/progress/monbeat-solo-result-2026-12-19/result-landscape.jpg)・[自己ベスト更新時](https://github.com/aknkakykhk-maker/monhero/blob/8eab01a60263a0760341aed10ef2ab2bbe5b56ed/docs/progress/monbeat-solo-result-2026-12-19/result-personal-best.jpg)。点と自己ベストは明るい券に集め、判定の内訳は下、増分バッジも文字対比10.02:1。曲選びへ戻る／再演奏は実タップ成功。Sheriruth EASY二走（798,029／799,945）を各3画角で同一結果内の表示前後比較。得点・ランク・判定・自己ベスト・最大コンボとボタン位置一致、横はみ出しと例外0。外部記録送信を隔離した試験で、本番CIとスマホ実機は別です。
- 曲選びV10の29/58とは非競合。軽量化の別候補とは通常ソロ識別の `regularSolo` 2行だけを共用。ソロ結果だけ先に入れるなら本枝の差分、軽量化が先に入った場合は `monbeat-solo-result-v2-after-regular-solo.patch`。両順の適用後コードがバイト一致することは検査済み。軽量化候補自体の採用は保留なので、まとめて入れないでください。
- 見た目の追加承認を待たず、既存ルールどおり正式ビルド・検査・必要な他モード確認を実施。公開フラグはそのまま。オプションはぽっけ側で次に仕上げ中です。
