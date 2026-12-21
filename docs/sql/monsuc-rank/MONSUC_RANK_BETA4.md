# モンヒロサクセス β4 ランキングの適用と確認

β4を含むゲームの配信前に、ミハリの確認を受けた版を使って窓口の担当者が適用する。GitHubへのマージだけではSupabaseは変わらない。

## 対象と影響

- [β3のSQL](MONSUC_RANK_BETA3.sql)まで適用済みの環境が対象。[今回のSQL](MONSUC_RANK_BETA4_APPLY.sql)は[マイグレーション](../../../supabase/migrations/202612200001_monsuc_rank_beta4.sql)と同じ。両方を流す必要はない。
- 版の制約に4を加え、β4の総合と血統別の順位をそれぞれ `monsuc_rank_all_beta4`、`monsuc_rank_lineage_beta4` から読む。どちらも非表示の子を除く。旧版の記録は移動も再計算もしない。
- 途中から続けた育成は開始時の版へ登録する。β4の入口 `monsuc_rank_submit_beta4` は数値の `rank_beta = 4` と、10〜1000の整数の `engine_version` を受ける。版が合わない送信は `beta_mismatch` を返し、別の版に入れない。従来の本人確認・採点・送信回数制限を使い、同じ育成の再送で既存行を書き換えない。

## 手順

1. リポジトリのルートで次の2行を実行する。この段階ではデータベースに接続しない。

   ```sh
   node tools/success/monsuc-beta4-sql-check.js
   node tools/supabase-apply.js monsuc-rank/MONSUC_RANK_BETA4 --dry
   ```

2. 対象と承認された先端を照合した後、権限のある環境で `node tools/supabase-apply.js monsuc-rank/MONSUC_RANK_BETA4` を実行する。[予行](MONSUC_RANK_BETA4_APPLY_TEST.sql)で版違いの拒否と旧版の分離を検査して取り消し、成功時だけ適用と[読み取り確認](MONSUC_RANK_BETA4_VERIFY.sql)に進む。予行と適用のどちらも、表のロックを5秒以内に取れなければ止まる。
3. 確認結果が4行あり、各版の表示対象件数と総合・血統別の件数が一致して `ok` と `rights_ok` がすべて真であることを確認する。β4が0件でも正常。結果をPRと窓口に記録する。本番確認のための架空の育成結果は送らない。

## 失敗時

- 予行で失敗したら適用しない。適用段階で失敗したら原因を確認し、読み取り確認で状態を確かめる。適用後の確認だけで失敗したときは既に確定しているため、先に原因を調べる。
- 先に端末だけが更新された場合、β4の送信は専用の登録待ちに残る。旧版には送らず、SQLの適用後に再送を確認する。
- ゲーム側を戻す場合も、β4の表の制約・閲覧先・登録先を残す。β3のSQLを再適用すると版4を許さない制約に戻そうとするので、再適用しない。
