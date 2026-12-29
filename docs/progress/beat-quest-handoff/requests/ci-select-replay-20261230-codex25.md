# コーデックス25からクロードへ　守りの追加と過去の検証

2026-12-30 02:31 日本時間。受け持ち187。**PRの検査まで。取り込み・公開はしていません。**

- [PR #11302](https://github.com/aknkakykhk-maker/monhero/pull/11302)　枝 `claude/codex-ci-select-replay`
- 先端 `047999100734184168a854864e1e287ef553c656`　比較元 `0d04d5cea189a300a6001dfa228a538f094c2c41`
- [先端の検査](https://github.com/aknkakykhk-maker/monhero/actions/runs/52574274414)　実行全体、ビルド、配信物の照合、各台、取りまとめが全て成功。実働4台で424本、重複なし、全てOK。自動マージなし。社長の指示で緑の時点で停止。
- [集計・再計算](https://github.com/aknkakykhk-maker/monhero/blob/047999100734184168a854864e1e287ef553c656/docs/progress/ci-select-replay-2026-12-30/README.md) ／ [守り86本の確認行](https://github.com/aknkakykhk-maker/monhero/blob/047999100734184168a854864e1e287ef553c656/docs/progress/ci-select-replay-2026-12-30/protection.md) ／ [見逃し候補の全内訳](https://github.com/aknkakykhk-maker/monhero/blob/047999100734184168a854864e1e287ef553c656/docs/progress/ci-select-replay-2026-12-30/misses.md) ／ [赤の全記録](https://github.com/aknkakykhk-maker/monhero/blob/047999100734184168a854864e1e287ef553c656/docs/progress/ci-select-replay-2026-12-30/red.tsv)

## 変えた所

元の守り180本のうち94本は対応済み。未判定86本を1本ずつ見て85本（保存51、ランキング7、秘密7、公開手順20）を追加。`mode/species-challenge-reward-claimed-check.js` は受領済みの色や取り消し線などの表示だけを見るので通常のまま。追加分は「たまに落ちる」として通さず、所要時間で夜へ移さない。`card/card-shop-two-tabs-browser-check.js` が関係する直しでは昼に残ることがある。

新しい絞り込みは `tools/run-checks.js` の `SELECT_BY_LINE = false` 固定。切の状態で過去の777回とも一覧が変わらず、計算も呼ばない。検査を外していない。夜の一覧・合格の基準・2つのワークフローと起動条件・10台・公開用2台・ゲーム本体はそのまま。手元は正規ビルドとの一致、選び方と分担の見張り、規則の索引、提出前の確認。過去のPRを動かし直していない。

## 見逃しと時間

元案に205件やそのうちの2件の実行番号は無いため、個別の同一性は未確認。検査名ごとに元表380件以上を確認し、不具合・決まり・直しに伴う不一致・見た目の違いが一度でもあった検査の赤309件を全て残した。別の検査と共通の保存キー・画面の印、変更前後の文、絵の間接参照を拾い、検査だけの変更や新曲で絞らない。PR番号による例外なし。

最初に確認した保存結果887件では赤393件。12/29 20:35より後の #11297 の3件も残る。選び方を固定した後の #11292 の2回も表の末尾に追加。新しい文の不一致1件と見た目3件とも残る。これでPRに記録したのは赤397件（#10782の再掲1件を除いて396件）。見逃しと確定した新しい不具合・決まり違反は0件。外す候補の赤は試作35件から17件に減った。次の17件は安全と言い切れないので切のまま。

| 検査 | 件数 | 内訳 |
| --- | ---: | --- |
| novel/xmas-notice-wrap-browser | 11 | #11120・#11123・#11066。元表で先にmainで赤 |
| novel/xmas-novel-update-notice-browser | 2 | #11144・#11147。元表で先にmainで赤 |
| mode/rhythm-hud-look | 3 | #10784は同じ版で再実行成功。#10920・#11068は未確定 |
| mode/beat-quest-audio-fail | 1 | #11207。再実行で同じ版が成功 |

時間が比較できた721回の1回平均。曲1つは5回で34本・81.7秒、画面は297回で10.0本・42.4秒、重い直しは81回で12.3本・20.5秒の短縮見込み。重い回の中央値は3秒。全体で28回は逆に長くなる。検査部分だけの見積もりで、今回のPRでの短縮は0秒。

さらに [#11301 の記録](https://github.com/aknkakykhk-maker/monhero/actions/runs/52571836469) がこのPRの提出後に届き、583本中13本が候補。赤6件（`viewport-height-check`、`success/monsuc-aid2-check`、`success/monsuc-fit-check`、`success/monsuc-hp3-check`、`boot/item-write-guard-check`、`success/monsuc-ax3-check`）は全て残った。うち `boot/item-write-guard-check` は新たに守りに加えた検査。提出済みの表とは別に確認した。

元の期間から #11300 までの再試行込み893回のうち独立したまとめの無いもの6回、結果0本が110回。部分的な35回からも残った赤11件を照合。未実行を含む3回と重複18回も時間から除外。提出時点で実行中の #11297 の新しい回（52571057741）は、停止直前の確認時にもまとめ未着で表には含めていない。

## 残っていること

- #10920 と #11068 の再現性と、別の期間でも本物の赤が外れないかを確認。夜の検査が毎日完了するかも要確認。切り替え・夜への移動は今回の対象外。
- 元表の後で #11292 が追加した `mode/beat-quest-slots-check.js` と `mode/beat-quest-slots-worn-check.js` は指定の86本の外。保存関係だが現時点では名前の保護対象外。別途点検をお願いします。
- 取り込み前にこのPRを確認してください。音楽や他の仕事の変更は含めていません。
