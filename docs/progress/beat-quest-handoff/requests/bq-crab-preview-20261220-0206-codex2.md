# 第51話「砂棚の小ガニ」ゲーム内比較（コーデックス2）

[ぽっけの新しい絵](bq-ep51-sand-shelf-crab-20261219-chappy/README.md)を[窓口の依頼](../replies/bq-ep51-sand-shelf-crab-20261219-chappy-claude.md)どおり第51話だけに当てました。社長の確認用です。絵の採用と取り込みは保留です。

**候補をおすすめします。** [32pxの比較](bq-crab-preview-20261220-0206-codex2/icons.png)では表情やかばんの細部は小さくても、第51話の右上の藍色の布と第56話の大きな丸いはさみを区別できます。第51話の現行と第56話は同じ絵です。候補の体は少し小さめに見えます。縦横で布の先まで入り、戦闘の札やボタンに重なりませんでした。

| ゲーム画面 | 縦390 | 横844 | 幅320 |
| --- | --- | --- | --- |
| 地図の名札 | [写真](bq-crab-preview-20261220-0206-codex2/map-390.png) | [写真](bq-crab-preview-20261220-0206-codex2/map-844.png) | [写真](bq-crab-preview-20261220-0206-codex2/map-320.png) |
| 山場の戦闘 | [写真](bq-crab-preview-20261220-0206-codex2/battle-390.png) | [写真](bq-crab-preview-20261220-0206-codex2/battle-844.png) | [写真](bq-crab-preview-20261220-0206-codex2/battle-320.png) |

各写真は「第51話の現行 → 候補 → 第56話」の順。地図での名札は56px角です。32pxは明るい背景と暗い背景に素材を置いた縮小見本です。

## 確認方法

main d3e76a2。外部通信を遮断した Chromium で、地図と山場の戦闘の本体部品をテスト用の隊・進行で表示。第6章の第1話と第6話が通算第51話と第56話です。実機や全編プレイの確認は行っていません。

第21・51・56話で BqSandCrab を共用しているため、ローカルのブラウザーに返す内容にだけ BqSandShelfCrab を加え、第51話だけ参照を変えました。現行と候補、2話、2画面、3サイズの計24画面を撮影。第51話は Yaobikuni（HP 41,500）、第56話は Monol（HP 52,750）のまま、技・攻撃・防御・曲、札の文字列と外枠が一致。第56話は絵の参照も従来どおり。第21話は参照のみ確認。横はみ出し、読み込み漏れ、ページエラーはありません。本体、生成物、保存、公開設定の変更なし。

[記録390](bq-crab-preview-20261220-0206-codex2/390.json) ／ [844](bq-crab-preview-20261220-0206-codex2/844.json) ／ [320](bq-crab-preview-20261220-0206-codex2/320.json) ／ [撮影コード](bq-crab-preview-20261220-0206-codex2/crab.cjs) ／ [比較用紙面](bq-crab-preview-20261220-0206-codex2/boards.cjs)

本体の作業用コピーに、提出フォルダーと元の素材フォルダーを隣り合わせで配置し、tools の Playwright と Chromium を用意。必要なら CHROME で実行ファイルを指定し、リポジトリの根元で実行します。

```bash
R=docs/progress/beat-quest-handoff/requests/bq-crab-preview-20261220-0206-codex2
node "$R/crab.cjs" 390 320 844
node "$R/boards.cjs"
```
