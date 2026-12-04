-- β3 モンヒロサクセスのランキングを β1・β2 と分ける(2026-12-04 r1204-044・社長「すぐ公開の準備を始める」)
--   β2 のときと同じ形(202611180002_monsuc_rank_beta2.sql): 行の版 rank_beta に 3 を足し、見え方 monsuc_rank_*_beta3 と入口 monsuc_rank_submit_beta3 を足す。
--   v7(202612040001_monsuc_rank_v7_coach.sql・育てた助手 coach)の適用のあとに流す。β3 の端末(印 monsucBeta3 が真)を公開する前に流す。
--   既存の行は1行も書き換えない(β1・β2 の行の rank_beta はそのまま)。β1・β2 の見え方・入口の中身は変えない(β1 は rank_beta = 1、β2 は rank_beta = 2 のまま)。
--   変えるのは rank_beta の check(1・2 → 1・2・3。名前を探して付け直す。中身の値はそのまま通る)と、登録の入口 monsuc_rank_submit_for_beta(p_beta 3 を足すだけ)。
begin;

-- 1. 行の版に 3 を足す(β2 で付けた check を付け直す)
do $$
declare c record;
begin
  for c in select conname from pg_constraint
            where conrelid = 'public.monsuc_finishes'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%rank_beta%'
  loop
    execute format('alter table public.monsuc_finishes drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.monsuc_finishes add constraint monsuc_finishes_rank_beta_check check (rank_beta in (1, 2, 3));

-- 2. β3 の見え方(列は v7 の β2 と同じ並び)
create or replace view public.monsuc_rank_all_beta3 as
  select run_id, user_name, child_name, species, lineage, dye, stats, jsonb_array_length(techs) as tech_count, lv,
         coalesce(power_v3, power) as power, coalesce(grade_v3, grade) as grade, finished_at,
         rank() over (order by coalesce(power_v3, power) desc, finished_at asc) as place, loyal, pop, techs, tech_detail, cap_detail, apt_detail, coach
  from public.monsuc_finishes where not hidden and rank_beta = 3;
create or replace view public.monsuc_rank_lineage_beta3 as
  select run_id, user_name, child_name, species, lineage, dye, stats, jsonb_array_length(techs) as tech_count, lv,
         coalesce(power_v3, power) as power, coalesce(grade_v3, grade) as grade, finished_at,
         rank() over (partition by lineage order by coalesce(power_v3, power) desc, finished_at asc) as place, loyal, pop, techs, tech_detail, cap_detail, apt_detail, coach
  from public.monsuc_finishes where not hidden and rank_beta = 3;
revoke all on public.monsuc_rank_all_beta3     from anon, authenticated;
revoke all on public.monsuc_rank_lineage_beta3 from anon, authenticated;
grant select on public.monsuc_rank_all_beta3     to anon, authenticated;
grant select on public.monsuc_rank_lineage_beta3 to anon, authenticated;

-- 3. 登録の入口: v7 と同じ中身に、p_beta = 3 を足す(新しく登録できた行にだけ版を書く。重複の送り直しでは書かない)
create or replace function public.monsuc_rank_submit_for_beta(p_owner text, p_key text, p_row jsonb, p_beta integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  result jsonb;
  id text := p_row->>'run_id';
  all_place bigint;
  lineage_place bigint;
  v_coach text := p_row->>'coach';
begin
  result := public.monsuc_rank_submit_v6(p_owner, p_key, p_row);
  if result->>'ok' is distinct from 'true' then return result; end if;
  if p_beta in (2, 3) and result->>'reason' is distinct from 'dup' then
    update public.monsuc_finishes set rank_beta = p_beta where run_id = id and owner_id = p_owner;
  end if;
  if result->>'reason' is distinct from 'dup' and jsonb_typeof(p_row->'coach') = 'string' and v_coach ~ '^[a-z]{1,16}$' then
    update public.monsuc_finishes set coach = v_coach where run_id = id and owner_id = p_owner and coach is null;
  end if;
  if p_beta = 3 then
    select place into all_place from public.monsuc_rank_all_beta3 where run_id = id;
    select place into lineage_place from public.monsuc_rank_lineage_beta3 where run_id = id;
  elsif p_beta = 2 then
    select place into all_place from public.monsuc_rank_all_beta2 where run_id = id;
    select place into lineage_place from public.monsuc_rank_lineage_beta2 where run_id = id;
  else
    select place into all_place from public.monsuc_rank_all where run_id = id;
    select place into lineage_place from public.monsuc_rank_lineage where run_id = id;
  end if;
  return result || jsonb_build_object('place_all', all_place, 'place_lineage', lineage_place);
end $$;
revoke all on function public.monsuc_rank_submit_for_beta(text,text,jsonb,integer) from public, anon, authenticated, service_role;

-- 4. β3 の端末が呼ぶ入口(β2 の monsuc_rank_submit_beta2 と同じ形)
create or replace function public.monsuc_rank_submit_beta3(p_owner text, p_key text, p_row jsonb)
returns jsonb language sql security definer set search_path = public as $$
  select public.monsuc_rank_submit_for_beta(p_owner, p_key, p_row, 3);
$$;
revoke all on function public.monsuc_rank_submit_beta3(text,text,jsonb) from public;
grant execute on function public.monsuc_rank_submit_beta3(text,text,jsonb) to anon, authenticated, service_role;
notify pgrst, 'reload schema';
commit;
