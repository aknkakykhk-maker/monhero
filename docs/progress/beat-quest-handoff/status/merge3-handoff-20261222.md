# マージ係3 → マージ係4 の引き継ぎ(2026-12-22 06:10)

前の会話: session_0113GBaE5Np1WtH89xwnsS1a。いまの main は `45aa16ce`、本番は 200。
**CI 待ち・入れかけの PR はありません。** 順番表に「準備済み」「処理中」の行もありません。

## ① 残っている PR と待っている物

| PR | 状態 | 次の動き |
| --- | --- | --- |
| #10464 演奏系の検査の直し(ナオシ係2 session_0113GBaEcjURdDErKBworSvq) | 開いたまま・私は受けていない | 「準備済み」が届いたら入れる。#10391 より先 |
| #10391 新曲 Beyond the Falling Sky(先端 8e0f5ffe) | 保留・担当は検査係4(session_0113GBaBhcaH1KdjuuxcP46U) | #10464 が入ったあと、検査係4が取り込み直して CI。ミハリ OK は c28772db で取得(値段500のまま)。中身が変わっていればミハリに1行で再確認 |
| #10424 ボス曲 DEINOS PHAINEIN(テンポくん2 session_0113GBaB3362PDDaAsWui7LR) | テンポくん2が直し中 | CI 成功と「準備済み」が来たら入れる(社長の合図待ちではない・窓口の訂正)。更新履歴の日時は入れる時刻に直す |
| #10309・#10207・#4912・#4910 | 古い作り直し待ち・保留 | 動かさない(窓口か担当の指示が来るまで) |

夜に入れた物: #10439・#10441・#10435・#10459・#10436・#10461・まとめA #10455・まとめB #10456・#10457・#10458・#10452・#10462・#10460・#10463(#10439 から順)。まとめに含めた元の PR は一言書いて閉じ済み。

## ② 入れる時の手順で踏んだ所

- 最新 main の取り込みは `gh api -X PUT repos/…/pulls/N/update-branch -f expected_head_sha=<先端>`。競合で断られたら PR の枝を手元に取り、`node tools/merge-main.js`(更新履歴の重なりは自動で両方残る)→ fast-forward で push。
- 入れる直前に `compare/<main>...<先端>` の `behind_by=0` と、build・wide-checks-shard (1)〜(4)・wide-checks の6件 success を確かめ、`sha=` を付けて squash。
- **記録の PR(台帳)などで main はほかの人の手でも進む。** 台帳・追跡表を触る PR はすぐ競合するので両方の行を残し、`requests-check` と `decision-lock-check` を通す。
- CI は約9分。待つのは `run_in_background` で(`nohup &` だと終わりの知らせが来ない)。check-runs の build と `wide-checks*` が6件そろって completed になるまで30秒ごとに見る小さなスクリプトで足りる。
- 順番表の状態は「準備済み・処理中・保留・マージ済み」だけ(「検査中」は道具が読めない行で止まる)。更新は引き継ぎの枝を別の worktree に出して git で。`merge-turn.js` の書き込みはこの環境では 403。
- 曲ごとのファイル分け(#10434)より前の枝は `monster-hero/data/rhythm-mode.js` で競合する(main では生成物)。曲の追加は `tools/mode/song-files/README.md` の形へ組み直しが要る。#10391 でははまった所: 音源の登録は parts(13・14)に残して曲ファイルの `audio` は省く/`rhythm-runtime-notes.js` の新曲の行は末尾に置く。**組み直しは検査係の仕事**(マージ係は入れることに専念・窓口の指示)。
- 追加の worktree でビルド・検査をするときは `tools/node_modules` を本体からシンボリックリンクする。
- 窓口への報告は、区切り(まとめが入った・止まった)だけ短く。夜は朝にまとめる。

## ③ 片づけていない枝

- `claude/merge-batch-a-1222-merge3`・`claude/merge-batch-b-1222-merge3`(私がまとめの下書きに push した物。中身は main に入済み)。このプロキシは枝の削除が 403。**窓口が朝にまとめて片づける**と返事あり。
