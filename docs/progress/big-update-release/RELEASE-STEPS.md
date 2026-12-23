# 公開の PR(印を全部入れる)の手順 — 下書き

2026-12-23 イッシンくん2。**出すのは窓口の合図の後。** 一緒に出す物の表は [`README.md`](README.md)、総点検の残りは [`OVERALL-LEFT.md`](OVERALL-LEFT.md)。
目標は 12/24 20:00 より前。CI が1回40〜55分・公開が約10分・赤が1回出ることを見て、**16:30 までに印の PR を出す**。

## 1. 出す前にそろえる物(1つでも欠けたら出さない)

| 物 | 確かめ方 |
| --- | --- |
| 下の「main に入れる物」が全部入っている | `node tools/boot/big-update-release-check.js`(9つの印が「切」・「まだ main に無い」はボタンの音だけ) |
| 対戦前の VS を軽くする直し(タクジョウくん2)が入っている | 横の重さが、いまの本番以下 |
| 重さが、いまの本番以下 | 起動の時間・本体の大きさ・主な画面。測った数字を PR に書く |
| **SINGULARITY と演奏画面の強化を、社長の iPhone で測っている** | 今の本番以下の重さ。印を入れる前に必ず(窓口 12/23) |
| iPhone の実機で1度見ている | 社長か窓口。デバッグ設定「新しいホームを見る」 |

main に入れる物: 組1 カード / 組2 もらう演出・神殿・助手ライフ(#10621)/ 組3 画面の直し / ビートの画面(キョクメンくん)/ 染色(#10593)/ 技の演出(#10580)/ モンサクと新しい助手3人(#10585)/ スタート画面とロード画面 / お知らせの画面(`claude/news-screen-refresh-20261223`。#10620 は書き方の決まりで、別の物)/ ビートの演奏(#10587・#10601・`claude/beat-slide-rise-1223`・`claude/beat-light-polish-1222`)。**c73bcb61 は印の前に必須で、`beat-light-polish-1222` にだけある**

## 2. 印の PR を作る

最新の main から枝を切り、この順に。

1. 印を真にする(9つ全部。4つの本体の印と、ビートの5つ)

   | 印 | 場所 |
   | --- | --- |
   | `HOME_REFRESH_PUBLIC_RELEASE` | `src/parts/17-release-changelog-login-missions.jsx` |
   | `RELEASE_FLAGS.monsucBeta4` | `src/parts/17-release-changelog-login-missions.jsx` |
   | `BATTLE_FX_BOOST_PUBLIC_RELEASE` | `src/parts/17-release-changelog-login-missions.jsx` |
   | `DYE_V2_OPEN` | `data/ally-monsters.js` |

   | `RHYTHM_SINGULARITY_RELEASE`・`RHYTHM_CLEAR_VIEW_RELEASE` | `tools/mode/song-files/common.txt`(`data/rhythm-mode.js` は作られる物なので直さない) |
   | `RHYTHM_HUD_LOOK_RELEASE` | `src/parts/30-rhythm-hud-look.jsx` |
   | `RHYTHM_LIGHT_RELEASE`・`RHYTHM_SCENE_LIGHT_RELEASE` | `src/parts/17-release-changelog-login-missions.jsx` |

   **触らない印**: `BEAT_QUEST_RELEASE`・`ASSISTANT_COSTUME_PUBLIC_RELEASE`・`TACTICS_MODE_PUBLIC_RELEASE`
2. 印の無い物を取り込む: ボタンの音 `claude/ui-se-release`(オンガクくんに、main を取り込んだ先端をもらう)と、効果の直し #10553(スミズミくん)
3. 更新履歴とヘルプを書く。文は窓口へ。時刻は公開の実時刻(`TZ=Asia/Tokyo date '+%Y-%m-%d %H:%M'`)。ボタンの音の枝に入っている項目の時刻も直す
4. 絵を撮り直す(約5分・ほかの重い作業と同時に回さない)。**道具は枝 `claude/monsuc-release-prep-20261223` の物を使う**(前の道具は前の版の画面が写る)
   - 印を真にして `node tools/build.js` → `node tools/success/monsuc-aid-guide-shoot.js` → `node tools/build.js` → `node tools/image-asset-check.js` → `node tools/help-guide-check.js`
   - `tools/success/monsuc-aid2-check.js` の「印 monsucBeta4 が入っている(公開の日まで切)」の1行を、「入っている」が正しい側へ向きを替える。検査は消さない。**ミハリへの頼みに書く**
5. ビルドと検査

   ```
   node tools/build.js
   node tools/boot/big-update-release-check.js     全部「入」になる
   node tools/run-checks.js --changed
   node tools/ctx.js gate
   ```
   印を入れた後に、名指しで必ず回す物:
   - ヘルプの文: `help-live-flags-check`・`help-render-check`
   - 前に印を入れた形で落ちて直した物: `home-screen-guide`・`battle-mode-card-fit`・`battle-system-fit`・`item-temple-guard`
   - 印を入れた形でまだ結果が無い物(12/23 は時間切れ): `success-layout-check` と、その `-ip`・`-land`・`-small`
6. 新しい絵と音が、ダウンロードの一覧(asset-manifest)へ戻ったことを確かめる。印が切の間は `build-asset-manifest.js` の `REFRESH_ONLY_RE` が外している
7. `node tools/ctx.js ci-turn push "大型アップデート(公開の印を入れる)" --body-file <本文>`。急ぎなら `--urgent "<理由>"`
8. ミハリ3に先端を渡して、必須の確認をもらう。**確認の後に中身を足したら、もう1度見せる**

## 3. 窓口が SQL を流す(マージの前)

| 順 | SQL | 何のため |
| --- | --- | --- |
| 1 | `docs/sql/monsuc-rank/MONSUC_RANK_BETA4_REOPEN_APPLY.sql` | モンサクのランキングを β4 で開く |
| 2 | `docs/sql/rankings/RHYTHM_SINGULARITY_DIFFICULTY_APPLY.sql` | 難易度 SINGULARITY の記録を受け取る(#10601 の枝にある) |

1 は枝 `claude/monsuc-new-aids-plan` にある(ミハリ3が中身を確認済み。確かめ用の `…_REOPEN_VERIFY.sql` も同じ所)。**前からある `MONSUC_RANK_BETA4_APPLY.sql` とは別の物。取り違えない。**

## 4. マージと、その後

1. CI が全部緑・ミハリ OK・SQL 済み・社長の合図、の4つがそろったらマージ係10がマージする
2. 公開は約10分。本番の `version.json` が新しくなったのを見る
3. 本番で見る所: ホーム → 5つのタブ → モンヒロバトルの始め方 → 神殿の儀式 → モンサク → 染色 → ボタンの音。縦と横の両方
4. 困った時: 印を全部偽に戻す PR を出せば、前の見た目に戻る(前の画面の部品は残してある)。ボタンの音と #10553 には印が無いので、この2つだけは戻す時に取り消しが要る

## 5. 窓口の決め(12/23)

- モンヒロビート(演奏画面の強化・SINGULARITY・見やすい視点・上がる/下がるスライド・演奏の初めの設定)も、この PR で一緒に出す
- #10553 は、この PR に一緒に入れる
- `claude/monsuc-tsuika-show` は単独で入れない(印が無く、すぐ見た目が変わる)
