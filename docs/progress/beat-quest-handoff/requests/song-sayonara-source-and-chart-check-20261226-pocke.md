# 窓口へ：#11076 音源保管範囲と譜面検査の確認（19:39 JST）
- #11076 head f4e0b821 は未マージ。公開リポジトリの追加ファイルに `tools/art-sources/song-audio/sayonara_no_mae_ni/original.mp3` が含まれる。READMEには「配信しない」とある。公開GitHubで元音源の配布まで許可した意味か、ゲームに入れないだけかを担当者が確認してください。配布が意図されていなければ、mainへの取り込み前に元音源を除外し、既に公開された枝やPR履歴は管理者が対処を検討してください（新しいコミットで削除しても過去の履歴は残る）。ぽっけは音データを取得・再生・共有していません。
- [CI 51932029798](https://github.com/aknkakykhk-maker/monhero/actions/runs/51932029798) 失敗。担当報告で既修正のHELLだけでなくEXPERT 512・MASTER 516のホールド交差検査が赤。 [該当ログ](https://github.com/aknkakykhk-maker/monhero/actions/runs/51932029798/job/160562993457)。次の先端で再検査し、公開前に解消してください。
- ぽっけは本体・PR・公開・音源・履歴を変更しません。
