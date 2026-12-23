# ミハリへの確認の頼み: 新しい助手3人と β4(枝 `claude/monsuc-new-aids-plan`)

先端の番号は、頼む時の文に全部の桁で書く。

## 1. 土台

- main は `d715b191f157c37eab107b9d5cf623267923ec9a` まで。その上に #10585 の控え `claude/success-wood-rooms-20261222-review`(`e3644ace4fa7307fc461d4fee9dcc8965c86c86f`。#10583 の全画面の一新も入っている)、総点検の4つ `claude/monsuc-overall4-20261223`、`claude/monsuc-tsuika-show` を重ねてある
- この枝だけの差分を見る時: `git diff origin/claude/monsuc-overall4-20261223...origin/claude/monsuc-new-aids-plan`

## 2. 保存

新しいキーは3つ。どれも今までのキーの β4 版で、前のキーは読み書きとも変えない。

| キー | 形 | 無い時・壊れた時 |
|---|---|---|
| `mh_monsuc_record_beta4_v2` | 記録帳。`mh_monsuc_record_v1` と同じ `{ v:1, list:[…200件まで], total }` | 空の記録帳(`R.parse`)。壊れた行だけ外す。読めない・書けない時は引退を済ませず、もう1度できる |
| `mh_monsuc_rank_pending_beta4_v1` | 登録待ちの配列(50件まで)。1件 = 送る中身 + `raw_id` | 空の配列。版の合わない行は送らず・数えず、消さずに残す |
| `mh_monsuc_rank_sent_beta4_v1` | 送れた育成の `run_id` の配列(新しい50件) | 空の配列。文字でない物は外す |

前からあるキーに足した項目:

- `mh_monsuc_meta_v1` の `beta4v11: { best, best3 }`(β4 の自己ベスト)。無ければ空。β1〜3 の `best`・`best3` は β4 では書き換えない。引退の数・優勝した大会・称号は全部の版で共有
- 途中の育成 `mh_monsuc_run_v1` の `a2`(新しい助手の仕組み)・`rankBeta: 4`。無い育成には付かない。壊れた所は「まだ使っていない形」に直す(`restore`)。版に矛盾があれば `rankInvalid: 1` を付け、育成は続けられるがランキングへは送らない

2026-12-21 に取り下げた最初の β4(版10)が書いた `mh_monsuc_meta_v1` の `beta4` と `mh_monsuc_record_beta4_v1` は、控えとして残す。画面では読まない・消さない。版10の続きを引退させた分だけ、前と同じ `mh_monsuc_record_beta4_v1` へ足す(ミハリ3 の指摘で分けた・検査は `monsuc-beta4-record-check`)。

バックアップ: `mh_` で始まるキーは全部入るので、3つとも書き出し・復元に入る。はじめての人の印・1度だけの印ではないので、消す一覧には足していない。一度きりの移行は無い。

## 3. ランキング

- 送り先は関数 `monsuc_rank_submit_beta4`(β4 の育成だけ)。`26-supabase.jsx` の書き込みの一覧にも足してある
- 送る項目は今までと同じ形: `run_id`・`user_name`・`child_name`・`species`・`lineage`・`dye`・`stats`・`techs`・`tech_detail`・`cap_detail`・`apt_detail`・`lv`・`loyal`・`pop`・`engine_version`(β4 は 11)・`rank_beta`(4)・`coach`
- `a2` を持つ育成は、β1〜3 の枠へは送らない。取り下げた最初の β4(版10)は送らず、消さない
- SQL: `docs/sql/monsuc-rank/MONSUC_RANK_BETA4_REOPEN_APPLY.sql`(`supabase/migrations/202612220001_monsuc_rank_beta4_reopen.sql` と同じ中身)。確かめる SQL は `…_REOPEN_VERIFY.sql`
  - する事は2つ: β4 の登録を版11以上に絞る / 止めてあった送信口を開ける。表・見え方・今ある行・β1〜3 は変えない
  - **まだ流していない。** 公開の日に窓口が流す。流す前に印だけ入れても、記録は登録待ちに残り、流した後に送られる

## 4. 公開の印

`RELEASE_FLAGS.monsucBeta4`(`17-release-changelog-login-missions.jsx`)。この枝では切のまま。

- 切: 新しく始める育成は β3 のまま。助手は3人、画面・計算・送り先も今のまま
- 入: 新しく始める育成が β4(版11)になる。助手6人・みゅあ・あつ・ききの新しい強さ・木の画面・ライバル1人・お願い・新しい効果音・送りの短縮が、まとめて入る
- 入にしたあとも、途中の β3 の育成は β3 の計算と送り先のまま終わる

## 5. 検査

緩めた検査・合格の線を変えた検査は無い。変えた物は次のとおり。

- 足した: `monsuc-aid2-check`・`monsuc-aid2-browser-check`・`monsuc-beta4-engine-check`・`monsuc-beta4-record-check`・`monsuc-beta4-sql-check`・`monsuc-tsuika-show-check`
- 中身を増やした: `monsuc-rank-check`(⑬ β4)・`monsuc-xmas-season-check`(β4 でも行事が消えない)・`success-script-check`(新しい台本4つ)・`saved-value-lock.json`(新しいキー3つ)
- `monsuc-tsuika-show-check` は、対象の行を木の画面だけに絞ったので、木の画面にして開くようにした

## 6. #10585 とぶつかった所の解き方

`MERGE-2026-12-23.md` の「1」。計算に関わるのは、軽トレの見込み(`data/monhero-success.js`)の順番「弟子の分 → まるめ → 勝負の足し算」と、`act: actW`・`settle: settleW` を残した事の2つ。
