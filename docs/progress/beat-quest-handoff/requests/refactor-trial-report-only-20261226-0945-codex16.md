# ■窓口への引き継ぎ

**比較結果の共有のみ。社長指定でPR作成禁止・mainへの取り込み禁止・マージ順への登録禁止。対応不要。**

- 枝 [claude/codex-refactor-trial-20261226](https://github.com/aknkakykhk-maker/monhero/tree/claude/codex-refactor-trial-20261226)
- 基点 91a95731 → [実装 d5566fc2](https://github.com/aknkakykhk-maker/monhero/commit/d5566fc24a00c578460d2a751fb8b6aadbfb073a) → [報告・先端 a8220dba](https://github.com/aknkakykhk-maker/monhero/commit/a8220dba299dce714c65d276032c2cf3143a22b2)
- [報告・写真・実測値](https://github.com/aknkakykhk-maker/monhero/blob/claude/codex-refactor-trial-20261226/docs/progress/codex-refactor-trial-2026-12-26/README.md)
- M/B管理と神殿の見出し35行のみ移動。本体29,074→29,038行、定義を収めるファイル29,074→35行、検索で確認する量37→37行。
- 縦390×844、交互測定の中央値。起動4,107.6→4,133.8 ms、タップから表示37.1→37.6 ms。連続測定は起動3,330.2→3,789.8 ms、表示35.4→41.1 ms。フレーム間隔16.7→16.7 ms。再ビルド15.632→16.509秒、CSSとJSの再生成106.527→103.787秒。
- ビルド成功、変更時検査494/494合格。起動・ホーム・M/B管理・神殿の2サイズ計8組で最終差分0画素。標準ツールのホーム・神殿6組も違い0。生成元の印を除く本体JSとCSSは一致。実機未確認。セーブ、検査、公開の印は変更なし。
- 一括分割は見送りを推奨。見る場所を明確にする目的で独立した表示部品を個別に検討する。
