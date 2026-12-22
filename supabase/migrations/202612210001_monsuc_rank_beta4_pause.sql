-- モンヒロサクセス β4 の一旦取り下げ(2026-12-21 社長・台帳 r1221-001)
-- β4 の送信口の実行権限を外す。本番には 2026-12-21 12:34 に窓口が同じ文を流してある(β4 の記録は0件のまま)。
-- β4 の版のまま開いている古いタブから送られないようにするため。表・関数・既存のデータはそのまま残す。
-- 再開するときは、次の grant で戻す(202612200001_monsuc_rank_beta4.sql の 82行と同じ):
--   grant execute on function public.monsuc_rank_submit_beta4(text,text,jsonb) to anon, authenticated, service_role;
revoke execute on function public.monsuc_rank_submit_beta4(text,text,jsonb) from public, anon, authenticated;
