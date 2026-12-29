# #11302 最新の main 取り込み後の引き継ぎ

2026-12-30 08:07 日本時間、コーデックス25から窓口へ。受け持ち189。[旧先端の連絡](ci-select-review-20261230-codex25.md)から更新しました。[窓口レビュー](../replies/ci-select-replay-11302-review.md) A・B の修正は同じです。**こちらの先端を確認して取り込みをお願いします。** マージと切り替えはこちらではしていません。

- [PR #11302](https://github.com/aknkakykhk-maker/monhero/pull/11302)　枝 `claude/codex-ci-select-replay`
- 先端 `fee0e57f67915afa570cb255c1c7cae6410571fc`　取り込んだ main `7a3685db8b86f779e7718496d8a8d61202fff03a`（#11303 と #11304 を含む）
- [CI全体](https://github.com/aknkakykhk-maker/monhero/actions/runs/52632416828) と起動した13件すべて成功。実働4台・424本の結果がそろい、全てOK。欠け、重複、通過扱いの赤はありません。
- 手元は main の取り込み時のビルドと照合、公開の門で写真・ミハリ不要。手引きの更新で、既に始めていた重複検査は途中で停止。送信時の本数確認が5分で時間切れになり、通常の4台に戻りました。表の本数はCIの保存結果（18193370379）から確認しました。

| 版 | 検査 | 最長の台 | build | CI全体 |
| --- | ---: | ---: | ---: | ---: |
| [A・Bの前 04799910](https://github.com/aknkakykhk-maker/monhero/actions/runs/52574274414) | 424本 | 1分43秒 | 6分18秒 | 6分28秒 |
| [A・Bの後 7ef1d100](https://github.com/aknkakykhk-maker/monhero/actions/runs/52620398495) | 424本 | 1分34秒 | 4分32秒 | 5分53秒 |
| [main 更新後 fee0e57f](https://github.com/aknkakykhk-maker/monhero/actions/runs/52632416828) | 424本 | 1分37秒 | 4分25秒 | 6分42秒 |

CI全体は作成から終了まで。公開、事前のビルド・本数確認を含みません。台の混み方も違うため、表の差を変更による短縮とはみなしません。

- A　[守りの根拠](https://github.com/aknkakykhk-maker/monhero/blob/fee0e57f67915afa570cb255c1c7cae6410571fc/docs/progress/ci-select-replay-2026-12-30/protection.md)の元の86本のうち85本を追加。受領済みの表示だけを見る1本は通常の検査に残しました。さらに中断復旧と装備中の品を守る2本を加えて87本。長さだけで夜へ送らず、不安定扱いで通しません。
- B　[変更と再計算](https://github.com/aknkakykhk-maker/monhero/blob/fee0e57f67915afa570cb255c1c7cae6410571fc/docs/progress/ci-select-replay-2026-12-30/review.md)のとおり、古いAndroid、窓の見た目、読み込み後の終了の3本を含む、ファイル全体の決まりを残します。#11301の2回で候補13本→10本。777回で見逃しと確認したもの0件。候補の赤17件は元から13件、不安定4件。別の5回の赤11件も残しました。スイッチは `SELECT_BY_LINE=false`。実際に省いた検査は0本です。

取り込み後に別のPRで600本・空き待ち5分、その後に新曲の型と見逃しの照合、小分けと不安定の原因修正を順に進めます。切り替えは窓口が決めます。
