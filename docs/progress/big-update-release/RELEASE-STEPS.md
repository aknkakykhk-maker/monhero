# 公開の PR(印を全部入れる)の手順 — 下書き

2026-12-23 イッシンくん2。**出すのは窓口の合図の後。** 一緒に出す物の表は [`README.md`](README.md)、総点検の残りは [`OVERALL-LEFT.md`](OVERALL-LEFT.md)。
目標は 12/24 20:00 より前。CI が1回40〜55分・公開が約10分・赤が1回出ることを見て、**16:30 までに印の PR を出す**。

## 1. 出す前にそろえる物(1つでも欠けたら出さない)

| 物 | 確かめ方 |
| --- | --- |
| 下の「main に入れる物」が全部入っている | `node tools/boot/big-update-release-check.js`(4つの印が「切」・「まだ main に無い」はボタンの音だけ) |
| 対戦前の VS を軽くする直し(タクジョウくん2)が入っている | 横の重さが、いまの本番以下 |
| 重さが、いまの本番以下 | 起動の時間・本体の大きさ・主な画面。測った数字を PR に書く |
| iPhone の実機で1度見ている | 社長か窓口。デバッグ設定「新しいホームを見る」 |

main に入れる物: 組1 カード / 組2 もらう演出・神殿・助手ライフ(#10621)/ 組3 画面の直し / ビートの画面(キョクメンくん)/ 染色(#10593)/ 技の演出(#10580)/ モンサクと新しい助手3人(#10585)/ スタート画面とロード画面 / お知らせの画面(#10620)

## 2. 印の PR を作る

最新の main から枝を切り、この順に。

1. 印を真にする(4つ全部)

   | 印 | 場所 |
   | --- | --- |
   | `HOME_REFRESH_PUBLIC_RELEASE` | `src/parts/21-home-refresh-nav.jsx` |
   | `RELEASE_FLAGS.monsucBeta4` | `src/parts/17-release-changelog-login-missions.jsx` |
   | `BATTLE_FX_BOOST_PUBLIC_RELEASE` | `src/parts/17-release-changelog-login-missions.jsx` |
   | `DYE_V2_OPEN` | `data/ally-monsters.js` |

   **触らない印**: `BEAT_QUEST_RELEASE`・`ASSISTANT_COSTUME_PUBLIC_RELEASE`・`TACTICS_MODE_PUBLIC_RELEASE`・ビートの演奏画面の強化の印
2. 印の無い物を取り込む: ボタンの音 `claude/ui-se-release`(オンガクくんに、main を取り込んだ先端をもらう)と、効果の直し #10553(スミズミくん)
3. 更新履歴とヘルプを書く。文は窓口へ。時刻は公開の実時刻(`TZ=Asia/Tokyo date '+%Y-%m-%d %H:%M'`)。ボタンの音の枝に入っている項目の時刻も直す
4. 絵を撮り直す: `node tools/success/monsuc-aid-guide-shoot.js`(助手の特別な力のヘルプの絵)
5. ビルドと検査

   ```
   node tools/build.js
   node tools/boot/big-update-release-check.js     全部「入」になる
   node tools/run-checks.js --changed
   node tools/ctx.js gate
   ```
6. 新しい絵と音が、ダウンロードの一覧(asset-manifest)へ戻ったことを確かめる。印が切の間は `build-asset-manifest.js` の `REFRESH_ONLY_RE` が外している
7. `node tools/ctx.js ci-turn push "大型アップデート(公開の印を入れる)" --body-file <本文>`。急ぎなら `--urgent "<理由>"`
8. ミハリ3に先端を渡して、必須の確認をもらう。**確認の後に中身を足したら、もう1度見せる**

## 3. 窓口が SQL を流す(マージの前)

| 順 | SQL | 何のため |
| --- | --- | --- |
| 1 | `docs/sql/monsuc-rank/MONSUC_RANK_BETA4_REOPEN_APPLY.sql` | モンサクのランキングを β4 で開く |
| 2 | `docs/sql/rankings/RHYTHM_SINGULARITY_DIFFICULTY_APPLY.sql` | 難易度 SINGULARITY の記録を受け取る(#10601 の枝にある) |

`MONSUC_RANK_BETA4_REOPEN_APPLY.sql` は、12/23 10:57 の時点で main にも #10585 の枝にも見つからない。**流す前に、置き場所を窓口に確かめる。**

## 4. マージと、その後

1. CI が全部緑・ミハリ OK・SQL 済み・社長の合図、の4つがそろったらマージ係10がマージする
2. 公開は約10分。本番の `version.json` が新しくなったのを見る
3. 本番で見る所: ホーム → 5つのタブ → モンヒロバトルの始め方 → 神殿の儀式 → モンサク → 染色 → ボタンの音。縦と横の両方
4. 困った時: 4つの印を偽に戻す PR を出せば、前の見た目に戻る(前の画面の部品は残してある)。ボタンの音と #10553 には印が無いので、この2つだけは戻す時に取り消しが要る

## 5. 決まっていない事(窓口に聞く)

- **SINGULARITY と、演奏の初めの設定(r1223-043)を、この PR で一緒に出すか。** r1222-058 ではモンヒロビートは「別に出す」。一方で r1223-043 は「大型アップデートの日から」で、SQL も公開の前に流す物に入っている。一緒なら、印 `RHYTHM_SINGULARITY_RELEASE` を2章の表と `big-update-release-check.js` に足す
- #10553 を印の PR に入れるか、先に main へ入れるか。印が無いので、入れた時点で公開される
