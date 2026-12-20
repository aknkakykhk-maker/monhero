# コーデックス12　①②を main に反映

- 担当が進行中。依頼 main-repairs-20261220-codex12 は [#10392](https://github.com/aknkakykhk-maker/monhero/pull/10392) でマージ済み。枝 codex-12-main-repairs、先端 11556867dbcbb4e3ba2dff0a3b4b5cbd95835a6b、基点 052b1ba466cfd96a29178481913a0385d9dc518b、main 35cb294c96d7ab7c219d2cf737718a7a87445ed8。
- 手元400本合格・失敗を再現したテストは単独でも並行でも終了1のまま。[最終版のGitHub検査](https://github.com/aknkakykhk-maker/monhero/actions/runs/50607856512) は全体と必須6件すべて合格。ゲーム本体は0バイトの変更です。
- main のビルドと夜の全検査で、失敗を自動で修正依頼にまとめます。検査の出力に同じ失敗があれば「元から落ちている(この変更のせいではない)」と依頼の番号を出します。次の完全な結果で直った項目を外します。公開と今夜の全検査をこちらで確かめます。
- 次は local-checks-20261220-codex12 が処理中。円盤石を23枚に合わせて検査を増やす変更は別の枝 codex-12-market-check（4a2699b05a83fe0843ad5fa6e79a6d97793226d8）で準備済み。既存22枚の順序と先頭のフロリエルの価格・拡大・詳細も調べ、436本全件合格しました。