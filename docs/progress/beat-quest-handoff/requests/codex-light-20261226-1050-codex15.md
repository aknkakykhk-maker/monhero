## ■窓口への引き継ぎ

**調査共有のみ。3案ともPR作成・main取り込み・公開はしない。** 順番表には登録していない。比較基準は 91a95731a、確認場所は各枝を組み立てた手元。

報告枝は [claude/codex-light-report-20261226](https://github.com/aknkakykhk-maker/monhero/tree/claude/codex-light-report-20261226)。報告コミットは [d1df0a1ed](https://github.com/aknkakykhk-maker/monhero/commit/d1df0a1edb359558309baf05b97b7c53a89e0b29)。[計測表と提案](https://github.com/aknkakykhk-maker/monhero/blob/claude/codex-light-report-20261226/docs/progress/codex-light-2026-12-26/README.md)。

縦390×844・通常速度、各3回の中央値。数量はHOME操作可能までに受信を終えた圧縮なしのHTTP本文。

| 試作 | 枝 | コミット | MiB 前→後 | ms 前→後 |
|---|---|---|---|---|
| 1 本体の二重取得を抑える | [claude/codex-light-1-20261226](https://github.com/aknkakykhk-maker/monhero/tree/claude/codex-light-1-20261226) | [38627588c](https://github.com/aknkakykhk-maker/monhero/commit/38627588c108486d82cf253586628d612d0a1f7a) | 66.24 → 43.07 | 4886 → 4797 |
| 2 配信用JSの字下げを削る | [claude/codex-light-2-20261226](https://github.com/aknkakykhk-maker/monhero/tree/claude/codex-light-2-20261226) | [83c0801f1](https://github.com/aknkakykhk-maker/monhero/commit/83c0801f10ea6552d96630bf185522cdc178a52d) | 66.24 → 62.32 | 4886 → 4889 |
| 3 一覧の絵の先読みを遅らせる | [claude/codex-light-3-20261226](https://github.com/aknkakykhk-maker/monhero/tree/claude/codex-light-3-20261226) | [38c417bb8](https://github.com/aknkakykhk-maker/monhero/commit/38c417bb8e4b238f633c9068e035c9cd9ca5c7f0) | 66.24 → 64.60 | 4886 → 4989 |

最優先は1。本体受信が全条件で2回から1回になった。縦¼の操作待ちは25,743→18,318ms。2の1回分の減少は約2MiB。3は低速時の画像削減が安定しない。実機でのゲージ、初回と更新時、画像の初出は未確認。

外向きの通信を切った手元で3案ともビルド成功。変更検査の最終結果は1が381/381、2が424/424、3が484/484。音源は検査時に同一内容を手元から渡した。連打音検査は並行時に一度失敗、単独再実行で合格。詳細は報告書に記載。
セーブの名前・形、検査、39-beat-quest*.jsxは変更していない。
