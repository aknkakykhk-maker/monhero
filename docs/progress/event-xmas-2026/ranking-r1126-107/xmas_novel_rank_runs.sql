-- 事件簿(聖夜の名探偵)のランキング: 一発正解を「周ごと」に数える(2026-12-01 社長「はじめから」で数え直す・最も良い周を残す・何周目かも出す)
-- 前提: xmas_novel_rank.sql(r1126-107)が流してあること。何度流しても同じ結果になる(表は if not exists・見え方と関数は作り直し)
--
-- 変えること(足すだけ。既存の表・行・送信の形は変えない・消さない):
--   ・新しい表 xmas_novel_run_firsts … 1行 = (人・周・問い)。2周目からの「その周で一番はじめの答え」
--   ・1周目は今までの xmas_novel_firsts(一番はじめの答え)をそのまま使う → 今までの数・順位・日時は変わらない
--   ・xmas_novel_stats の perfect = 周ごとの数の最高(同じ数なら早い周)。perfect_at = その周の答えが決まった時刻。
--     列の最後に perfect_run(その周の番号)を足す。xmas_novel_rank_perfect にも最後に perfect_run を足す
--   ・xmas_novel_rank_me の返事に perfect_run を足す
--   ・xmas_novel_rank_submit: kind 'first' に run(2〜999)があれば新しい表にも入れる(今まで通り xmas_novel_firsts にも入れる。一度入れたら変えない)
-- 端末: 79-xmas-novel-rank.jsx(2周目から run を付けて送る・perfect_run の列が無いサーバでも一覧が読める)

create table if not exists public.xmas_novel_run_firsts (
  event_id  text        not null default 'xmas_novel_2026',
  owner_id  text        not null,
  run       integer     not null,
  qid       text        not null,
  ok        boolean     not null,
  at        timestamptz not null default now(),
  constraint xmas_novel_run_firsts_pkey primary key (event_id, owner_id, run, qid),
  constraint xmas_novel_run_firsts_run check (run between 2 and 999),
  constraint xmas_novel_run_firsts_qid check (qid in ('Q2a', 'Q3a', 'Q4a', 'Q5a', 'Q6a', 'Q6b', 'Q7a', 'Q7m'))
);
alter table public.xmas_novel_run_firsts enable row level security;
revoke all on public.xmas_novel_run_firsts from anon, authenticated;

-- 人ごとの数。perfect は周ごとの最高(列の並びは前のまま・perfect_run を最後に足す)
create or replace view public.xmas_novel_stats as
  with seen as (
    select p.event_id, p.owner_id, p.end_id, min(p.at) as first_at
    from public.xmas_novel_plays p join public.xmas_novel_end_ids e on e.event_id = p.event_id and e.end_id = p.end_id
    group by p.event_id, p.owner_id, p.end_id),
  ends as (select event_id, owner_id, count(*)::int as ends, max(first_at) as ends_at, array_agg(end_id order by end_id) as end_list from seen group by event_id, owner_id),
  plays as (
    select p.event_id, p.owner_id, count(*)::int as plays, max(p.at) as plays_at
    from public.xmas_novel_plays p join public.xmas_novel_end_ids e on e.event_id = p.event_id and e.end_id = p.end_id
    group by p.event_id, p.owner_id),
  answers as (
    select event_id, owner_id, 1 as run, qid, ok, at from public.xmas_novel_firsts
    union all
    select event_id, owner_id, run, qid, ok, at from public.xmas_novel_run_firsts),
  per_run as (
    select event_id, owner_id, run,
      (count(*) filter (where ok and qid in ('Q2a', 'Q3a', 'Q4a', 'Q5a', 'Q6a', 'Q6b'))
       + case when bool_and(ok) filter (where qid in ('Q7a', 'Q7m')) and count(*) filter (where qid in ('Q7a', 'Q7m')) = 2 then 1 else 0 end)::int as perfect,
      max(at) as perfect_at
    from answers group by event_id, owner_id, run),
  perfect as (
    select distinct on (event_id, owner_id) event_id, owner_id, perfect, perfect_at, run as perfect_run
    from per_run order by event_id, owner_id, perfect desc, run asc)
  select pl.event_id, pl.owner_id, pl.user_name, pl.hidden,
         coalesce(e.ends, 0) as ends, e.ends_at, coalesce(e.end_list, '{}') as end_list,
         coalesce(p.plays, 0) as plays, p.plays_at,
         coalesce(f.perfect, 0) as perfect, f.perfect_at,
         f.perfect_run
  from public.xmas_novel_players pl
  left join ends e on e.event_id = pl.event_id and e.owner_id = pl.owner_id
  left join plays p on p.event_id = pl.event_id and p.owner_id = pl.owner_id
  left join perfect f on f.event_id = pl.event_id and f.owner_id = pl.owner_id;
revoke all on public.xmas_novel_stats from anon, authenticated;

-- 一発正解: 並べ方は前のまま。最後に perfect_run を足す
create or replace view public.xmas_novel_rank_perfect as
  select event_id, user_name, perfect, ends, perfect_at,
         rank() over (partition by event_id order by perfect desc, ends desc, perfect_at asc nulls last) as place,
         perfect_run
  from public.xmas_novel_stats where not hidden and perfect_at is not null;
revoke all on public.xmas_novel_rank_perfect from anon, authenticated;
grant select on public.xmas_novel_rank_perfect to anon, authenticated;

-- 自分の数と順位(perfect_run を足す)
create or replace function public.xmas_novel_rank_me(p_event text, p_owner text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('ok', true,
    'ends', coalesce(s.ends, 0), 'ends_total', (select count(*) from public.xmas_novel_end_ids where event_id = p_event),
    'plays', coalesce(s.plays, 0), 'perfect', coalesce(s.perfect, 0), 'perfect_run', s.perfect_run,
    'place_ends',    case when coalesce(s.ends, 0) > 0 then (select count(*) + 1 from public.xmas_novel_stats o where o.event_id = p_event and not o.hidden and (o.ends > s.ends or (o.ends = s.ends and o.ends_at < s.ends_at))) end,
    'place_plays',   case when coalesce(s.plays, 0) > 0 then (select count(*) + 1 from public.xmas_novel_stats o where o.event_id = p_event and not o.hidden and (o.plays > s.plays or (o.plays = s.plays and o.plays_at < s.plays_at))) end,
    'place_perfect', case when s.perfect_at is not null then (select count(*) + 1 from public.xmas_novel_stats o where o.event_id = p_event and not o.hidden and o.perfect_at is not null
                       and (o.perfect > s.perfect or (o.perfect = s.perfect and (o.ends > s.ends or (o.ends = s.ends and o.perfect_at < s.perfect_at))))) end)
  from (select 1) one left join public.xmas_novel_stats s on s.event_id = p_event and s.owner_id = p_owner
$$;
revoke all on function public.xmas_novel_rank_me(text, text) from public, anon, authenticated;

-- 1件を入れる(kind 'first' の run だけが新しい。ほかは前のまま)
create or replace function public.xmas_novel_rank_submit(p_owner text, p_key text, p_row jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_event text := 'xmas_novel_2026';
  v_day date := ((now() at time zone 'Asia/Tokyo') - interval '4 hours')::date;
  v_chk text; v_kind text; v_name text; v_end text; v_q text; u record; e jsonb; v_at timestamptz; v_seeded boolean; v_run int;
begin
  if p_row is null or jsonb_typeof(p_row) <> 'object' then return jsonb_build_object('ok', false, 'reason', 'bad'); end if;
  -- 期間(11/28 10:00 〜 12/31 3:59 JST)の外は受けない。順位は見え方でそのあとも見られる
  if now() < timestamptz '2026-11-28 10:00:00+09' or now() >= timestamptz '2026-12-31 04:00:00+09' then
    return jsonb_build_object('ok', false, 'reason', 'closed');
  end if;
  v_chk := public.masmon_pvp_owner_check(p_owner, p_key);
  if v_chk <> 'ok' then return jsonb_build_object('ok', false, 'reason', v_chk); end if;

  v_kind := p_row->>'kind';
  v_name := left(regexp_replace(coalesce(p_row->>'user_name', ''), '[\r\n\t]', '', 'g'), 40);
  if v_kind is null or v_kind not in ('end', 'first', 'seed') then return jsonb_build_object('ok', false, 'reason', 'bad'); end if;

  -- 5秒に1回・1日300回まで
  insert into public.xmas_novel_usage (owner_id, day, sent, last_at) values (p_owner, v_day, 0, now() - interval '1 hour')
    on conflict (owner_id, day) do nothing;
  select * into u from public.xmas_novel_usage where owner_id = p_owner and day = v_day for update;
  if u.sent >= 300 or u.last_at > now() - interval '5 seconds' then return jsonb_build_object('ok', false, 'reason', 'busy'); end if;
  update public.xmas_novel_usage set sent = sent + 1, last_at = now() where owner_id = p_owner and day = v_day;

  insert into public.xmas_novel_players (event_id, owner_id, user_name) values (v_event, p_owner, v_name)
    on conflict (event_id, owner_id) do update set user_name = case when excluded.user_name <> '' then excluded.user_name else xmas_novel_players.user_name end, updated_at = now();

  if v_kind = 'end' then
    -- エンドに着いた: (人・今日・エンド)で1行。同じ日の2回目は何も増えない。一覧に無い id も残す(あとで一覧に足せば数える)
    v_end := p_row->>'end_id';
    if v_end is null or v_end !~ '^END-[A-Z]{1,4}[0-9]{0,2}$' then return jsonb_build_object('ok', false, 'reason', 'bad'); end if;
    insert into public.xmas_novel_plays (event_id, owner_id, day, end_id) values (v_event, p_owner, v_day, v_end)
      on conflict (event_id, owner_id, day, end_id) do nothing;

  elsif v_kind = 'first' then
    -- 一番はじめの答え: 一度入れたら変えない
    v_q := p_row->>'qid';
    if v_q is null or v_q not in ('Q2a', 'Q3a', 'Q4a', 'Q5a', 'Q6a', 'Q6b', 'Q7a', 'Q7m') or jsonb_typeof(p_row->'ok') <> 'boolean' then
      return jsonb_build_object('ok', false, 'reason', 'bad');
    end if;
    insert into public.xmas_novel_firsts (event_id, owner_id, qid, ok) values (v_event, p_owner, v_q, (p_row->>'ok')::boolean)
      on conflict (event_id, owner_id, qid) do nothing;
    -- 周ごとの一発正解(2026-12-01): 2周目からは run(周の番号)つきで来る。その周で最初の答えだけ残す(一度入れたら変えない)
    if jsonb_typeof(p_row->'run') = 'number' then
      begin v_run := (p_row->>'run')::int; exception when others then v_run := null; end;
      if v_run between 2 and 999 then
        insert into public.xmas_novel_run_firsts (event_id, owner_id, run, qid, ok) values (v_event, p_owner, v_run, v_q, (p_row->>'ok')::boolean)
          on conflict (event_id, owner_id, run, qid) do nothing;
      end if;
    end if;

  else
    -- ランキングを入れる前の記録(端末の mh_xmas_novel_v1 の endings・endAt・first)を1回だけ取りこむ
    select seeded into v_seeded from public.xmas_novel_players where event_id = v_event and owner_id = p_owner;
    if v_seeded then return public.xmas_novel_rank_me(v_event, p_owner) || jsonb_build_object('reason', 'seeded'); end if;
    if jsonb_typeof(coalesce(p_row->'ends', '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(p_row->'ends', '[]'::jsonb)) > 60
       or jsonb_typeof(coalesce(p_row->'firsts', '{}'::jsonb)) <> 'object' then
      return jsonb_build_object('ok', false, 'reason', 'bad');
    end if;
    for e in select value from jsonb_array_elements(coalesce(p_row->'ends', '[]'::jsonb)) loop
      v_end := e->>'id';
      if v_end is null or v_end !~ '^END-[A-Z]{1,4}[0-9]{0,2}$' then continue; end if;
      begin v_at := (e->>'at')::timestamptz; exception when others then v_at := null; end;
      -- 日時は期間の中に収める(前の日時が無い・おかしい物は今)
      if v_at is null or v_at < timestamptz '2026-11-28 10:00:00+09' or v_at > now() then v_at := now(); end if;
      insert into public.xmas_novel_plays (event_id, owner_id, day, end_id, at, seed)
        values (v_event, p_owner, ((v_at at time zone 'Asia/Tokyo') - interval '4 hours')::date, v_end, v_at, true)
        on conflict (event_id, owner_id, day, end_id) do nothing;
    end loop;
    for v_q in select key from jsonb_each(coalesce(p_row->'firsts', '{}'::jsonb)) loop
      if v_q in ('Q2a', 'Q3a', 'Q4a', 'Q5a', 'Q6a', 'Q6b', 'Q7a', 'Q7m') and jsonb_typeof(p_row->'firsts'->v_q) = 'boolean' then
        insert into public.xmas_novel_firsts (event_id, owner_id, qid, ok) values (v_event, p_owner, v_q, (p_row->'firsts'->>v_q)::boolean)
          on conflict (event_id, owner_id, qid) do nothing;
      end if;
    end loop;
    update public.xmas_novel_players set seeded = true where event_id = v_event and owner_id = p_owner;
  end if;

  return public.xmas_novel_rank_me(v_event, p_owner);
end $$;
revoke all on function public.xmas_novel_rank_submit(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.xmas_novel_rank_submit(text, text, jsonb) to anon, authenticated, service_role;
