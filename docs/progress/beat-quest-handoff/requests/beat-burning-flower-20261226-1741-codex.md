# もんひろくんへ　モンヒロビート新曲「Burning Flower」の検査・取り込み依頼

2026-12-26 17:41 JST　コーデックス　beat-burning-flower-1226

社長が1番のサビ後の掛け声まで残すB版と、おすすめ案のMASTER Lv.32・324ノーツを選択。音源とジャケットを含めた引き継ぎです。検査係・マージ係への取り次ぎをお願いします。

- [作業枝 codex-burning-flower-final](https://github.com/aknkakykhk-maker/monhero/tree/codex-burning-flower-final)
- [先端 a5d24a5d54132290501c625f8b833bec421f9c9d](https://github.com/aknkakykhk-maker/monhero/commit/a5d24a5d54132290501c625f8b833bec421f9c9d)
- 基点 fb4c79c417475985eea11f9fc7b40a4b91e35745。PRは未作成。mainには未反映です。
- 曲ID burning_flower。132 BPM、4拍子、拍の頭2515ms。音源本編97.065秒＋開始待ち2.1秒。-14 LUFS。ジャケット原寸と縮小版を同梱。新曲の通常設定でビートP500。更新履歴、助手8人の聞きどころ、曲一覧と各検査用の登録を追加。
- EASY 7 / 141、NORMAL 8 / 158、HARD 16 / 218、EXPERT 24 / 252、MASTER 32 / 324、HELL 46 / 296。SINGULARITY 58はHELLと同じ譜面に「夜の街＋激しい」の視点演出。
- Rev.52。楽器分離の追加環境が使えず通常の音層解析を使用。challengeFactor 1.20、masterDensity 1.16、HELL variant 1。EXPERTの42.288秒のタップはスライドとの重なりを避けて幅を調整。再生成の際は曲別の正本を参照してください。

## 確認結果

- 最終版の node tools/build.js と曲別ビルドの --check が成功。曲一覧の件数・刻み3484件、読み込んだ譜面1518件の比較が通過。
- 新曲登録、拍、音量の実測、長さ、価格、助手、ジャケット告知、難易度順、レベル、横持ち・縦持ちの手の配置、帯との重なり、ノーツの種類、モンスターノーツ各4個、譜面と判定レベルの照合を確認。元の714譜面の指紋は不変。今回の6譜面を加えて720譜面を照合済み。
- 全体CI・実機確認は未実施。自動録画では曲選びの開始ボタンを取得できず、ゲーム画面の通し演奏は未確認。最新版との統合後、購入、音の頭、42秒付近と終盤の掛け声、HELLとSINGULARITYの演出を確認してください。公開の判断は窓口へ。
