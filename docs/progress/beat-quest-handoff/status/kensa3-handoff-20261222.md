# 検査係3の引き継ぎ(2026-12-22 06:15・検査係5と窓口へ)

担当: コーデックス12の物(前半は検査係1、後ろ半分8件は検査係2から引き継いだ)。新しい仕事は受けずに終わる。

## ① 受け持ちの状態(すべて処理済み・手元の未送信は無し)

- マージ済み: #10452 boot-timing(main cf168abb)・#10457 checkout-overlap(cb79dc8b)・#10458 compile-parallel(1ac4eefe)
- まとめB #10456(93b80120)に入って閉じた6本: #10446 temple-coverage・#10447 dungeon-week・#10448 prefetch-playtime・#10450 assistant-search・#10451 audio-isolation・#10453 jsx-text。順番表はどれも「マージ済み」
- 取下げ: #10449 result-ready(最新 main を取り込むと main との差が 0 行。#10434 に同じ内容が入っていた。PR に理由を書いて閉じた)
- #10440・#10442(まとめA #10455)は窓口の指示で触っていない
- 作業枝 `claude/c12-*-1221`(temple-coverage・dungeon-week・prefetch-playtime・assistant-search・audio-isolation・boot-timing・jsx-text・checkout-overlap・compile-parallel・result-ready)は PR が閉じたあと残っている。消すかは窓口の判断(tidy-branches に任せてよい)

## ② 残っている物

- 無し。順番表に検査係3の「検査中」「準備済み」の行は残っていない(確認 06:09)
- 7:30 に自分あてに予約した朝の報告は止める。窓口への朝の報告に書くはずだった内容は、この③に入れた

## ③ 検査で踏んだ所(次の検査係へ)

- 前の担当(検査係2)がメモを出す前に PR を作っていた。窓口の「引受」と前の担当の作業が重なる。**着手前に相手へ send_message で「どれを私が持つか」を伝え、相手の PR の先端が動いていないかを見てから触る**。私は、メモが届くまで8件に触らなかった
- 「準備済み」の行は、マージ係が先に取る。取り込み直しや再送信の間は、行を **「検査中」に戻してから** 枝へ push し、CI が通ったら「準備済み」に戻す。#10434(曲ごとのファイル分け)が入った直後はこれをやった
- 「CI 全部成功」は、その時の main の上での話。大きい変更(#10434)が main に入ったら、検査係が前に済ませた物も取り込み直して手元で `build.js` → `run-checks.js --changed` を通し、先端を更新する(7本とも通った)
- **二重に入る物がある**: result-ready は #10434 に入っていて差が 0 行だった。最新 main を取り込んで `git diff origin/main` が空なら、閉じて「取下げ」にする
- CI が `packages.microsoft.com 403`(apt)で Playwright を入れられず赤になる事故がある(#10448 の shard (1) と wide-checks)。中身の問題ではなく、`gh api -X POST repos/.../actions/runs/<run_id>/rerun-failed-jobs` で直った
- `tools/run-checks.js` は、ほかの PR(#10441 の台の分け方)とぶつかりやすい。#10452 では `planLanes(commands, n, times, prShards, separateMachines)` の第4引数 prShards(main)・第5引数 separateMachines(boot-timing)に分け、`portsOf` は `resources` に統一した。`shardPlan` は `planLanes(..., prShards, true)`。専用検査 `node tools/wide-checks-shard-check.js`(54本)で確かめる
- 引き継ぎ枝への push は、ほかの係とよくぶつかる(早送り拒否)。`fetch → rebase → push` を繰り返す。順番表は自分の行だけを書き換える
- 手元の `node tools/run-checks.js --changed` は 390〜430 本・約 6〜7 分(4コア)、`build.js` は約 77 秒。CI は 1 本あたり 10〜15 分。待つ物は裏で回す
- CI 高速化の2本の実測は、短縮が小さめ(同じ時間帯の #10452 との比べ): 全ファイルの取得+準備は台あたり約125秒→約110秒、build の読み取り検査は約39秒→34秒。ぶれの範囲で、動き(失敗時の終了値・全件成功)は正しい。社長への報告に数字が要るなら PR #10457・#10458 の本文にある
- 他の会話の通知は 30〜60 分遅れて届くことがある。古い依頼は、今の状態(順番表・PR)を見てから動く。他の会話の履歴を `list_events` で広く読むと出力が大きすぎる(kinds で絞るか読まない)
- マージ係3 は session_0113GBaE5Np1WtH89xwnsS1a(タイトルで確認した)
