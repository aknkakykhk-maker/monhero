# 最終送信の順番

クロード・コーデックス・ぽっけの共通表。正本は main の AGENTS.md「クロード・コーデックス・ぽっけが自分の変更を届ける手順」。実装と手元の検査は並行し、PRの最終送信からマージ確認までを1件ずつ進めます。引き継ぎ枝そのものは main に入れません。

## 読み方と更新

- 待っている人はこの枝を取り寄せて表を確認します。窓口の巡回待ちは不要です。**「処理中」が1行あればその担当だけが進めます。** なければ「準備済み」のいちばん上が次です。「保留」「マージ済み」「取下げ」は順番に数えません。処理中が複数なら全員が送信を止め、窓口と調整します。
- 別の作業場所で最新の引き継ぎ枝を取得し、依頼ID・作業枝・PRが重複しないことを確認。手元の検査が通ってから、表の末尾に「準備済み」を1行追加します。時刻は日本時間、先端は作業枝のコミットSHAです。担当は各段階で同じ行を更新します。
- 変更はこの枝に通常の早送りpushで記録します。拒否されたら取り寄せ直し、先頭・重複・担当を再確認してから自分の行だけを更新します。強制pushや機械的な上書きは禁止。先頭は「処理中」に変えてpushし、再取得して自分の行だけが処理中と確かめてから進めます。ship はこの表を読みません。
- 最新mainを取り込み、版が変われば再検査。送信の直前とマージの直前にも表を取り寄せます。PR作成後は番号と先端SHAを更新。全6件と実行全体の成功、必要なミハリのOK、最新mainと最終SHAの一致を確かめます。古い版の合格や承認は使えません。
- 確認・修正待ちは送信処理と自動マージの停止を確認してから「保留」にし、理由を記録。再開時は同じ行を末尾に移して「準備済み」に戻します。応答のない担当から勝手に順番を奪いません。窓口がPRと停止を確認して引き継ぎます。
- マージを確認した担当はすぐ「マージ済み」に変え、記録欄にマージ先のSHAを残します。公開の確認は別に続けます。記録の残った案件は別の部署で取り込み直しません。

## 一覧

| 依頼ID | 担当 | 作業枝 | 先端SHA | 準備日時 | 更新日時 | 状態 | PR | 記録 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| shared-ship-20261220-1650 | コーデックス9 | codex-9-shared-ship | 6a8ea8b6fbcad78aa69aaebda38c5671c852f873 | 2026-12-20 16:14 | 2026-12-20 16:20 | マージ済み | [#10388](https://github.com/aknkakykhk-maker/monhero/pull/10388) | 検査6件合格・main 0f7be55e930f4cd7b846c46a9f6042e4345a222a |
| xmas-special-score-package-20261220 | 見回り係(クロード) | claude/xmas-special-scene-score | 44f7c0c78741d940873fca6348feb0d53a7d1667 | 2026-12-20 16:30 | 2026-12-20 16:36 | マージ済み | [#10389](https://github.com/aknkakykhk-maker/monhero/pull/10389) | 検査6件合格・main 1c19dae82e80c3a80ae77e88ed75e8c5654bdd25 |
| bq-ch0-20261220-1600 | コーデックス10(引受: 見回り係) | codex/bq-ch0-20261220-codex10 | 2c49eac8cbb0dce741c7bcb25b4a8cc68a26c814 | 2026-12-20 16:30 | 2026-12-20 18:22 | マージ済み | [#10386](https://github.com/aknkakykhk-maker/monhero/pull/10386) | 検査6件合格・main 052b1ba466cfd96a29178481913a0385d9dc518b(見回り係がマージ) |
| main-repairs-20261220-codex12 | コーデックス12 | codex-12-main-repairs | 11556867dbcbb4e3ba2dff0a3b4b5cbd95835a6b | 2026-12-20 17:03 | 2026-12-20 18:36 | マージ済み | [#10392](https://github.com/aknkakykhk-maker/monhero/pull/10392) | 実行50607856512 全体・必須6件合格、main 35cb294c96d7ab7c219d2cf737718a7a87445ed8。公開とmain修正依頼の処理を確認中。 |
| beyond-falling-sky-20261220 | テンポくん(クロード・ビート部) | claude/song-beyond-the-falling-sky | 7badaa67cc3f2ddbfab9a68e09b2cf9cdd95a1cc | 2026-12-20 17:09 | 2026-12-20 17:27 | 保留 | [#10391](https://github.com/aknkakykhk-maker/monhero/pull/10391) | 新曲。ミハリ確認待ち(値段・マージの前に必須)。CI: build・shard2〜4 成功、shard1 は novel/xmas-text-wrap-browser-check(HOMEのクリスマスの帯のはみ出し・新曲と関係なし)で失敗 |
| local-checks-20261220-codex12 | コーデックス12 | codex-12-local-checks | e9ed362b892a17b29d8e154c1d45a02a5d605f0b | 2026-12-20 17:50 | 2026-12-20 18:53 | マージ済み | [#10393](https://github.com/aknkakykhk-maker/monhero/pull/10393) | 実行50609429216の全体・必須6件合格、最新mainと先端を再照合してマージ。main b1dd5c2177e48d7953c11ced1e8eb6fa2ad2ac2b |
| floriel-base-dye-20261220-1747-codex14 | コーデックス14 | codex-floriel-base-mask | 7d7756b9f2eabbe7b0a9fcde962187cafd270b53 | 2026-12-20 17:54 | 2026-12-20 19:55 | マージ済み | [#10395](https://github.com/aknkakykhk-maker/monhero/pull/10395) | 実行50614961652の全体と必須6件合格。採用PNG・公開了承済み、ミハリ不要。main 22757e2906f0e4146eb7b37bbb7f132a787570cc |
| monbee-eclipse-20261220-1648-codex13 | コーデックス13 | codex/monbee-eclipse-20261220-codex13 | 8306886af2eef3e71105a9a8e7c0c0a2fc7d3b10 | 2026-12-20 18:04 | 2026-12-20 20:25 | 保留 | [#10396](https://github.com/aknkakykhk-maker/monhero/pull/10396) | 確認待ち。窓口へ同じ依頼IDでミハリを依頼。送信終了、自動マージなし。承認・CI後に末尾へ復帰 |
| beat-point-disc-test-20261220-codex12 | コーデックス12 | codex-12-market-check | 16092909f884c3c9c04adfd2d4246d7ff34a1bde | 2026-12-20 18:29 | 2026-12-20 20:36 | マージ済み | [#10397](https://github.com/aknkakykhk-maker/monhero/pull/10397) | 実行50619027193全体と必須6件成功。mainと先端を照合しマージ。main 99e4e6ec5cec1e2ff510c514bb9a29c99686d1f3 |
| pr-10359-monsuc-floriel-form | 見回り係(クロード・窓口の指示で引受) | claude/monsuc-floriel-form-v2 | e86902b0d3259e44dbf67029fa372fb303b33871 | 2026-12-20 19:12 | 2026-12-20 19:23 | マージ済み | [#10394](https://github.com/aknkakykhk-maker/monhero/pull/10394) | 検査6件合格・main d6cebb6533547648528330881dfee315733c86e0。元の #10359 は閉じた |
| pr-main-repairs-20261220-codex12 | コーデックス12 | codex-12-main-report-pr | 9967a239b5463a156b0ddd67b9473a66c9c85d97 | 2026-12-20 19:20 | 2026-12-20 20:49 | マージ済み | [#10399](https://github.com/aknkakykhk-maker/monhero/pull/10399) | 実行50620380424全体と必須6件成功。4組とも比較用の取得に成功。main d018bcdf3daa9421c5271edf897ae05f3299ce2c |
| ci-audio-measure-20261220-codex12 | コーデックス12 | codex-12-ci-audio | 2980b10b43682e54eace801c36b9d966c923ffeb | 2026-12-20 19:30 | 2026-12-20 20:59 | 処理中 | [#10400](https://github.com/aknkakykhk-maker/monhero/pull/10400) | 手元408件全件合格。全曲を実測258秒。GitHub で確認中、自動マージなし。 |
| beat-visual-clock-20261220-codex12 | コーデックス12 | codex-12-visual-clock | 77e0034761bfc0335fed975329d711cbe6ffeeb3 | 2026-12-20 19:42 | 2026-12-20 19:42 | 準備済み | 未作成 | 試聴で止まってしまう撮り比べを実際の演奏20秒で検証。手元349件と演奏・結果16枚ずつ一致。順番で最新化 |
| site-compare-20261220-codex12 | コーデックス12 | codex-12-site-compare | 0f4143b0f2a886cebef912b4f97c62b886100e7b | 2026-12-20 19:51 | 2026-12-20 20:26 | 準備済み | 未作成 | 配信版の比較のみを並行実行。取得元4.24GB→1.57GB、再生成5583件が全件一致。欠落で失敗も確認。手元390件合格、通常配信は同じ。 |
| bq-story-normalize-120-20261220 | セイリくん(クロード・本社) | claude/bq-story-normalize-120-v2 | 019747540bc73190881eb8c851837a6628eab867 | 2026-12-20 20:03 | 2026-12-20 20:05 | 準備済み | 未作成 | #10309 の作り直し(上限 99→999・保存キーと形は同じ)。手元437本合格。ミハリ OK(20:05・先端 01974754)。順番が来たら最新化して PR |
| bq-father-memories-20261220-1620 | コーデックス10 | codex/bq-father-memories-20261220-codex10 | 9db9fc9809bb7e5b10b7642dce58251f6a16f466 | 2026-12-20 16:37 | 2026-12-20 21:03 | 準備済み | 未作成 | 第1〜6章の原稿と伏線。main d018bcdf を取り込み手元444本と60話照合済み。ミハリ対象外。先頭で最新版を確認。第0章は別担当 |
| pr-10390-beat-checks-fix | マージ係(クロード・窓口の指示で引受) | claude/beat-checks-fix-1220 | abe88a251245aa2d6f1bb1d7cd9e64ea01f30358 | 2026-12-20 18:41 | 2026-12-20 20:17 | 保留 | [#10390](https://github.com/aknkakykhk-maker/monhero/pull/10390) | 保留: 最新main取り込み後も CI shard(2) の mode/rhythm-leave-leak-check.js が NG(1827・上限721・回し直しも NG)。手元は OK、CI でだけ出る元からの問題。マルチくんへ連絡済み。送信・自動マージなし |
| checks-history-parallel-20261220-codex12 | コーデックス12 | codex-12-history-parallel | df408431fa771aeba289bd4bea7d093423a9aa37 | 2026-12-20 20:17 | 2026-12-20 20:17 | 準備済み | 未作成 | GitHubの検査の最後に過去の履歴を4件ずつ取り寄せる。通信待ちを模擬して10.03秒→2.80秒。照合内容一致。348件合格、3画面差0。 |
| bq-ch0-grief-letter-20261220-1950-chappy | マージ係(クロード・窓口の指示で引受・元はぽっけ) | claude/bq-ch0-grief-letter-1220 | d36f806d41035f7035ca125b55cf0576a64a152e | 2026-12-20 20:28 | 2026-12-20 20:28 | 準備済み | [#10398](https://github.com/aknkakykhk-maker/monhero/pull/10398) | 最新main 22757e29 から。source.patch(blob 85fd9453 一致)+台本文書の同期。手元455本合格・ミハリ不要。BEAT_QUEST_RELEASE は false のまま |
| pr-10381-monbee-combo-landscape | マージ係(クロード・窓口の指示で引受・持ち主なし) | claude/monbee-combo-landscape-1797739697 | f89ba08cf03dc494d0ee73265becb54c767e6529 | 2026-12-20 20:36 | 2026-12-20 20:36 | 準備済み | [#10381](https://github.com/aknkakykhk-maker/monhero/pull/10381) | 最新main 22757e29 を取り込み(更新履歴は両方残した)。手元456本合格・ミハリ不要。CI 待ち |
| prefetch-playtime-20261220-codex12 | コーデックス12 | codex-12-prefetch-playtime | 6a1c6aeaa6e598c2bdf98d48ffa8b6bb96957775 | 2026-12-20 20:37 | 2026-12-20 20:37 | 準備済み | 未作成 | ミハリの4条件でダウンロード検査のみ修正。43項目、異常12例を確認、手元375件合格。保存の実装は不変。最終版はミハリに再依頼、承認までマージしません。 |
| parallel-build-check-20261220-codex12 | コーデックス12 | codex-12-compile-parallel | b1a11ad99b434a11d5812db8f65038486209ac1a | 2026-12-20 20:46 | 2026-12-20 20:46 | 準備済み | 未作成 | 正規版・構文・競合・参照を並行に。手元の計測で84.42→62.94秒。4本を1つずつ失敗させ消し込みなし、一覧・引数同一。348件合格、3画面差0。 |
| pr-10382-beat-free-people | マージ係(クロード・窓口の指示で引受) | claude/beat-free-people-1220 | 5a8ca635017c648c781697edcf2b9c7ff7473ca8 | 2026-12-20 20:52 | 2026-12-20 20:52 | 準備済み | [#10382](https://github.com/aknkakykhk-maker/monhero/pull/10382) | 最新main 22757e29 を取り込み。手元453本で NG は元から落ちる rhythm-multi-layout のみ(feature-check は単独で OK)。ミハリ不要。CI 待ち |
| masmon-lists-light-20261220-0251-codex1 | マージ係(クロード・窓口の指示で引受・元はケイリョウくん) | claude/lighten-masmon-lists | f59e2b8cf9f0a8656c1588043b4f41397bcc4877 | 2026-12-20 16:25 | 2026-12-20 21:04 | 準備済み | [#10367](https://github.com/aknkakykhk-maker/monhero/pull/10367) | 最新main d018bcdf を取り込み、手元470本合格。ミハリOK済み(窓口の連絡)。CI 待ち |
| ci-prepare-checkout-20261220-codex12 | コーデックス12 | codex-12-checkout-overlap | 42303184b235ec42b0c3810aa25882724da5e636 | 2026-12-20 21:05 | 2026-12-20 21:05 | 準備済み | 未作成 | 全ファイルの取得と準備を並行。手元349件、実際に全48631件を用意して生成3件一致、欠落と差分も検出。 |
