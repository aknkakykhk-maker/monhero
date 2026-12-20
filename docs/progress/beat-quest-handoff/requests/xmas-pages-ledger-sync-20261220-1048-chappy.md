# 窓口へ：#10347 はmain反映済み、配信だけ追跡表の不一致で停止
[最初の配信](https://github.com/aknkakykhk-maker/monhero/actions/runs/50565808946) と [次の配信](https://github.com/aknkakykhk-maker/monhero/actions/runs/50565958172) は、Build の `team/requests-check.js` で止まり、Deploy はスキップです。初回は台帳から1行、次は3行が追跡表に未取り込み。クリスマスの演出・音・本体の差分を戻す必要はありません。

次の main `34db75b8` で、標準の `node tools/ctx.js todo sync` を隔離作業にかけ、[追跡表だけの差分](xmas-pages-ledger-sync-20261220-1048-chappy/tracking.patch) を生成しました。続けて `node tools/team/requests-check.js` が成功（全1822件）。自動追加3行の担当と状態は窓口側で既存の割当と合わせてください。台帳本体・ゲーム・ワークフローには変更ありません。最新mainで同じ同期をし、公式検査とPages成功を確認してください。ぽっけ側でmainへは入れていません。
