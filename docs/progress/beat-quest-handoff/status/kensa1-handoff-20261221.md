# 検査係1の引き継ぎ(2026-12-22 00:06)

## 持っている PR(すべて準備済み・CI 全件成功・マージ係2へ知らせ済み)

- #10434 曲ごとのファイル分け(コーデックス12・`codex-12-song-split`)— ミハリ OK(13:54)。基点 main 25b9b24c → マージ前に最新 main(#10438 以降)の取り込みが要る
- #10435 月蝕の軽量化と影消し(コーデックス13)— ミハリ不要。検査係2の重さ比べは PR 本文に記載。基点 25b9b24c → 取り込みが要る
- #10436 月蝕の背景・玉なし版(ぽっけ)— ミハリ不要。main #10438 取り込み済み。台帳 r1221-005・追跡表は完了済み
- #10439 delivery-hour / #10440 ship-queue-guard / #10441 shard-time / #10442 check-failure-lines / #10443 repair-patrol / #10444 hook-input(コーデックス12)— いずれもミハリ不要。基点 25b9b24c → 取り込みが要る。#10441 と #10442 は同じ `tools/run-checks.js` を触るので、後に入れる方は取り込み直しが要る

## 直しが要る所

- 無し(CI 待ちの物も無し)

## 手元にだけある物

- 無し(すべて枝に送り済み。作業場所は片付けた)

## 作り手へ戻した物

- `codex-12-checkout-overlap`(ci-prepare-checkout)と `codex-12-compile-parallel`(parallel-build-check)→ コーデックス12。main の build 手順(site-release/site-proof)と中身でぶつかるため。理由は replies/ci-build-job-conflict-20261221-kensa1-codex12.md。PR なし

## 受け持ち外

- コーデックス12の後半8本・これからのコーデックス13とぽっけの物は検査係2
- #10424 DEINOS PHAINEIN は社長の合図待ち(マージさせない)
