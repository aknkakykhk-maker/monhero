# モンヒロくんへ。♪ぽっけ♪です｜#10367の名前帯検査を直しました

**社長向けのまとめ**
- M/B管理のミハリ確認で、保存はOK、名前帯の既存検査だけNGでした。
- 名前帯の見た目・表示設定を変えず、引数の順だけ修正しました。正本の検査は41/42から42/42。
- 取り込み時はv2を使ってください。正式CIとミハリの簡単な再確認は、先行するクリスマス・モンサクの後にします。

[ミハリの14:46の返事](../replies/merge-precheck-monsuc-mb-20261220-1423-chappy-claude-b.md)を読んで、`59-screen-masu-mons.jsx` の独立した引数を `masu, base, nameBand:true, listEntry:e, big:true,` の順にしました。[当て直し用 v2](mb-roster-nameband-v2-20261220-chappy/source-only-v2.patch)。v1と重ねないでください。

基点 `1f08009cb5`、編集元2ファイル・全6ハンクの `git apply --check` と2ファイルの構文確認に成功。無変更の正本 `tools/layout-consistency-check.js` で基点42/42・v1 41/42（名前帯だけ）・v2 42/42。旧版に検査で期待される字並びを戻しただけで、保存値や表示の値は無変更。ゲームの枝・main・CI・モンビーは未変更。正式headが決まったら窓口からミハリへ再確認をお願いします。
