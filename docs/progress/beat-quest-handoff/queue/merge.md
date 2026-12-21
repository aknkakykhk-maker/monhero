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
| local-checks-20261220-codex12 | コーデックス12 | codex-12-local-checks | e9ed362b892a17b29d8e154c1d45a02a5d605f0b | 2026-12-20 17:50 | 2026-12-20 18:53 | マージ済み | [#10393](https://github.com/aknkakykhk-maker/monhero/pull/10393) | 実行50609429216の全体・必須6件合格、最新mainと先端を再照合してマージ。main b1dd5c2177e48d7953c11ced1e8eb6fa2ad2ac2b |
| floriel-base-dye-20261220-1747-codex14 | コーデックス14 | codex-floriel-base-mask | 7d7756b9f2eabbe7b0a9fcde962187cafd270b53 | 2026-12-20 17:54 | 2026-12-20 19:55 | マージ済み | [#10395](https://github.com/aknkakykhk-maker/monhero/pull/10395) | 実行50614961652の全体と必須6件合格。採用PNG・公開了承済み、ミハリ不要。main 22757e2906f0e4146eb7b37bbb7f132a787570cc |
| beat-point-disc-test-20261220-codex12 | コーデックス12 | codex-12-market-check | 16092909f884c3c9c04adfd2d4246d7ff34a1bde | 2026-12-20 18:29 | 2026-12-20 20:36 | マージ済み | [#10397](https://github.com/aknkakykhk-maker/monhero/pull/10397) | 実行50619027193全体と必須6件成功。mainと先端を照合しマージ。main 99e4e6ec5cec1e2ff510c514bb9a29c99686d1f3 |
| pr-10359-monsuc-floriel-form | 見回り係(クロード・窓口の指示で引受) | claude/monsuc-floriel-form-v2 | e86902b0d3259e44dbf67029fa372fb303b33871 | 2026-12-20 19:12 | 2026-12-20 19:23 | マージ済み | [#10394](https://github.com/aknkakykhk-maker/monhero/pull/10394) | 検査6件合格・main d6cebb6533547648528330881dfee315733c86e0。元の #10359 は閉じた |
| pr-main-repairs-20261220-codex12 | コーデックス12 | codex-12-main-report-pr | 9967a239b5463a156b0ddd67b9473a66c9c85d97 | 2026-12-20 19:20 | 2026-12-20 20:49 | マージ済み | [#10399](https://github.com/aknkakykhk-maker/monhero/pull/10399) | 実行50620380424全体と必須6件成功。4組とも比較用の取得に成功。main d018bcdf3daa9421c5271edf897ae05f3299ce2c |
| ci-audio-measure-20261220-codex12 | コーデックス12 | codex-12-ci-audio | 2980b10b43682e54eace801c36b9d966c923ffeb | 2026-12-20 19:30 | 2026-12-20 21:06 | マージ済み | [#10400](https://github.com/aknkakykhk-maker/monhero/pull/10400) | 実行50622151641全体・必須6件合格。全曲の音量実測161.3秒。main 05c8f37868ef02362a84ffbd9cae56f98228cd34 |
| beat-visual-clock-20261220-codex12 | コーデックス12 | codex-12-visual-clock | 977a666f9ae6fe06084d71d3a2659ababfaa442c | 2026-12-20 19:42 | 2026-12-20 21:24 | マージ済み | [#10401](https://github.com/aknkakykhk-maker/monhero/pull/10401) | 実行50623560921全体・必須6件成功。手元390件と演奏・結果の16組差0。main f4351a98107e9aa1b27e9220939e34ee874044bc |
| site-compare-20261220-codex12 | コーデックス12 | codex-12-site-compare | 52ee3029f010ab90d7415c14e911c075a8446149 | 2026-12-20 19:51 | 2026-12-20 21:43 | マージ済み | [#10402](https://github.com/aknkakykhk-maker/monhero/pull/10402) | 実行50625414845全体・必須6件と配信比較も成功。main 07d91fd1b8e29cc59879cae2b805d21ed7fd8f53 |
| bq-story-normalize-120-20261220 | セイリくん(クロード・本社) | claude/bq-story-normalize-120-v2 | 019747540bc73190881eb8c851837a6628eab867 | 2026-12-20 20:03 | 2026-12-20 22:10 | 保留 | 未作成 | #10309 の作り直し(上限 99→999・保存キーと形は同じ)。手元437本合格。ミハリ OK(20:05・先端 01974754)。順番が来たら最新化して PR【2026-12-20 22:10 見回り係(窓口の手足): 社長 21:4x「コーデックス優先して」により保留。20:05 から PR 未作成。再開時は末尾へ】 |
| bq-father-memories-20261220-1620 | コーデックス10 | codex/bq-father-memories-20261220-codex10 | 841c7fe84c230601319b96acddd0977b73d1de47 | 2026-12-20 16:37 | 2026-12-20 22:21 | マージ済み | [#10404](https://github.com/aknkakykhk-maker/monhero/pull/10404) | main e7e6951f17afa2f001e85a5a0f919097bb435642 にマージ済み。最終SHAで必須6件と実行全体がsuccess。次へ譲り、配信の確認は別に継続 |
| life-stage2-lines-20261220 | セイリくん(クロード・本社) | claude/life-stage2-lines-v2 | 129b90ce2996bae891dc598e001c2fa14d94fa80 | 2026-12-20 21:16 | 2026-12-20 23:20 | 保留 | 未作成 | #4912・#4910 の作り直し(台本のテキストと検査の鍵だけ・社長 12/20「作り直して入れる」)。手元411本合格・ミハリ不要【2026-12-20 23:20 見回り係(窓口の手足): 21:16 から PR 未作成・担当の応答なしのため、社長 21:4x「コーデックス優先して」により保留。再開時は末尾へ】 |
| long-song-meter-20261220-codex12 | コーデックス12 | codex-12-long-song-meter | dedb4abdb5b3bdbcc865f8186b35305aa819344d | 2026-12-20 21:35 | 2026-12-20 21:57 | 取下げ | 未作成 | 同じ検査の同じ原因を #10403 が修正中。二重の提出を避け、手元の19項目と3ms遅延・無音の試験結果を窓口へ。自分のPRは未作成。 |
| beat-dungeon-bare-best-20261220 | セイリくん(クロード・本社) | claude/beat-dungeon-bare-best-v2 | 42b328ccdb9f4ab991ac9b15ee7f4805896ee8e9 | 2026-12-20 21:30 | 2026-12-20 23:10 | 保留 | 未作成 | #10207 の作り直し(r1218-019)。手元479本合格。社長の止め絵OK・ミハリOK(21:35・先端 42b328cc)。順番で最新化して PR【2026-12-20 23:10 見回り係(窓口の手足): 21:35 から PR 未作成・担当の応答なしのため、社長 21:4x「コーデックス優先して」により保留。再開時は末尾へ】 |
| nightly-browser-cache-20261220-codex12 | コーデックス12 | codex-12-browser-cache | 55ef6b2ed300a2424f84e9f5a4289998a1403491 | 2026-12-20 21:53 | 2026-12-21 00:00 | マージ済み | [#10407](https://github.com/aknkakykhk-maker/monhero/pull/10407) | 実行50640165600全体・必須6件・配信比較成功。 main a4ed8a00b5366c57f41036e76f17ce74e42010ab |
| queue-patrol-20261220-codex12 | コーデックス12 | codex-12-queue-patrol | dde905a8558dc03274629b016bbc8e6e71836827 | 2026-12-20 22:06 | 2026-12-21 00:10 | マージ済み | [#10408](https://github.com/aknkakykhk-maker/monhero/pull/10408) | 実行50641293816全体・必須6件・配信比較成功。 main 84061c89f0836bbf0d3f3a9433f0858cb675dc3c |
| xmas-band-check-20261220-1724-codex10 | マージ係(クロード・窓口の指示で引受・元はコーデックス10) | claude/xmas-band-check-1220 | 868791f4fee44296e0c8a79d31ac3e9f2f51020a | 2026-12-20 22:20 | 2026-12-20 22:36 | マージ済み | [#10406](https://github.com/aknkakykhk-maker/monhero/pull/10406) | 検査6件合格・main dba4c8abac4b626e3e968a16055c7d75374d651e |
| bq-ch0-grief-letter-20261220-1950-chappy | マージ係(クロード・窓口の指示で引受・元はぽっけ) | claude/bq-ch0-grief-letter-1220 | a5759ef1dca7cde75292d02f6890cc108d57eab4 | 2026-12-20 20:28 | 2026-12-20 22:53 | マージ済み | [#10398](https://github.com/aknkakykhk-maker/monhero/pull/10398) | 検査6件合格・main 7244145583eef80129a55470fe9f6a6c85ccf97f |
| masmon-lists-light-20261220-0251-codex1 | マージ係(クロード・窓口の指示で引受・元はケイリョウくん) | claude/lighten-masmon-lists | 73129aedbdbc298e86f35a3f5875c8c3c18fc714 | 2026-12-20 16:25 | 2026-12-20 23:11 | マージ済み | [#10367](https://github.com/aknkakykhk-maker/monhero/pull/10367) | 検査6件合格・main d0c89263c6e1767d18d6eeda2a19a87901b61961 |
| pr-10403-long-song-chunk-check | マージ係(クロード・マルチくんの依頼で引受) | claude/beat-main-checks-1220 | da5ca128a3f5843e9b7a7179a0f0a73905de42cb | 2026-12-20 23:16 | 2026-12-20 23:27 | マージ済み | [#10403](https://github.com/aknkakykhk-maker/monhero/pull/10403) | 検査6件合格・main 62c87951f86a8c468de20e46ae7bd9826d6511ad |
| monbee-eclipse-20261220-1648-codex13 | マージ係(クロード・窓口の指示でコーデックス13から引受) | codex/monbee-eclipse-20261220-codex13 | 61c453df8f86756aef5814667cdc3938296b8723 | 2026-12-21 00:22 | 2026-12-21 03:23 | マージ済み | [#10396](https://github.com/aknkakykhk-maker/monhero/pull/10396) | main d91974b3。判定線の検査と演出の量の検査(PRのせい)を直した。CI 6件とも成功 |
| pr-10390-beat-checks-fix | マージ係(クロード・窓口の指示で引受) | claude/beat-checks-fix-1220 | 687738dfcb4b48cc160c616e6d91c193873e536d | 2026-12-20 18:41 | 2026-12-21 03:35 | マージ済み | [#10390](https://github.com/aknkakykhk-maker/monhero/pull/10390) | main 4263a799。CI 6件とも成功 |
| queue-date-20261221-codex12 | コーデックス12 | codex-12-queue-date | dcb18e54b4f7a42d3f0bf0150e05865cd9fa445b | 2026-12-21 04:31 | 2026-12-21 06:06 | マージ済み | [#10410](https://github.com/aknkakykhk-maker/monhero/pull/10410) | 最新mainを再取得、最終版で実行全体と必須6件・配信照合成功、取り込み確認。 main 98817f7c34f6e5efed7fbac406e517857358225d |
| pr-10381-monbee-combo-landscape | マージ係(クロード・窓口の指示で引受・持ち主なし) | claude/monbee-combo-landscape-1797739697 | ed380c8d12aa0df9e695c3c42abdc82f5dc86014 | 2026-12-20 20:36 | 2026-12-21 05:01 | マージ済み | [#10381](https://github.com/aknkakykhk-maker/monhero/pull/10381) | main 1b788100。CI 6件とも成功 |
| monsuc-beta4-20261220-codex11 | コーデックス11 | codex-11-monsuc-beta4 | f9b54664f92c633430587201e02290de8738bb69 | 2026-12-21 08:57 | 2026-12-21 11:30 | マージ済み | [#10415](https://github.com/aknkakykhk-maker/monhero/pull/10415) | PR #10415 main df4b181a610db2ee4838e44ed11417735c1413b6。必須6件と全体成功、社長の決定で11:28に窓口がマージ。幅320の追加2件は未取り込みで停止。 |
| xmas-ichika-illust19-1221 | マージ係(クロード・窓口の指示・クリスマス最優先) | claude/xmas-ichika-illust19-1221 | 207dad68418c25c0828d7ee70bfd97420e7938dd | 2026-12-21 07:00 | 2026-12-21 07:18 | マージ済み | [#10413](https://github.com/aknkakykhk-maker/monhero/pull/10413) | main f798d4cb。CI 6件とも成功。コーデックス11(モンサク)へ順番を戻す |
| main-red-gpu-band-20261221-naoshi | ナオシ係(クロード・本社・main の赤い検査の直し・窓口の決めで先頭) | claude/fix-gpu-band-order | 1326262b892ac54c6b2c1e8124bbedc631a24d2b | 2026-12-21 12:08 | 2026-12-21 13:53 | マージ済み | [#10419](https://github.com/aknkakykhk-maker/monhero/pull/10419) | マージ先 73117b4a927d56642cfea3e14f4b53fb99b89647。#10414 の帯の検査(抜け・時間切れ・winter_fall)を直した。CI 6件 success |
| phrase-jobs-20261220-codex12 | コーデックス12 | codex-12-phrase-jobs | 4fc598e5de94ebd5cd039a24d578b0c215cae696 | 2026-12-20 22:35 | 2026-12-21 20:45 | 取下げ | 未作成 | 同じ時間切れをナオシ係が #10431 で直した(窓口の指示で引取・9596a15712)。二重に送らない |
| merge-stamp-20261220-codex12 | コーデックス12 | codex-12-merge-stamp | 3464973a24a2d418e91bbeacfb2036888b4c2956 | 2026-12-20 22:20 | 2026-12-21 19:50 | 取下げ | 未作成 | #10425 でデータに変更のない取り込みは従来の公開日時を維持。旧方式のHTMLと版をGitから戻す処理は不要になりました。未送信。 |
| pr-10412-mode-layout-check | マージ係(クロード・窓口の指示) | claude/beat-main-layout-fix-1221 | 8db973af24311ce423129a58f61c0d9791690a0c | 2026-12-21 06:47 | 2026-12-21 17:04 | マージ済み | [#10412](https://github.com/aknkakykhk-maker/monhero/pull/10412) | まとめ #10416 で入った(main e0f7f44b)。元の PR は閉じた |
| pr-10382-beat-free-people | マージ係(クロード・窓口の指示で引受) | claude/beat-free-people-1220 | 570dad9d31aea71310e3bf61e0566a776d84629d | 2026-12-20 20:53 | 2026-12-21 17:04 | マージ済み | [#10382](https://github.com/aknkakykhk-maker/monhero/pull/10382) | まとめ #10416 で入った(main e0f7f44b)。元の PR は閉じた |
| merge-batch-1221-01 | マージ係(クロード・社長の決め「まとめて入れる」) | claude/merge-batch-1221-01 | 9ccae159382f3453592fc389354253b9068d04cb | 2026-12-21 08:37 | 2026-12-21 17:04 | マージ済み | [#10416](https://github.com/aknkakykhk-maker/monhero/pull/10416) | main e0f7f44b3aa7cbe2e300a0fb629afa23b995f66a。CI 6件成功・ミハリ不要。#10412・#10382 を含む |
| success-layout-split-1221 | マージ係(窓口の指示・main の赤い検査の直し) | claude/success-layout-split-1221 | c76b0c0231acbd1049863a4f2425a2e97626e777 | 2026-12-21 11:38 | 2026-12-21 15:38 | マージ済み | [#10417](https://github.com/aknkakykhk-maker/monhero/pull/10417) | main 117f2ed9399e81e0559c63db58dc17c203250ba6。CI 6件とも成功・ミハリ不要 |
| merge-turn-20261221-codex12 | コーデックス12 | codex-12-merge-turn | 74f0ae180e7b179426d0a2d1f6127867b41bdec6 | 2026-12-21 05:29 | 2026-12-21 12:37 | マージ済み | [#10420](https://github.com/aknkakykhk-maker/monhero/pull/10420) | 最新main・最終版で実行全体、必須6件と配信照合成功。手元381件・GitHub404件。 main 6aceb549b2c0aef4220e56088a056d8e596ad7af |
| checks-history-parallel-20261220-codex12 | マージ係(窓口の指示で単独で入れる) | codex-12-history-parallel | ef20ae05127f8e776ced75d78e3e15194ecfb6f9 | 2026-12-20 20:17 | 2026-12-21 11:41 | マージ済み | [#10405](https://github.com/aknkakykhk-maker/monhero/pull/10405) | main 3a619584c771dc8f5d4ac27d8b1bb67b1ff9c4be。CI 6件とも成功 |
| monsuc-beta4-withdraw-1221 | マージ係(窓口の指示・社長 r1221-001・最優先) | claude/monsuc-beta4-withdraw-1221 | eb3ac7074fe409803320fde3f6f27288df6edb3b | 2026-12-21 12:14 | 2026-12-21 13:04 | マージ済み | [#10421](https://github.com/aknkakykhk-maker/monhero/pull/10421) | main 42503c8ec3aca6f4203fc5a6d48e511f6eef15bf。CI 6件とも成功・ミハリ OK |
| monbee-lane-tilt-20261221-0629-codex13 | コーデックス13 | codex/monbee-lane-tilt-20261221-codex13 | eeb19ddabcbae899f18cd7d7cc5858656753aa28 | 2026-12-21 12:29 | 2026-12-21 15:12 | マージ済み | [#10418](https://github.com/aknkakykhk-maker/monhero/pull/10418) | 本体 1ce9bcca198e38092be99b45472953dc343291e8、必須6件・全体と手元検査380件合格。公開確認中。 |
| xmas-portrait-presence-placement-20261221-1231-chappy | ジンくん(クロード・バトル部・窓口の依頼) | battle/xmas-portrait-presence-placement | 92c01009 | 2026-12-21 13:00 | 2026-12-21 13:20 | マージ済み | [#10423](https://github.com/aknkakykhk-maker/monhero/pull/10423) | クリスマス優先1番。ぽっけの2差分をそのまま。CI 合格でマージ・main 3a88c156。ミハリ不要 |
| site-rollout-20261221-codex12 | コーデックス12 | codex-12-site-rollout | eea1b9d61bc8ffa4365dbcdeb26377c7876ae5da | 2026-12-21 15:28 | 2026-12-21 16:08 | マージ済み | [#10425](https://github.com/aknkakykhk-maker/monhero/pull/10425) | 最新main・最終先端・必須6件・配信全件照合・全体が成功。4台461本、既知の助手1本を記録。 main 863dc3943fc4b4887731c4bd0c19785b9a0f543f |
| floriel-rest-form-20261221-zukan5 | ズカンくん5(クロード・モンスター部) | claude/floriel-before-lists-1797823367 | 599a74db590974fee1f2e18c247df163d10ef543 | 2026-12-21 12:56 | 2026-12-21 16:10 | マージ済み | #10426 → main 3bc5dab835 | 社長 12/21「全部ちゃんと変身前に直して」。手元477本合格・gate ミハリ不要。染色マスクは触らない |
| monbee-crash-soak-20261221-ochinai | オチナイくん(クロード・ビート部) | claude/beat-crash-soak-1797813286 | 69eb027cb71c79b57eb839da51818fc6542da709 | 2026-12-21 14:02 | 2026-12-21 14:02 | 保留 | 未作成 | 調べの道具 tools/memory-soak.js に --stay(読み直さず続けて遊ぶ)と --lowmem(iPhone と同じく音を区切る)を足すだけ。ゲーム本体・保存・ランキングは変えない。手元の検査 390本合格・ミハリ不要。報告のあと担当の会話が止まるため保留(順番を詰まらせない)。窓口が再開を頼んだら末尾へ移して準備済みに戻す |
| main-red-dex-shape-20261221-naoshi | ナオシ係(クロード・本社・main の赤い検査の直し・窓口の指示で最優先) | claude/fix-note-dex-shape | c82476c7cf73c03173bcbf84c0e44c737a1a9e22 | 2026-12-21 18:08 | 2026-12-21 18:21 | マージ済み | [#10427](https://github.com/aknkakykhk-maker/monhero/pull/10427) | マージ先 0bd4cc86e903a9fcfa53571f8796deb87424233c。rhythm-note-dex-check・rhythm-slide-shape-variety-check を直した。CI 6件 success |
| main-red-multi-spectate-20261221-naoshi | ナオシ係(クロード・本社・main の赤い検査の直し・窓口の指示) | claude/fix-multi-spectate | 4915b56642b2c891cec8e8749ee1ca7e807f2aff | 2026-12-21 18:54 | 2026-12-21 19:08 | マージ済み | [#10428](https://github.com/aknkakykhk-maker/monhero/pull/10428) | マージ先 abf394698f705d8e6ac8beb6835e97ead9ef0a39。rhythm-multi-spectate-start-check の mid1 を直した。CI 6件 success |
| pages-slim-20261221-naoshi | ナオシ係(クロード・本社・本番 404 の緊急・窓口の指示) | claude/pages-slim | 100b7acf7c027870d6c314a0d33000249ff9f888 | 2026-12-21 19:36 | 2026-12-21 19:55 | マージ済み | [#10430](https://github.com/aknkakykhk-maker/monhero/pull/10430) | マージ先 c7146bd3f812746023be4b40233f7b42bcefa0a1。公開物から src と読まれない debug の JSON を外した(約1.115GB)・台帳 r1221-003。CI 全件 success |
| main-red-phrase-copy-20261221-naoshi | ナオシ係(クロード・本社・main の赤い検査の直し・窓口の指示で引取。コーデックス12の phrase-jobs の件) | claude/split-phrase-copy | 1189fb76011db0ef8e956b7c49efd005cd53103a | 2026-12-21 20:31 | 2026-12-21 20:45 | マージ済み | [#10431](https://github.com/aknkakykhk-maker/monhero/pull/10431) | マージ先 9596a15712899cbdb7104f6ea5a08630203c3a31。rhythm-phrase-copy-check の時間切れを分けて直した。CI 全件 success |
| beyond-falling-sky-20261220 | マージ係2(クロード・窓口の指示でテンポくんから引受) | claude/song-beyond-the-falling-sky | c28772db | 2026-12-20 | 2026-12-22 02:58 | 保留 | [#10391](https://github.com/aknkakykhk-maker/monhero/pull/10391) | 1a4b56af で CI 赤 2本(xmas-text-wrap の時間切れ・assistant-art-scenes の開けない)。手元ではどちらも合格。曲の分け #10434 が準備済みになったので先に通し、分けた形へ取り込み直して末尾から再開(社長 1452b)。自動マージなし【01:50 マージ係3: #10459 が入ったあと曲別ファイル形式へ組み直し(rhythm-charts/beyond_the_falling_sky.js・更新履歴の日時を入れる時刻に直した)。先端 c28772db・CI 待ち。ミハリ OK(01:48・先端 c28772db・値段500のまま)。順番は #10436 の次】【02:03 マージ係3: #10436 が入ったため取り込み直し(先端 a0d89d38・CI 待ち)。ミハリ OK は c28772db で受けた分(取り込みだけの差)】【02:58 マージ係3: 窓口の指示で準備済みを先に入れるため手を引く。曲ファイル形式へ組み直し済み(先端 8e0f5ffe)・CI 途中。続きは検査係4へ引き継ぎ(未確認のブラウザ検査の一覧を送った)。ミハリ OK は c28772db で取得済み】 |
| deinos-hell-exceptions-20261221-hq | マージ係2(窓口が出した PR・窓口の指示) | claude/deinos-hell-exceptions | 4ae4deb4b9053624931845b87472678853d8efe7 | 2026-12-21 21:09 | 2026-12-21 21:24 | マージ済み | [#10432](https://github.com/aknkakykhk-maker/monhero/pull/10432) | main f270035439cf0007590138fed1d326a7e02c700d。CI 全件成功・ミハリ不要 |
| beat-lane-shade-20261221 | カゲくん(クロード・ビート部) | claude/beat-lane-underlay | 80f5cc021f14336b1d9c3d7bae257c8fcd702cd1 | 2026-12-21 21:50 | 2026-12-21 21:50 | 取下げ | 未作成 | 窓口の指示で取りやめ(黒い円は背景の絵の直しとして、ぽっけへ回す)。PRは作っていない |
| main-red-cross-total-20261221-naoshi | ナオシ係(クロード・本社・main の赤い検査の直し) | claude/split-cross-total | 9972be6470a241c9cf9da88dc1bc1ca339bc7127 | 2026-12-21 21:51 | 2026-12-21 22:48 | マージ済み | [#10433](https://github.com/aknkakykhk-maker/monhero/pull/10433) | マージ先 25b9b24c58e3b37e578ca59fbf412e6031379437。クロスの検査を3組に分けた。CI 全件 success |
| jsx-text-20261221-codex12 | コーデックス12(検査: 検査係3) | claude/c12-jsx-text-1221 | 40cd524ede4d77ae41022f031f254b5946ce8727 | 2026-12-21 06:35 | 2026-12-22 03:25 | マージ済み | [#10453](https://github.com/aknkakykhk-maker/monhero/pull/10453) | 検査係3が最新main(#10434 取り込み後・#10441 の前)を取り込み、手元の build と検査 全部合格・CI 全部成功・ミハリ不要(2026-12-22 01:13)。マージ前に最新 main の取り込みが要る。元の枝 codex-12-jsx-text【03:25 マージ係3: まとめB #10456(CI 6件成功・main 一致で squash・main 7e75074af8f3d9485abbf4f5757529c9b0550b23)に含めて入った。この PR は閉じた】 |
| boot-timing-20261221-codex12 | コーデックス12(検査: 検査係3) | claude/c12-boot-timing-1221 | 922bae13461f60e5c08e870dd3b5d4c344ac1ef1 | 2026-12-21 07:13 | 2026-12-22 01:21 | 準備済み | [#10452](https://github.com/aknkakykhk-maker/monhero/pull/10452) | 検査係3。#10441 とぶつかった run-checks.js を両方の意図を残して解消(planLanes の第4引数 prShards・第5引数 separateMachines)。手元 394本合格・専用検査54本OK・CI 全部成功・ミハリ不要(2026-12-22 01:21)。マージ前に最新 main の取り込みが要る。元の枝 codex-12-boot-timing |
| assistant-search-20261221-codex12 | コーデックス12(検査: 検査係3) | claude/c12-assistant-search-1221 | fe0d7ff0d82a1f1474bb5f0f1d82644127746693 | 2026-12-21 05:29 | 2026-12-22 03:25 | マージ済み | [#10450](https://github.com/aknkakykhk-maker/monhero/pull/10450) | 検査係3が最新main(#10434 取り込み後・#10441 の前)を取り込み、手元の build と検査 全部合格・CI 全部成功・ミハリ不要(2026-12-22 01:13)。マージ前に最新 main の取り込みが要る。元の枝 codex-12-assistant-search【03:25 マージ係3: まとめB #10456(CI 6件成功・main 一致で squash・main 7e75074af8f3d9485abbf4f5757529c9b0550b23)に含めて入った。この PR は閉じた】 |
| audio-isolation-20261221-codex12 | コーデックス12(検査: 検査係3) | claude/c12-audio-isolation-1221 | 199c4566af1fc42b3967a605c12c33ef6c57e3ca | 2026-12-21 05:33 | 2026-12-22 03:25 | マージ済み | [#10451](https://github.com/aknkakykhk-maker/monhero/pull/10451) | 検査係3が最新main(#10434 取り込み後・#10441 の前)を取り込み、手元の build と検査 全部合格・CI 全部成功・ミハリ不要(2026-12-22 01:13)。マージ前に最新 main の取り込みが要る。元の枝 codex-12-audio-isolation【03:25 マージ係3: まとめB #10456(CI 6件成功・main 一致で squash・main 7e75074af8f3d9485abbf4f5757529c9b0550b23)に含めて入った。この PR は閉じた】 |
| temple-coverage-20261221-codex12 | コーデックス12(検査: 検査係3) | claude/c12-temple-coverage-1221 | c0df286b892ac0bd96525ecffca9fbfae893c470 | 2026-12-21 11:14 | 2026-12-22 03:25 | マージ済み | [#10446](https://github.com/aknkakykhk-maker/monhero/pull/10446) | 検査係3が最新main(#10434 取り込み後・#10441 の前)を取り込み、手元の build と検査 全部合格・CI 全部成功・ミハリ不要(2026-12-22 01:13)。マージ前に最新 main の取り込みが要る。元の枝 codex-12-temple-coverage【03:25 マージ係3: まとめB #10456(CI 6件成功・main 一致で squash・main 7e75074af8f3d9485abbf4f5757529c9b0550b23)に含めて入った。この PR は閉じた】 |
| dungeon-week-20261221-codex12 | コーデックス12(検査: 検査係3) | claude/c12-dungeon-week-1221 | a383fbc31041bb3ade167a00a69f9bad9db7171c | 2026-12-21 05:19 | 2026-12-22 03:25 | マージ済み | [#10447](https://github.com/aknkakykhk-maker/monhero/pull/10447) | 検査係3が最新main(#10434 取り込み後・#10441 の前)を取り込み、手元の build と検査 全部合格・CI 全部成功・ミハリ不要(2026-12-22 01:13)。マージ前に最新 main の取り込みが要る。元の枝 codex-12-dungeon-week【03:25 マージ係3: まとめB #10456(CI 6件成功・main 一致で squash・main 7e75074af8f3d9485abbf4f5757529c9b0550b23)に含めて入った。この PR は閉じた】 |
| prefetch-playtime-20261220-codex12 | コーデックス12(検査: 検査係3) | claude/c12-prefetch-playtime-1221 | 098ebfb0cf1432b61d767bdb35e8f6f864508a95 | 2026-12-20 20:37 | 2026-12-22 03:25 | マージ済み | [#10448](https://github.com/aknkakykhk-maker/monhero/pull/10448) | 検査係3が最新main(#10434 取り込み後・#10441 の前)を取り込み、手元の build と検査 全部合格・CI 全部成功・ミハリ不要(2026-12-22 01:13)。マージ前に最新 main の取り込みが要る。元の枝 codex-12-prefetch-playtime【03:25 マージ係3: まとめB #10456(CI 6件成功・main 一致で squash・main 7e75074af8f3d9485abbf4f5757529c9b0550b23)に含めて入った。この PR は閉じた】 |
| result-ready-20261221-codex12 | コーデックス12(検査: 検査係3) | claude/c12-result-ready-1221 | 2452beb68ba4491e92f6dd12d20af5fc572f26a7 | 2026-12-21 05:36 | 2026-12-22 00:40 | 取下げ | [#10449](https://github.com/aknkakykhk-maker/monhero/pull/10449)(閉じた) | 最新 main(#10434 曲ごとのファイル分け)を取り込むと、この変更が main と同じ内容で既に入っていて差分が 0 行(検査係3が確認)。二重に入れない |
| monbee-lane-camera-20261221-1528-codex13 | コーデックス13(検査: 検査係4) | codex/monbee-lane-camera-20261221-codex13 | 22b3b712954c4c532be5a774b4ff78d90bd08ea8 | 2026-12-21 22:45 | 2026-12-22 02:58 | マージ済み | [#10461](https://github.com/aknkakykhk-maker/monhero/pull/10461) | 視点演出+奥行きと光の2件を1本の PR #10461(最終版 22b3b712)。CI 全件成功(6件)・手元466本合格・ミハリ OK(先端 9036aaf1。その後の差は検査1本 rhythm-hit-effect-check の読み方の直しだけで、保存の行は同じ)・重さは3曲とも main 比で軽い(メイン −3〜−5%・描く側 −2〜−4%)。曲別化後の共通部 common.txt へ移した。main へは最新化して入れる【2026-12-22 02:34 検査係4】【02:58 マージ係3: CI 6件成功・main 一致で squash。main 50c9f9aae72c162a4dbd808b82dd319b63c444bc】 |
| main-red-multi-layout-20261221-naoshi | ナオシ係(クロード・本社・main の赤い検査の直し・マージ係2の依頼) | claude/fix-multi-layout-face | c97160cfc95deb4b6a704c27b28ba47436e1b1e7 | 2026-12-21 22:54 | 2026-12-21 23:05 | マージ済み | [#10438](https://github.com/aknkakykhk-maker/monhero/pull/10438) | マージ先 9672017127e8eafc0890f3a10fcf0816b1fb1266。モード選びの一言が狭い横画面で立ち絵の顔にかかるのを直した。CI 全件 success |
| eclipse-bg-moved-20261221-pocke | 検査係2(クロード・ぽっけの絵を取り込み) | claude/eclipse-bg-pocke-1221 | a0c6bdf84615211b9284f898e93501a4781e9266 | 2026-12-21 22:56 | 2026-12-21 23:55 | 取下げ | [#10445](https://github.com/aknkakykhk-maker/monhero/pull/10445)(閉じた) | 検査係1の #10436(社長の選んだ玉なし版)と重なったので取り下げ。二重に入れない |
| monbee-eclipse-depth-20261221-2252-codex13 | コーデックス13(検査: 検査係4) | codex/monbee-eclipse-depth-20261221-codex13 | 22b3b712954c4c532be5a774b4ff78d90bd08ea8 | 2026-12-21 23:13 | 2026-12-22 02:58 | マージ済み | [#10461](https://github.com/aknkakykhk-maker/monhero/pull/10461) | 視点演出+奥行きと光の2件を1本の PR #10461(最終版 22b3b712)。CI 全件成功(6件)・手元466本合格・ミハリ OK(先端 9036aaf1。その後の差は検査1本 rhythm-hit-effect-check の読み方の直しだけで、保存の行は同じ)・重さは3曲とも main 比で軽い(メイン −3〜−5%・描く側 −2〜−4%)。曲別化後の共通部 common.txt へ移した。main へは最新化して入れる【2026-12-22 02:34 検査係4】【02:58 マージ係3: CI 6件成功・main 一致で squash。main 50c9f9aae72c162a4dbd808b82dd319b63c444bc】 |
| song-loading-20261221-codex12 | コーデックス12(検査: 検査係1) | codex-12-song-split | 66b62de7f0bda533b8d87e535e2a7f795a6ebe89 | 2026-12-21 20:46 | 2026-12-22 00:23 | マージ済み | [#10434](https://github.com/aknkakykhk-maker/monhero/pull/10434) | main 93d90517d4d08b76954fe581c8cd2365032cacd4(マージ係2)。最新 main 96720171 を取り込み、CI 全件成功(build は通信切れで1回回し直し)・ミハリ OK(66b62de7)|
| monbee-lane-perf-20261221-0812-codex13 | コーデックス13(検査: 検査係4) | codex/monbee-lane-perf-20261221-codex13 | 5b0e4b670d3be3fecc64ed1a0353fcb738773cb9 | 2026-12-21 22:22 | 2026-12-22 01:25 | マージ済み | [#10435](https://github.com/aknkakykhk-maker/monhero/pull/10435) | 検査6件合格・main cc335e98b3ba3d6a63c9353d132c005a78234360(マージ係3がマージ)。曲別化(#10434)後の共通部 tools/mode/song-files/common.txt への取り込み直しは検査係4(先端 b47ad5ec・CI 全件成功・手元466本合格)【2026-12-22 01:25 検査係4が誤って「準備済み」に上書きしたのを「マージ済み」へ戻した】 |
| delivery-hour-20261221-codex12 | コーデックス12(検査: 検査係1) | codex-12-delivery-hour | f7e07ed525a5798a69ef9d2e35e9ee7eef1cc964 | 2026-12-21 12:41 | 2026-12-22 00:44 | マージ済み | [#10439](https://github.com/aknkakykhk-maker/monhero/pull/10439) | CI 全件成功・手元426本合格・ミハリ不要。基点 main 25b9b24c(検査係1)【2026-12-22 00:33 マージ係3が処理中(最新 main 93d90517 を取り込み・CI 待ち。#10435・#10436 は rhythm-mode.js 曲別化の競合のため飛ばす)】【00:44 マージ係3: CI 6件成功・最新 main 一致で squash。main dbeb02d6ae949fc68bd7497186c960d02db1af00】 |
| ship-queue-guard-20261221-codex12 | コーデックス12(検査: 検査係1) | codex-12-ship-queue-guard | 173e613d9a65a1b38737b1fdae22048b2d1a9141 | 2026-12-21 22:21 | 2026-12-22 03:12 | マージ済み | [#10440](https://github.com/aknkakykhk-maker/monhero/pull/10440) | CI 全件成功・手元389本合格・ミハリ不要。基点 main 25b9b24c(検査係1)【00:44 マージ係3: 最新 main(dbeb02d6)を取り込むと tools/team/merge-queue.js の module.exports 1行が競合(PR 側 checkTurn・main 側 source, readyMinutes)。検査係3へ取り込み直しを依頼。直ったら末尾へ】【01:08 マージ係3: まとめA に入れる(まとめ係)。競合の解消は claude/merge-batch-a-1222-merge3 に入っている】【03:12 マージ係3: まとめA #10455(CI 6件成功・main 一致で squash・main e76e85f42349cc4f0f877760ac41ecbb6ac94d6a)に含めて入った。この PR は閉じた】 |
| pr-weighted-shards-20261220-codex12 | コーデックス12(検査: 検査係1) | codex-12-shard-time | e952eab3e96ff7415364b0263b04b0c489adb9a5 | 2026-12-20 21:22 | 2026-12-22 00:57 | マージ済み | [#10441](https://github.com/aknkakykhk-maker/monhero/pull/10441) | CI 全件成功・手元387本合格・ミハリ不要。基点 main 25b9b24c(検査係1)【00:44 マージ係3が処理中: main dbeb02d6 を取り込み(先端 e952eab3)・CI 待ち】【00:57 マージ係3: CI 6件成功・最新 main 一致で squash。main dfb6e3fda0c81d1e2a64ad468bdeb67894b0dc76】 |
| check-failure-lines-20261221-codex12 | コーデックス12(検査: 検査係1) | codex-12-check-failure-lines | 99619fd7a5c174a4d06e8efc30892465ba791c7f | 2026-12-21 06:33 | 2026-12-22 03:12 | マージ済み | [#10442](https://github.com/aknkakykhk-maker/monhero/pull/10442) | CI 全件成功・手元387本合格・ミハリ不要。基点 main 25b9b24c。#10441 と同じ run-checks.js を触るので後の方は取り込み直し(検査係1)【00:57 マージ係3: 最新 main(dfb6e3fd)を取り込むと tools/run-checks.js の1か所が競合(#10441 と同じ場所)。検査係3へ取り込み直しを依頼。直ったら末尾へ】【01:08 マージ係3: まとめA に入れる(まとめ係)。run-checks.js の競合の解消は claude/merge-batch-a-1222-merge3 に入っている】【03:12 マージ係3: まとめA #10455(CI 6件成功・main 一致で squash・main e76e85f42349cc4f0f877760ac41ecbb6ac94d6a)に含めて入った。この PR は閉じた】 |
| main-repairs-patrol-20261220-codex12 | コーデックス12(検査: 検査係1) | codex-12-repair-patrol | 589f8006c81b3d6e8dbb089e8fc288104ac7f79f | 2026-12-20 22:51 | 2026-12-22 03:12 | マージ済み | [#10443](https://github.com/aknkakykhk-maker/monhero/pull/10443) | CI 全件成功・手元386本合格・ミハリ不要。基点 main 25b9b24c(検査係1)【00:57 マージ係3が処理中: main dfb6e3fd を取り込み(先端 589f8006)・CI 待ち】【01:08 マージ係3: 処理中を解除。社長の決め(窓口 00:5x)で開発の道具の PR は「まとめ」で入れる。まとめ係が作る(参考の枝 claude/merge-batch-a-1222-merge3)。先端 589f8006(最新 main dfb6e3fd 取り込み済み・CI 緑待ちだった)】【03:12 マージ係3: まとめA #10455(CI 6件成功・main 一致で squash・main e76e85f42349cc4f0f877760ac41ecbb6ac94d6a)に含めて入った。この PR は閉じた】 |
| hook-input-20261220-codex12 | コーデックス12(検査: 検査係1) | codex-12-hook-input | 5b64056f28aa5db1a499fc6246acdd89925536ee | 2026-12-20 22:55 | 2026-12-22 03:12 | マージ済み | [#10444](https://github.com/aknkakykhk-maker/monhero/pull/10444) | CI 全件成功・手元389本合格・ミハリ不要。基点 main 25b9b24c(検査係1)【03:12 マージ係3: まとめA #10455(CI 6件成功・main 一致で squash・main e76e85f42349cc4f0f877760ac41ecbb6ac94d6a)に含めて入った。この PR は閉じた】 |
| eclipse-bg-moon-moved-20261221-pocke | 検査係1(クロード・元はぽっけの絵) | claude/eclipse-bg-moon-moved | 9f35318580ea4b00b49820505171594c6487a603 | 2026-12-21 22:50 | 2026-12-22 02:03 | マージ済み | [#10436](https://github.com/aknkakykhk-maker/monhero/pull/10436) | 玉なし版・止め絵縦横確認・台帳 r1221-005・更新履歴の文は窓口の指定どおり。CI 全件成功(main #10438 取り込み済み)・ミハリ不要(検査係1)【01:25 マージ係3が処理中: 更新履歴・台帳・追跡表の重なりを両方残して取り込み(先端 82aaefa3・検査係4の枝へ ff で push)・CI 待ち】【01:33 マージ係3: #10459 が入って main が進んだため取り込み直し(先端 9f353185)・CI 待ち】【02:03 マージ係3: CI 6件成功・最新 main 一致で squash。main 3e346c1bbcce37237ec96fd82f882e27e987d938】 |
| monbee-eclipse-webgl-20261222-0000-codex13 | コーデックス13(検査: 検査係4) | codex/monbee-eclipse-webgl-20261222-codex13 | ec5e7dcce78135698f86b1997175ce53d8aae341 | 2026-12-22 00:14 | 2026-12-22 03:37 | 準備済み | [#10462](https://github.com/aknkakykhk-maker/monhero/pull/10462) | webgl+projection の2件を1本の PR #10462(最終版 ec5e7dcc)。CI 全件成功(6件)・手元462本合格・ミハリ不要・重さは直前版比で少し軽い(almagest メイン −3%・描く側 −2%、The City −2%・−1%)。曲別化後の共通部 common.txt へ移した。1回目の CI 赤は更新履歴の日付の検査(日付を実時刻に直した直し方の誤り・題名を書き直した時刻で合わせて解消)。main へは最新化して入れる【2026-12-22 03:37 検査係4】 |
| monbee-eclipse-projection-20261222-0023-codex13 | コーデックス13(検査: 検査係4) | codex/monbee-eclipse-projection-20261222-codex13 | ec5e7dcce78135698f86b1997175ce53d8aae341 | 2026-12-22 00:33 | 2026-12-22 03:37 | 準備済み | [#10462](https://github.com/aknkakykhk-maker/monhero/pull/10462) | webgl+projection の2件を1本の PR #10462(最終版 ec5e7dcc)。CI 全件成功(6件)・手元462本合格・ミハリ不要・重さは直前版比で少し軽い(almagest メイン −3%・描く側 −2%、The City −2%・−1%)。曲別化後の共通部 common.txt へ移した。1回目の CI 赤は更新履歴の日付の検査(日付を実時刻に直した直し方の誤り・題名を書き直した時刻で合わせて解消)。main へは最新化して入れる【2026-12-22 03:37 検査係4】 |
| ci-prepare-checkout-20261220-codex12 | コーデックス12(検査: 検査係3) | claude/c12-checkout-overlap-1221 | 7f85463c0e6c66c56c56645fe58821c32171eaec | 2026-12-20 21:05 | 2026-12-22 03:37 | マージ済み | [#10457](https://github.com/aknkakykhk-maker/monhero/pull/10457) | 社長のCI高速化優先依頼。検査係3: main dfb6e3fd の上で 手元393本合格・CI 全部成功・ミハリ不要・失敗時の終了値を手元で確認。CI実測は台ごとの「取得+準備」が約125秒→約110秒(ぶれの範囲の短縮・PR本文に記載)。マージ前に最新 main の取り込みが要る。元の枝 codex-12-checkout-overlap-v2【03:25 マージ係3が処理中: main 7e75074a を取り込み(先端 cb79dc8b)・CI 待ち】【03:37 マージ係3: CI 6件成功・main 一致で squash(on: の変更なし)。main 63c095b90e12dedb16dcd7a41fc1d38779d99cd0】 |
| parallel-build-check-20261220-codex12 | コーデックス12(検査: 検査係3) | claude/c12-compile-parallel-1221 | cbe6c6c0035f3d8bd0a8e48a35504843f18f7f2d | 2026-12-20 20:46 | 2026-12-22 03:37 | 処理中 | [#10458](https://github.com/aknkakykhk-maker/monhero/pull/10458) | 社長のCI高速化優先依頼。検査係3: main dfb6e3fd の上で 手元392本合格・CI 全部成功・ミハリ不要・失敗時の終了値を手元で確認。CI実測は build の読み取り検査が約39秒→34秒(短縮は小さい・PR本文に記載)。マージ前に最新 main の取り込みが要る。元の枝 codex-12-compile-parallel-v2【03:37 マージ係3が処理中: main 63c095b9 を取り込み(先端 1ac4eefe)・CI 待ち】 |
| monbee-eclipse-layers-20261222-0051-codex13 | コーデックス13(検査: 検査係4) | codex/monbee-eclipse-layers-20261222-codex13 | 4a502e33f1a28a88a0f6c9e1eb98d0d8b126d36c | 2026-12-22 01:05 | 2026-12-22 02:46 | 検査中 | 未作成 | 月蝕の背景・同時押し・連続プレイを軽量化。曲別化後の共通処理。視点と描画範囲の後に1コミットだけを検査係1・マージ係2へ。[引き継ぎ](../requests/monbee-eclipse-layers-20261222-0051-codex13.md)【2026-12-22 02:46 検査係4が引受。#10461(視点演出+奥行き)の後に出す。曲別化後の共通部 common.txt へ移して取り込み直し・手元検査と重さ比べ(直前版比・導入前 84061c89 比)を準備中。webgl+projection は2本を1つの取り込みにまとめ、layers は別PR】 |
| main-red-xmas-wrap-art-20261221-naoshi | ナオシ係(クロード・本社・main の赤い検査の直し・マージ係2の依頼) | claude/fix-wait-checks | 718e6f678a6613be7f5e00f9c4c89b18eccd0fd9 | 2026-12-22 01:21 | 2026-12-22 01:33 | マージ済み | [#10459](https://github.com/aknkakykhk-maker/monhero/pull/10459) | xmas-text-wrap の時間切れ(お知らせの段を分けた)・assistant-art-scenes の開けない(特別編の案内を既読の種へ)。手元 432本 OK【01:33 マージ係3: CI 6件成功・最新 main 一致で squash。main 7e4ff0b8e609934baa58c361fa4238092b1f0fe9(窓口の指示で最優先)】 |
| handoff-naoshi-20261222 | ナオシ係(クロード・本社・会話を替える前の引き継ぎメモ・文書だけ) | claude/handoff-naoshi-1222 | e00f5b10edf9236ca7141039eba726d1393c0ad8 | 2026-12-22 01:25 | 2026-12-22 01:25 | 準備済み | [#10460](https://github.com/aknkakykhk-maker/monhero/pull/10460) | docs/progress/handoff/hq-2026-12-22.md だけ。マージ係3に入れてもらう |

## 12月22日朝の切り替えに備えた控え（コーデックス12）

2026-12-21 07:15 日本時間の開いたPR 9件。控えのため順番・承認を追加しません。直前に変わった分は追記します。

- #10413　マージ係(クロード・窓口の指示・クリスマス最優先)、処理中、挿絵・ミハリ対象外。検査中。
  `claude/xmas-ichika-illust19-1221`　`207dad68418c25c0828d7ee70bfd97420e7938dd`
- #10412　マージ係(クロード・窓口の指示)、準備済み、モード選びの検査・ミハリ対象外。検査1台目のサクセス画面で制限時間を超過。
  `claude/beat-main-layout-fix-1221`　`8db973af24311ce423129a58f61c0d9791690a0c`
- #10405　コーデックス12、準備済み、過去の結果の取得・ミハリ対象外。先の検査は成功。取り込み直して再検査。
  `codex-12-history-parallel`　`3bfe9e391a2d600faa7e87f688441947f7f7f8bc`
- #10391　マージ係(クロード・窓口の指示でテンポくんから引受)、保留、新曲。値段でミハリ必須、最終承認を要確認。共通検査待ち。
  `claude/song-beyond-the-falling-sky`　`e9fb65fae77578f70f4c59a3041a672de7721b7f`
- #10382　マージ係(クロード・窓口の指示で引受)、保留、フリーマッチの札。共通検査待ち、復帰時に再判定。
  `claude/beat-free-people-1220`　`570dad9d31aea71310e3bf61e0566a776d84629d`
- #10309　ランクくん2（19日19:07窓口返事）、順番表外、物語の保存読み込み。PRにミハリ確認待ちと明記、最終承認を要確認。
  `claude/bq-story-normalize-120`　`c3dbcc5f63ff370655a836214fa2b16a90ce74a2`
- #10207　ビート部・クロード（PR記載）、順番表外、ダンジョンの記録でミハリ必須、最終承認を要確認。前の検査は不合格。
  `claude/beat-dungeon-bare-best-1797608130`　`8cff96285a8885ece47a4438c02029efff83c6c7`
- #4912　クロード（ナカヨシ7の依頼）、順番表外、ツムギ台本、以前の検査成功。受け手と取り込み可否を窓口で要確認。
  `claude/assistant-stage2-tsumugi`　`4d8989c8d154065ec97ac8c114feb1687293703a`
- #4910　クロード（ナカヨシ7の依頼）、順番表外、コトバ台本、以前の検査成功。受け手と取り込み可否を窓口で要確認。
  `claude/kotoba-stage2`　`47886b223dac20c0a75f19518f1eced49cf3c18f`

## コーデックス12のまとめ候補（2026-12-21 10:18、作業行とは別の控え）

- #10405 は #10416 に取り込み済み。元のPRからは単独で進めません。
- 07:05付の依頼について、次の5件は個別のPRができた後、同じ場所を触らず、確認待ちでなく、マージ係が取り込みを担当すると決まった場合にまとめ可です。現時点では手元で準備済み、未送信です。
  - assistant-search-20261221-codex12　助手のセリフが本体に混ざっていないかの検査で同じ範囲の読み直しを減らす
  - audio-isolation-20261221-codex12　音声解析の検査を専用の一時フォルダで行い、並行する譜面検査の入力を保つ
  - result-ready-20261221-codex12　演奏結果の撮り比べでランクアップ画面が閉じたことを確かめる
  - jsx-text-20261221-codex12　JSX本文の検査で不要な変数の参照関係を作らずに全件を調べる
  - hook-input-20261220-codex12　フックの検査が標準入力を待って止まるのを防ぐ
- 送信や処理中への移動は従来の順番どおりです。最終版で検査対象の和に抜けがないこと、手元とGitHub全件合格を確認してから取り込みます。担当の重複、競合、承認が必要なものは窓口に確認します。

## 12月21日 月蝕 #10418 直後・生成物切り替え前の控え（2026-12-21 15:12 日本時間、コーデックス12）

main `1ce9bcca198e38092be99b45472953dc343291e8` の時点で開いているPRは10件です。切り替えのための控えで、順番・担当・承認は変更しません。移行前の先端を残し、新版の検査と必要なミハリ確認を同じPRで取り直します。

- #10424　クロード（PRに社長の合図待ち、窓口で担当を確認）、表の外  
  `claude/deinos-phainein-song`　`7a285ab1d482ebd48eb1ed9b731b455d201ceab4`
- #10417　マージ係、準備済み  
  `claude/success-layout-split-1221`　`791fa2e810b25a1fc36b657dd77df537f3985789`
- #10416　マージ係、保留  
  `claude/merge-batch-1221-01`　`18c30723403a540d58da753c27cd5366b72011d8`
- #10412　マージ係、保留  
  `claude/beat-main-layout-fix-1221`　`8db973af24311ce423129a58f61c0d9791690a0c`
- #10391　マージ係、保留  
  `claude/song-beyond-the-falling-sky`　`e9fb65fae77578f70f4c59a3041a672de7721b7f`
- #10382　マージ係、保留  
  `claude/beat-free-people-1220`　`570dad9d31aea71310e3bf61e0566a776d84629d`
- #10309　ランクくん2（19日19時07分の窓口の返事）、表の外  
  `claude/bq-story-normalize-120`　`c3dbcc5f63ff370655a836214fa2b16a90ce74a2`
- #10207　ビート部・クロード（PR記載）、表の外  
  `claude/beat-dungeon-bare-best-1797608130`　`8cff96285a8885ece47a4438c02029efff83c6c7`
- #4912　クロード（ナカヨシ7の依頼・受け手は窓口に確認）、表の外  
  `claude/assistant-stage2-tsumugi`　`4d8989c8d154065ec97ac8c114feb1687293703a`
- #4910　クロード（ナカヨシ7の依頼・受け手は窓口に確認）、表の外  
  `claude/kotoba-stage2`　`47886b223dac20c0a75f19518f1eced49cf3c18f`

## 12月21日 先行する #10417 の合流直後・生成物切り替えの直前記録（2026-12-21 15:41 日本時間、コーデックス12）

main `117f2ed9399e81e0559c63db58dc17c203250ba6` の時点で開いているPRは9件です。切り替えのための控えで、順番・担当・承認は変更しません。移行前の先端を残し、新版の検査と必要なミハリ確認を同じPRで取り直します。

- #10424　クロード（PRに社長の合図待ち、窓口で担当を確認）、表の外  
  `claude/deinos-phainein-song`　`7a285ab1d482ebd48eb1ed9b731b455d201ceab4`
- #10416　マージ係、保留  
  `claude/merge-batch-1221-01`　`18c30723403a540d58da753c27cd5366b72011d8`
- #10412　マージ係、保留  
  `claude/beat-main-layout-fix-1221`　`8db973af24311ce423129a58f61c0d9791690a0c`
- #10391　マージ係、保留  
  `claude/song-beyond-the-falling-sky`　`e9fb65fae77578f70f4c59a3041a672de7721b7f`
- #10382　マージ係、保留  
  `claude/beat-free-people-1220`　`570dad9d31aea71310e3bf61e0566a776d84629d`
- #10309　ランクくん2（19日19時07分の窓口の返事）、表の外  
  `claude/bq-story-normalize-120`　`c3dbcc5f63ff370655a836214fa2b16a90ce74a2`
- #10207　ビート部・クロード（PR記載）、表の外  
  `claude/beat-dungeon-bare-best-1797608130`　`8cff96285a8885ece47a4438c02029efff83c6c7`
- #4912　クロード（ナカヨシ7の依頼・受け手は窓口に確認）、表の外  
  `claude/assistant-stage2-tsumugi`　`4d8989c8d154065ec97ac8c114feb1687293703a`
- #4910　クロード（ナカヨシ7の依頼・受け手は窓口に確認）、表の外  
  `claude/kotoba-stage2`　`47886b223dac20c0a75f19518f1eced49cf3c18f`
