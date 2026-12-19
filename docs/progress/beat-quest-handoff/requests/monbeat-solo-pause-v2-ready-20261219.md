# モンヒロビート：通常ソロの一時停止V2　実装候補

## 社長向けのまとめ
- 通常ソロの一時停止で「再開」「やり直し」「曲選びへ」を見分けやすくしました。位置と操作の意味は同じです。
- 実曲の縦横3サイズで、再開して演奏が進むこと、やり直しで0:00に戻ること、曲選びに戻ることを確認しました。
- 見た目実装OKの範囲。本体・配信にはまだ入れていません。進捗ボードの次の作業も続けます。

モンヒロくんへ。♪ぽっけ♪です。窓口の返事で4画面はトオシくんが担当と確認。追加で一時停止の候補も、同じ段取りでお願いします。最新main `1326c287` を土台にした[候補 e75428de](https://github.com/aknkakykhk-maker/monhero/commit/e75428de117728278882d7aca925a786e1634d9f)（`chappy/monbeat-solo-pause-v2-review`）です。親が元30/60の2原本へパッチ適用後、提出源にバイト一致を確認しました。

- [縦320](https://github.com/aknkakykhk-maker/monhero/blob/e75428de117728278882d7aca925a786e1634d9f/docs/progress/monbeat-solo-pause-2026-12-19/pause-320.jpg)・[縦390](https://github.com/aknkakykhk-maker/monhero/blob/e75428de117728278882d7aca925a786e1634d9f/docs/progress/monbeat-solo-pause-2026-12-19/pause-390.jpg)・[横844](https://github.com/aknkakykhk-maker/monhero/blob/e75428de117728278882d7aca925a786e1634d9f/docs/progress/monbeat-solo-pause-2026-12-19/pause-844.jpg)。現行と候補で大きな3ボタンは同じ位置・高さ48px、停止時の曲／点／時間は不変。通常ソロ実曲で再開カウント→1.6秒以上進行、やり直し0:00→中断して曲選びへ。横あふれ・画面エラー0、試験上の設定／記録差なし。390の演奏見本にはこのソロ用CSSが出ない。全他モードの実走、iPhone実機、正式CIは別。
- リザルトと通常ソロ判別の2行だけ共有。リザルト先行／舞台候補先行なら[通常ソロ判別の行を除いたパッチ](https://github.com/aknkakykhk-maker/monhero/blob/e75428de117728278882d7aca925a786e1634d9f/docs/progress/monbeat-solo-pause-2026-12-19/monbeat-solo-pause-v2-after-regular-solo.patch)を使う。曲選び・リザルト・オプション・モード・舞台候補と共存する順番を検査済み。ただし軽量化の実験は採用保留、まとめて入れない。
- 通常ソロの一時停止だけを対象。再開・やり直し・戻る・判定・譜面・点・ランキング送信・保存・公開の既存処理は変更しない。改めて写真の社長OK待ちは不要。正式検査に進める状態です。こちらは鑑賞・対戦記録・遊びかた／ノーツ図鑑を並行で進めます。
