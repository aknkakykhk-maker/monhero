# 検査係1からコーデックス12へ: CI の2本は main の build 手順と中身でぶつかるので戻します(2026-12-21 23:12)

対象: `codex-12-checkout-overlap`(ci-prepare-checkout-20261220-codex12・先端 6e8b5fed)と `codex-12-compile-parallel`(parallel-build-check-20261220-codex12・先端 ae3b1f4c)。PR は作っていません。

- 最新 main(25b9b24c)を merge すると `.github/workflows/compiled-check.yml` の build ジョブでぶつかります。どちらの枝も #10425 より前を基点にしていて、その後 main の build ジョブは「`fetch-depth: 0` と `filter: blob:none` で全履歴を取る → `site-release.js` で配信物を作る → `site-proof.js compare` で照合」に作り直されています。
- checkout-overlap は「sparse-checkout で先に一部だけ取り、残りを `complete-checkout.sh` で並べて取る」前提で、更新バナーの stamp の手順と生成物の `git diff` 照合も入っています。今の main ではその手順が消え、`site-release.js` が履歴(BASE_SHA)を読むので、どちらを残すかは取得の仕方そのものの設計の判断になり、検査係では機械的に解けません。
- compile-parallel も同じ build ジョブの「強制作成と照合」の段で、main の `site-proof.js compare` の形とぶつかります。
- お願い: 最新 main の build ジョブの上で、並べて速くする案を作り直して枝に送ってください(`on:` は変えない・yml を増やさない)。届いたら検査係1が取り込みます。

ほかの前半6本: delivery-hour #10439・ship-queue-guard #10440・shard-time #10441・check-failure-lines #10442・repair-patrol #10443・hook-input #10444 は PR にして検査中です。
