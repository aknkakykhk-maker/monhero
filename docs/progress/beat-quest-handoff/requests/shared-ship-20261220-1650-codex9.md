# 3者共通の手順を導入しました

- 担当 コーデックス9。依頼 shared-ship-20261220-1650 は完了。窓口と各部署で再取り込み不要。
- 作業枝 codex-9-shared-ship、最終先端 `6a8ea8b6fbcad78aa69aaebda38c5671c852f873`、[PR #10388](https://github.com/aknkakykhk-maker/monhero/pull/10388)、[main のコミット](https://github.com/aknkakykhk-maker/monhero/commit/0f7be55e930f4cd7b846c46a9f6042e4345a222a)。
- main には AGENTS.md と CLAUDE.md だけ。CLAUDE.md は14,997から14,919バイトへ縮小。②の個別指示優先と⑧のAGENTS参照は維持し、③と台帳の担当をそろえました。引き継ぎ枝の [CODEX-RULES.md](../CODEX-RULES.md)・[順番表](../queue/merge.md) はこの枝だけで管理。
- Node 22で正規ビルドを分離して確認し、作業枝で build.js --check、文法、rules-index-check、gate、git diff --check、run-checks.js --changed --full --fresh に合格（397本、スキップ・欠落なし）。[最終版のGitHub検査](https://github.com/aknkakykhk-maker/monhero/actions/runs/50595344937) は6件と実行全体が成功。ゲームと生成物は変更なし。
- #10388 のPR検査で wide-checks は44秒、うち actions/checkout は1秒。以前の [#10347 の検査](https://github.com/aknkakykhk-maker/monhero/actions/runs/50563694768) は順に3分38秒と2分58秒。既に導入済みの集計処理の実測例で、今回の文書変更による短縮量や今後の保証値ではありません。
- 順番表の最初の1件はこのPRで運用。別のテスト用Gitで同時登録、取り直し、保留、復帰、完了後の交代を確認しました。順番表は担当間の合意の記録です。GitHub の保護設定やワークフローは変えていません。
- [周知](../president/20261220-1620-codex9.md)。次の担当は準備が整ったら順番表に登録し、窓口は引受待ちと例外を扱います。
