-- 予行。版10と版違いの拒否・旧版の分離を確認し、最後に必ず取り消す。
-- モンサクβ4の再開(2026-12-22 社長・台帳 r1221-001 の続き)。202612200001_monsuc_rank_beta4.sql と 202612210001(一旦停止)の後に、公開の日に流す。
-- すること: 1. β4 の登録を、計算の版11以上だけに絞る  2. 止めてあった β4 の送信口を開ける
-- 表・閲覧先・既存の行・β1〜3の登録先は変えない(関数の中の、β4 の版の下限の数字だけが前と違う)。
begin;
set local lock_timeout = '5s';

create or replace function public.monsuc_rank_submit_for_beta(p_owner text, p_key text, p_row jsonb, p_beta integer)
returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare
  result jsonb;
  id text := p_row->>'run_id';
  all_place bigint;
  lineage_place bigint;
  v_coach text := p_row->>'coach';
  v_engine numeric := case when jsonb_typeof(p_row->'engine_version') = 'number'
                           then (p_row->>'engine_version')::numeric else 0 end;
begin
  -- β4 は計算の版11から受ける。10 は 2026-12-21 に約95分だけ出た前のβ4(決まりが違うので並べない)。
  -- 旧端末の版番号なしの行は従来どおり。β4 の行が旧入口に届いたときも誤登録しない。
  if (p_beta = 4 and (p_row->'rank_beta' is distinct from '4'::jsonb
      or v_engine not between 11 and 1000 or v_engine <> trunc(v_engine)))
      or (p_beta <> 4 and (v_engine >= 10 or p_row->>'rank_beta' = '4')) then
    return jsonb_build_object('ok', false, 'reason', 'beta_mismatch');
  end if;

  result := public.monsuc_rank_submit_v6(p_owner, p_key, p_row);
  if result->>'ok' is distinct from 'true' then return result; end if;
  if result->>'reason' = 'dup' then
    -- 同じ育成を再送しても版や助手を上書きしない。別の版への登録済みを成功と扱わない。
    if exists (select 1 from public.monsuc_finishes where run_id = id and rank_beta <> p_beta
               and (p_beta = 4 or rank_beta = 4)) then
      return jsonb_build_object('ok', false, 'reason', 'beta_mismatch');
    end if;
  else
    if p_beta in (2, 3, 4) then
      update public.monsuc_finishes set rank_beta = p_beta where run_id = id and owner_id = p_owner;
    end if;
    if jsonb_typeof(p_row->'coach') = 'string' and v_coach ~ '^[a-z]{1,16}$' then
      update public.monsuc_finishes set coach = v_coach where run_id = id and owner_id = p_owner and coach is null;
    end if;
  end if;
  if p_beta = 4 then
    select place into all_place from public.monsuc_rank_all_beta4 where run_id = id;
    select place into lineage_place from public.monsuc_rank_lineage_beta4 where run_id = id;
  elsif p_beta = 3 then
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

grant execute on function public.monsuc_rank_submit_beta4(text,text,jsonb) to anon, authenticated, service_role;
notify pgrst, 'reload schema';

-- 版が合わない入力は、持ち主の確認・件数の加算・登録より前に止める。
do $$
declare
  v4 jsonb := '{"rank_beta":4,"engine_version":11}';
  expected jsonb := '{"ok":false,"reason":"beta_mismatch"}';
begin
  if public.monsuc_rank_submit(null, null, v4) is distinct from expected
     or public.monsuc_rank_submit_beta2(null, null, v4) is distinct from expected
     or public.monsuc_rank_submit_beta3(null, null, v4) is distinct from expected
     or public.monsuc_rank_submit_beta3(null, null, '{"engine_version":10}') is distinct from expected
     or public.monsuc_rank_submit_beta3(null, null, '{"rank_beta":4,"engine_version":9}') is distinct from expected
     or public.monsuc_rank_submit_beta4(null, null, '{"rank_beta":3,"engine_version":11}') is distinct from expected
     or public.monsuc_rank_submit_beta4(null, null, '{"rank_beta":4,"engine_version":9}') is distinct from expected
     or public.monsuc_rank_submit_beta4(null, null, '{"rank_beta":4,"engine_version":10}') is distinct from expected
     or public.monsuc_rank_submit_beta4(null, null, '{"rank_beta":4}') is distinct from expected
     or public.monsuc_rank_submit_beta4(null, null, '{"engine_version":10}') is distinct from expected then
    raise exception 'モンサクβ4の登録先と版の照合に失敗しました';
  end if;
  if exists (select 1 from public.monsuc_rank_all_beta4 a
               join public.monsuc_finishes f using (run_id) where f.rank_beta <> 4 or f.hidden)
     or exists (select 1 from public.monsuc_rank_lineage_beta4 l
               join public.monsuc_finishes f using (run_id) where f.rank_beta <> 4 or f.hidden) then
    raise exception 'モンサクβ4に別の版か非表示の行が入っています';
  end if;
end $$;
rollback;
