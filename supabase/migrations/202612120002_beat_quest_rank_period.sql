-- ビートクエストのランキング: 遠征を始めた週で記録を受ける(2026-12-12 ビート部・指摘3・9)。
-- 流すのは窓口。202612120001_beat_quest_rank.sql を流したあとに流す。**関数を差し替えるだけ**(表・見え方・記録には触らない)。何度流しても同じ。
-- 変えたこと: row に period(端末が遠征を始めた週・'YYYY-MM-DD')を足せるようにした。
--   period が今週 → 今週 / 先週で、今が月曜4:00 から1時間以内 → 先週 / それ以外 → { ok:false, reason:'late' }
--   period を付けない呼び方は今までどおり今週(返り値の形も同じ)
-- 記録を1件送る
create or replace function public.beat_quest_rank_put(p_owner text, p_key text, p_row jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_day    date := ((now() at time zone 'Asia/Tokyo') - interval '4 hours')::date;
  v_week   text := to_char(date_trunc('week', (now() at time zone 'Asia/Tokyo') - interval '4 hours'), 'YYYY-MM-DD');
  -- 先週(月曜4時をまたいで1時間以内だけ受ける)
  v_prev   text := case when (now() at time zone 'Asia/Tokyo') - interval '4 hours' < date_trunc('week', (now() at time zone 'Asia/Tokyo') - interval '4 hours') + interval '1 hour'
                        then to_char(date_trunc('week', (now() at time zone 'Asia/Tokyo') - interval '4 hours') - interval '7 days', 'YYYY-MM-DD') else '' end;
  v_want   text;
  v_chk    text; v_kind text; v_period text; v_score int; v_cap int; v_name text; v_boss text; v_party jsonb;
  u record; r_score int; r_at timestamptz; v_place int;
begin
  if p_row is null or jsonb_typeof(p_row) <> 'object' then return jsonb_build_object('ok', false, 'reason', 'bad'); end if;
  v_chk := public.masmon_pvp_owner_check(p_owner, p_key);
  if v_chk <> 'ok' then return jsonb_build_object('ok', false, 'reason', v_chk); end if;

  v_kind := p_row->>'kind';
  if v_kind is null or v_kind not in ('boss', 'depth') then return jsonb_build_object('ok', false, 'reason', 'bad'); end if;
  v_period := case when v_kind = 'boss' then v_week else 'all' end;
  -- 端末が遠征を始めた週(period)を付けてきたら、今週か、またいで1時間以内の先週だけ受ける。それ以外は 'late'(付けない古い端末は今週)
  v_want := p_row->>'period';
  if v_kind = 'boss' and v_want is not null then
    if v_want = v_week then v_period := v_week;
    elsif v_prev <> '' and v_want = v_prev then v_period := v_prev;
    else return jsonb_build_object('ok', false, 'reason', 'late');
    end if;
  end if;
  if jsonb_typeof(p_row->'score') <> 'number' then return jsonb_build_object('ok', false, 'reason', 'bad'); end if;
  v_score := floor((p_row->>'score')::numeric)::int;
  -- 上限: ボスへのダメージは 4ラウンド・3体・装備込みでも届かない大きさ / 深層は 9,999 階
  v_cap := case when v_kind = 'boss' then 500000 else 9999 end;
  if v_score < 0 then return jsonb_build_object('ok', false, 'reason', 'bad'); end if;
  if v_score > v_cap then return jsonb_build_object('ok', false, 'reason', 'over_cap'); end if;
  v_name := left(coalesce(p_row->>'user_name', ''), 40);
  v_boss := coalesce(p_row->>'boss_id', '');
  if v_kind <> 'boss' or v_boss !~ '^[a-z0-9_]{0,32}$' then v_boss := ''; end if;
  v_party := case when jsonb_typeof(p_row->'party') = 'array' then p_row->'party' else '[]'::jsonb end;
  if jsonb_array_length(v_party) > 3 or exists (select 1 from jsonb_array_elements(v_party) e where jsonb_typeof(e) <> 'string' or (e #>> '{}') !~ '^[A-Za-z]{2,32}$') then
    v_party := '[]'::jsonb;
  end if;

  -- 送る回数(10秒に1回・1日200回まで)
  insert into public.beat_quest_rank_usage (owner_id, day, sent, last_at) values (p_owner, v_day, 0, now() - interval '1 hour')
    on conflict (owner_id, day) do nothing;
  select * into u from public.beat_quest_rank_usage where owner_id = p_owner and day = v_day for update;
  if u.sent >= 200 or u.last_at > now() - interval '10 seconds' then return jsonb_build_object('ok', false, 'reason', 'busy'); end if;
  update public.beat_quest_rank_usage set sent = sent + 1, last_at = now() where owner_id = p_owner and day = v_day;

  -- 前より良いときだけ書き換える(名前とパーティはいつも新しくする)
  insert into public.beat_quest_scores (owner_id, kind, period, score, user_name, boss_id, party, updated_at)
    values (p_owner, v_kind, v_period, v_score, v_name, v_boss, v_party, now())
    on conflict (owner_id, kind, period) do update set
      score = greatest(public.beat_quest_scores.score, excluded.score),
      updated_at = case when excluded.score > public.beat_quest_scores.score then now() else public.beat_quest_scores.updated_at end,
      boss_id = case when excluded.score > public.beat_quest_scores.score then excluded.boss_id else public.beat_quest_scores.boss_id end,
      party = case when excluded.score > public.beat_quest_scores.score then excluded.party else public.beat_quest_scores.party end,
      user_name = excluded.user_name;

  select score, updated_at into r_score, r_at from public.beat_quest_scores where owner_id = p_owner and kind = v_kind and period = v_period;
  select count(*) + 1 into v_place from public.beat_quest_scores
    where kind = v_kind and period = v_period and not hidden and (score > r_score or (score = r_score and updated_at < r_at));
  return jsonb_build_object('ok', true, 'best', r_score, 'place', v_place, 'period', v_period);
end $$;

revoke all on function public.beat_quest_rank_put(text, text, jsonb) from public;
grant execute on function public.beat_quest_rank_put(text, text, jsonb) to anon, authenticated;
