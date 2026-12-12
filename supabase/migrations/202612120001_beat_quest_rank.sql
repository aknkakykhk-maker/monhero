-- ビートクエストのランキングの表と関数(2026-12-12 ビート部・④・設計 r1211-039)。
-- 流すのは窓口。**足すだけ**(既存の表・関数・ランキング・セーブには触らない)。何度流しても同じになる(if not exists・create or replace)。
-- 前提: 助手マスモン対戦の 202611110001_masmon_pvp.sql が流してあること(持ち主の鍵 masmon_pvp_owner_check を使い回す)。
--
-- ランキングは2本(設計の決め)
--   今週のボス … 今週のボス(強さは固定)へ、ボス戦4ラウンドで与えた合計ダメージ。週(月曜4:00 JST)ごと。人ごとに一番良い記録だけ
--   深層       … エンドコンテンツ「無限の深層」の最深到達階(深層は後で作る。表と関数は先に用意する)。期間は 'all'(通し)
--
-- 表(新しい。書くのは下の関数 beat_quest_rank_put だけ。端末は表に直接書けない)
--   beat_quest_scores     … 1行 = (人・種類・期間)。一番良い記録だけを持つ
--   beat_quest_rank_usage … 送った回数((人・日)で1行)。読ませない
-- 見え方(読むだけ・hidden の行は出さない・owner_id は出さない)
--   beat_quest_rank_boss  … 今週のボス。期間(週)ごとの順位 place
--   beat_quest_rank_depth … 深層。順位 place
-- 関数(端末から呼べる)
--   beat_quest_rank_put(owner, key, row) … 記録を1件送る。前より良ければ書き換える。週はサーバが決める(端末の値は使わない)
--     row = { kind:'boss'|'depth', score, user_name, boss_id?, party:[種族の id ×3まで] }
--     返り値 { ok, reason?, best, place, period }
--     reason: 'bad'(形が違う) | 'locked'(別の端末の鍵) | 'over_cap'(上限を超えた) | 'busy'(10秒に1回・1日200回を超えた)
-- 日の区切りは朝4:00(JST)。ほかの回数の表と同じ。

create table if not exists public.beat_quest_scores (
  owner_id   text        not null,
  kind       text        not null,
  period     text        not null,
  score      integer     not null,
  user_name  text        not null default '',
  boss_id    text        not null default '',
  party      jsonb       not null default '[]'::jsonb,
  hidden     boolean     not null default false,
  updated_at timestamptz not null default now(),
  constraint beat_quest_scores_pkey primary key (owner_id, kind, period),
  constraint beat_quest_scores_shape check (
    owner_id ~ '^[A-Za-z0-9_-]{1,64}$' and kind in ('boss', 'depth')
    and (period = 'all' or period ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$')
    and length(user_name) <= 40 and boss_id ~ '^[a-z0-9_]{0,32}$' and octet_length(party::text) <= 200),
  constraint beat_quest_scores_counts check (score between 0 and 10000000)
);
create index if not exists beat_quest_scores_rank_idx on public.beat_quest_scores (kind, period, hidden, score desc);

create table if not exists public.beat_quest_rank_usage (
  owner_id  text        not null,
  day       date        not null,
  sent      integer     not null default 0,
  last_at   timestamptz not null default now(),
  constraint beat_quest_rank_usage_pkey primary key (owner_id, day)
);

alter table public.beat_quest_scores     enable row level security;
alter table public.beat_quest_rank_usage enable row level security;
revoke all on public.beat_quest_scores     from anon, authenticated;
revoke all on public.beat_quest_rank_usage from anon, authenticated;

-- 読むのは見え方だけ
create or replace view public.beat_quest_rank_boss as
  select period, boss_id, user_name, party, score, updated_at,
         rank() over (partition by period order by score desc, updated_at asc) as place
  from public.beat_quest_scores where kind = 'boss' and not hidden;
create or replace view public.beat_quest_rank_depth as
  select period, user_name, party, score, updated_at,
         rank() over (partition by period order by score desc, updated_at asc) as place
  from public.beat_quest_scores where kind = 'depth' and not hidden;
revoke all on public.beat_quest_rank_boss  from anon, authenticated;
revoke all on public.beat_quest_rank_depth from anon, authenticated;
grant select on public.beat_quest_rank_boss  to anon, authenticated;
grant select on public.beat_quest_rank_depth to anon, authenticated;

-- 記録を1件送る
create or replace function public.beat_quest_rank_put(p_owner text, p_key text, p_row jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_day    date := ((now() at time zone 'Asia/Tokyo') - interval '4 hours')::date;
  v_week   text := to_char(date_trunc('week', (now() at time zone 'Asia/Tokyo') - interval '4 hours'), 'YYYY-MM-DD');
  v_chk    text; v_kind text; v_period text; v_score int; v_cap int; v_name text; v_boss text; v_party jsonb;
  u record; r_score int; r_at timestamptz; v_place int;
begin
  if p_row is null or jsonb_typeof(p_row) <> 'object' then return jsonb_build_object('ok', false, 'reason', 'bad'); end if;
  v_chk := public.masmon_pvp_owner_check(p_owner, p_key);
  if v_chk <> 'ok' then return jsonb_build_object('ok', false, 'reason', v_chk); end if;

  v_kind := p_row->>'kind';
  if v_kind is null or v_kind not in ('boss', 'depth') then return jsonb_build_object('ok', false, 'reason', 'bad'); end if;
  v_period := case when v_kind = 'boss' then v_week else 'all' end;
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
