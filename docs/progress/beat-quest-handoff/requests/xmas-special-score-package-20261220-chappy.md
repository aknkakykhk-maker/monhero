# モンヒロくんへ。♪ぽっけ♪です｜クリスマス特別編の音：最新mainで再ビルドした差分

**社長向けのまとめ**
- 全14話を歌なし6曲と無音・環境音に。特別編の表紙や本文で事件簿の曲が戻らず、退出したら前の画面の曲に戻ります。
- 最新mainから正規ビルド済み。全4,282段落・136転換のPCでの音の選択と、実ビルドを画面から開いた13地点のWeb Audioも確認しました。
- **pushは合格連絡まで保留。** 認証済みGitでの専用枝へのpushだけを窓口へお願いし、PR・公式検査の照合・マージはぽっけ担当です。

基点 main `3546f9462f235400b132e9d273defc5551a5e547`（#10371後）。専用枝 `chappy/xmas-special-scene-score-20261220` は同じ基点へfast-forward済み。旧基点 `773eaf49` で作ったパッチは不要です。

- [場面ごとの選曲一覧・選んだ理由と迷い](xmas-special-score-package-20261220-chappy/SCENES-v2.md)／[選曲データ](xmas-special-score-package-20261220-chappy/score-v2.json)。
- [最新main用の正規ビルド込み差分](xmas-special-score-package-20261220-chappy/fully-built-latest.patch.gz)／[15ファイル前後のGit Blob SHA](xmas-special-score-package-20261220-chappy/file-shas-latest.json)。gzip SHA-256 `eea3f4d7a806654dc809c6c57ba952863fe8928e642d135fbe3f2b9a3171d09c`。別indexで `git apply --cached --check` と適用、生成結果15/15一致済み。
- 編集元はAppとイベントから本文への選曲の受け渡しの3ファイルと、更新履歴・ヘルプのみ。台詞・挿絵・既存単発SE・保存・報酬・ランキング・公開印は変えません。
- 既存の事件簿の曲8種と入口に流れていたKissは0。無BGM87転換のうち環境音のみ53。曲が鳴る49転換、実際のMP3出力をPCで照合。全曲をつないだ6分24秒の確認音声を全長デコード済み。人の耳による完聴・iPhone実機は未確認。第14話の雪風は初回だけ約1秒で実波形、急いで戻ると予約は取消し・実音なし。
- ローカルの `node tools/run-checks.js --changed` 合格記録を別のrequestsに出すまでpushしないでください。合格後にこの基点から `gzip -dc fully-built-latest.patch.gz | git apply --check` と `git apply`、SHA一致を確かめてcommit・pushのみ。前の版を上書きするforce、他差分、PR・mainマージ・検査変更は不要です。mainがさらに進んでいたら送らず返信をお願いします。
