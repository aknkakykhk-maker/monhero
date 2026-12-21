-- 適用後の読み取り専用の確認。4行すべてで件数が一致し、ok と rights_ok が真なら正常。
with boards(beta, all_count, lineage_count) as (
  values
    (1, (select count(*) from public.monsuc_rank_all),       (select count(*) from public.monsuc_rank_lineage)),
    (2, (select count(*) from public.monsuc_rank_all_beta2), (select count(*) from public.monsuc_rank_lineage_beta2)),
    (3, (select count(*) from public.monsuc_rank_all_beta3), (select count(*) from public.monsuc_rank_lineage_beta3)),
    (4, (select count(*) from public.monsuc_rank_all_beta4), (select count(*) from public.monsuc_rank_lineage_beta4))
), visible as (
  select rank_beta, count(*) as n from public.monsuc_finishes where not hidden group by rank_beta
), rights as (
  select bool_and(
    has_table_privilege(who, 'public.monsuc_rank_all_beta4', 'select')
    and has_table_privilege(who, 'public.monsuc_rank_lineage_beta4', 'select')
    and has_function_privilege(who, 'public.monsuc_rank_submit_beta4(text,text,jsonb)', 'execute')
    and not has_function_privilege(who, 'public.monsuc_rank_submit_for_beta(text,text,jsonb,integer)', 'execute')
    and not has_function_privilege(who, 'public.monsuc_rank_submit_v6(text,text,jsonb)', 'execute')
    and not has_table_privilege(who, 'public.monsuc_finishes', 'select')
  ) as rights_ok from (values ('anon'::name), ('authenticated'::name)) roles(who)
)
select beta, coalesce(n, 0) as visible_count, all_count, lineage_count,
       all_count = coalesce(n, 0) and lineage_count = all_count as ok, rights_ok
  from boards left join visible on rank_beta = beta cross join rights order by beta;
