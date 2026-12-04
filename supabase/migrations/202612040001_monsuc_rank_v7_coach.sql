-- v7 モンヒロサクセスのランキングに「育てた助手」を足す(2026-12-04 社長「どのシナリオでどの助手でやったかも出して。ランキングからも見れるように」)
--   シナリオ(助手のお話の題名)は端末が助手から引くので、サーバに持つのは助手の id(coach)だけ。表示専用で総合力・順位には使わない。
--   既存の行・列・関数の中身は変えない: 列を足す(既存の行は null =画面は「—」)/見え方の最後に coach を足す/
--   登録の入口 monsuc_rank_submit_for_beta は v6 の採点をそのまま呼び、新しく登録できた行にだけ coach を書く(重複の送り直しでは書かない)。
--   端末は coach を送り始めるが、この SQL が未適用でもサーバは知らない項目として読み捨てるだけ(登録は今までどおり)。
begin;
alter table public.monsuc_finishes add column if not exists coach text null check (coach is null or coach ~ '^[a-z]{1,16}$');

create or replace view public.monsuc_rank_all as
  select run_id, user_name, child_name, species, lineage, dye, stats, jsonb_array_length(techs) as tech_count, lv,
         coalesce(power_v3, power) as power, coalesce(grade_v3, grade) as grade, finished_at,
         rank() over (order by coalesce(power_v3, power) desc, finished_at asc) as place, loyal, pop, techs, tech_detail, cap_detail, apt_detail, coach
  from public.monsuc_finishes where not hidden and rank_beta = 1;
create or replace view public.monsuc_rank_lineage as
  select run_id, user_name, child_name, species, lineage, dye, stats, jsonb_array_length(techs) as tech_count, lv,
         coalesce(power_v3, power) as power, coalesce(grade_v3, grade) as grade, finished_at,
         rank() over (partition by lineage order by coalesce(power_v3, power) desc, finished_at asc) as place, loyal, pop, techs, tech_detail, cap_detail, apt_detail, coach
  from public.monsuc_finishes where not hidden and rank_beta = 1;
create or replace view public.monsuc_rank_all_beta2 as
  select run_id, user_name, child_name, species, lineage, dye, stats, jsonb_array_length(techs) as tech_count, lv,
         coalesce(power_v3, power) as power, coalesce(grade_v3, grade) as grade, finished_at,
         rank() over (order by coalesce(power_v3, power) desc, finished_at asc) as place, loyal, pop, techs, tech_detail, cap_detail, apt_detail, coach
  from public.monsuc_finishes where not hidden and rank_beta = 2;
create or replace view public.monsuc_rank_lineage_beta2 as
  select run_id, user_name, child_name, species, lineage, dye, stats, jsonb_array_length(techs) as tech_count, lv,
         coalesce(power_v3, power) as power, coalesce(grade_v3, grade) as grade, finished_at,
         rank() over (partition by lineage order by coalesce(power_v3, power) desc, finished_at asc) as place, loyal, pop, techs, tech_detail, cap_detail, apt_detail, coach
  from public.monsuc_finishes where not hidden and rank_beta = 2;
revoke all on public.monsuc_rank_all           from anon, authenticated;
revoke all on public.monsuc_rank_lineage       from anon, authenticated;
revoke all on public.monsuc_rank_all_beta2     from anon, authenticated;
revoke all on public.monsuc_rank_lineage_beta2 from anon, authenticated;
grant select on public.monsuc_rank_all           to anon, authenticated;
grant select on public.monsuc_rank_lineage       to anon, authenticated;
grant select on public.monsuc_rank_all_beta2     to anon, authenticated;
grant select on public.monsuc_rank_lineage_beta2 to anon, authenticated;

-- beta2 の入口と同じ中身に、新しく登録できた行へ coach を書く1行だけ足す(形の合わない coach は書かない=null のまま)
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
  if p_beta = 2 and result->>'reason' is distinct from 'dup' then
    update public.monsuc_finishes set rank_beta = 2 where run_id = id and owner_id = p_owner;
  end if;
  if result->>'reason' is distinct from 'dup' and jsonb_typeof(p_row->'coach') = 'string' and v_coach ~ '^[a-z]{1,16}$' then
    update public.monsuc_finishes set coach = v_coach where run_id = id and owner_id = p_owner and coach is null;
  end if;
  if p_beta = 2 then
    select place into all_place from public.monsuc_rank_all_beta2 where run_id = id;
    select place into lineage_place from public.monsuc_rank_lineage_beta2 where run_id = id;
  else
    select place into all_place from public.monsuc_rank_all where run_id = id;
    select place into lineage_place from public.monsuc_rank_lineage where run_id = id;
  end if;
  return result || jsonb_build_object('place_all', all_place, 'place_lineage', lineage_place);
end $$;
revoke all on function public.monsuc_rank_submit_for_beta(text,text,jsonb,integer) from public, anon, authenticated, service_role;
notify pgrst, 'reload schema';
commit;
