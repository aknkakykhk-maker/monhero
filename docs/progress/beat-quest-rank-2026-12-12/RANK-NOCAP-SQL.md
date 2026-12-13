# ビートクエストのランキング: 固定の上限をやめる SQL(2026-12-13・ビート部 テンポくん → 窓口・**まだ流さない**)

社長「上限いらなくない？」(12/13)。固定の上限 2,000,000 をやめ、**その3体の Lv と段で出せる最大の点を超えた点だけ**を弾く。
案の本文は `docs/progress/beat-quest-design-2026-12-11/LEVEL-AND-TECH-PLAN.md` §9。社長の OK のあと、窓口が流す。

## 手順(窓口)

1. 本体の「送る時に claim を付ける」PR と同じ頃に流す(順番はどちらが先でもよい。claim の無い端末は今までどおり 200万で受ける)
2. 下の SQL を1回流す(何度流しても同じ)
3. 確かめ: `select column_name from information_schema.columns where table_name = 'beat_quest_scores' and column_name = 'claim';` が1行・`select prosrc like '%over_claim%' from pg_proc where proname = 'beat_quest_rank_put';` が true
4. 流した後に、`supabase/migrations/` へ同じ中身の移行ファイルを足す(記録)

## 手元で確かめたこと(使い捨ての Postgres 16 に 0001〜0003 → この SQL を流した)

| 確かめ | 結果 |
| --- | --- |
| 今の表・関数のあとに流せる / 2回流せる | OK |
| 今までの行 | 消えない・claim は '{}' |
| claim の無い古い端末: 250万 / 150万 | over_cap / 受ける(今までどおり) |
| Lv50 ×3・HELL: 30万 / 60万 | 受ける / over_claim(出せる最大 542,113) |
| 初めての種族で Lv500 | lv_jump |

## SQL

```sql
-- ビートクエストのランキング: 固定の上限をやめ、その3体の Lv と段で出せる最大の点を超えた点だけを弾く(2026-12-13 案・まだ流さない)
-- 社長「上限いらなくない？」。流すのは窓口(社長の OK のあと)。202612120003 を流したあとに流す。何度流しても同じ。
-- 変えること: ① 表 beat_quest_scores に列 claim を足す(今の行は '{}'・消さない) ② 点の決まりの上限 1,000万を 20億へ広げる(今の行はどれも入る)
--   ③ 新しい表 beat_quest_lv_watch(Lv の伸びの見張り) ④ 送る関数を差し替える(claim の無い古い端末は今までどおり 200万)

alter table public.beat_quest_scores add column if not exists claim jsonb not null default '{}'::jsonb;
alter table public.beat_quest_scores drop constraint if exists beat_quest_scores_claim;
alter table public.beat_quest_scores add constraint beat_quest_scores_claim check (octet_length(claim::text) <= 300);
alter table public.beat_quest_scores drop constraint if exists beat_quest_scores_counts;
alter table public.beat_quest_scores add constraint beat_quest_scores_counts check (score between 0 and 2000000000);

create table if not exists public.beat_quest_lv_watch (
  owner_id text        not null,
  sp       text        not null,
  lv       integer     not null,
  seen_at  timestamptz not null default now(),
  constraint beat_quest_lv_watch_pkey primary key (owner_id, sp),
  constraint beat_quest_lv_watch_shape check (owner_id ~ '^[A-Za-z0-9_-]{1,64}$' and sp ~ '^[A-Za-z]{2,32}$' and lv between 1 and 100000)
);
alter table public.beat_quest_lv_watch enable row level security;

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
  v_claim jsonb; v_lv int; v_tier int; v_msum numeric := 0; v_n int := 0; v_sp text; w record; v_allow int;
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
  if v_score < 0 then return jsonb_build_object('ok', false, 'reason', 'bad'); end if;
  -- 上限(2026-12-13 社長「上限いらなくない？」): 固定の上限はやめ、その3体の Lv と段で出せる最大の点を超えた点だけを弾く。
  --   claim … { v:1, tier:1〜5, lv:[3体の Lv], sp:[3体の種族] }(遠征を始めた時の値)。claim の無い古い端末は今までどおり 2,000,000 / 深層は 9,999 階
  v_claim := p_row->'claim';
  if v_kind = 'boss' and v_claim is not null and jsonb_typeof(v_claim) = 'object' then
    v_tier := case when jsonb_typeof(v_claim->'tier') = 'number' then floor((v_claim->>'tier')::numeric)::int else 0 end;
    if v_tier < 1 or v_tier > 5 or jsonb_typeof(v_claim->'lv') <> 'array' or jsonb_array_length(v_claim->'lv') <> 3 then
      return jsonb_build_object('ok', false, 'reason', 'bad');
    end if;
    for i in 0..2 loop
      if jsonb_typeof(v_claim->'lv'->i) <> 'number' then return jsonb_build_object('ok', false, 'reason', 'bad'); end if;
      v_lv := floor((v_claim->'lv'->>i)::numeric)::int;
      if v_lv < 1 or v_lv > 100000 then return jsonb_build_object('ok', false, 'reason', 'bad'); end if;
      v_sp := coalesce(v_claim->'sp'->>i, '');
      if v_sp !~ '^[A-Za-z]{2,32}$' then return jsonb_build_object('ok', false, 'reason', 'bad'); end if;
      -- Lv の伸びの見張り: その種族で前に送った Lv から、1日 +20(と +10 のゆとり)より速くは上がらない。初めての種族は Lv60 + 公開からの日数 × 20 まで
      select * into w from public.beat_quest_lv_watch where owner_id = p_owner and sp = v_sp;
      if found then
        v_allow := w.lv + 10 + 20 * greatest(0, ceil(extract(epoch from (now() - w.seen_at)) / 86400))::int;
      else
        v_allow := 60 + 20 * greatest(0, ((now() at time zone 'Asia/Tokyo')::date - date '2026-12-14'))::int;
      end if;
      if v_lv > v_allow then return jsonb_build_object('ok', false, 'reason', 'lv_jump'); end if;
      -- 攻撃・体力の Lv の倍率(本体の beatQuestStatAt と同じ式。伸びの式を変えたらここも直す)
      v_msum := v_msum + (1 + 0.04 * (v_lv - 1));
    end loop;
    -- 出せる最大 = 91,573 × (3体の倍率の平均) × 段の倍率(0.6・1・1.3・1.6・2)
    --   91,573 = Lv70 のいちばん上の見積もり 167,244 ÷ 3.76 × 冴え 1.9/1.5 × 相性 1.3 × ゆとり 1.25(RANK-CAP-SQL.md・LEVEL-AND-TECH-PLAN.md §9)
    v_cap := ceil(91573 * (v_msum / 3) * (array[0.6, 1, 1.3, 1.6, 2])[v_tier])::int;
    if v_score > v_cap then return jsonb_build_object('ok', false, 'reason', 'over_claim', 'cap', v_cap); end if;
  else
    v_claim := '{}'::jsonb;
    v_cap := case when v_kind = 'boss' then 2000000 else 9999 end;
    if v_score > v_cap then return jsonb_build_object('ok', false, 'reason', 'over_cap'); end if;
  end if;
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

  -- Lv の見張りを進める(受けた記録の Lv だけ)
  if v_claim ? 'lv' then
    for i in 0..2 loop
      insert into public.beat_quest_lv_watch (owner_id, sp, lv, seen_at) values (p_owner, v_claim->'sp'->>i, floor((v_claim->'lv'->>i)::numeric)::int, now())
        on conflict (owner_id, sp) do update set
          lv = greatest(public.beat_quest_lv_watch.lv, excluded.lv),
          seen_at = case when excluded.lv > public.beat_quest_lv_watch.lv then now() else public.beat_quest_lv_watch.seen_at end;
    end loop;
  end if;

  -- 前より良いときだけ書き換える(名前とパーティはいつも新しくする)。claim は点を更新した時だけ新しくする
  insert into public.beat_quest_scores (owner_id, kind, period, score, user_name, boss_id, party, claim, updated_at)
    values (p_owner, v_kind, v_period, v_score, v_name, v_boss, v_party, v_claim, now())
    on conflict (owner_id, kind, period) do update set
      score = greatest(public.beat_quest_scores.score, excluded.score),
      updated_at = case when excluded.score > public.beat_quest_scores.score then now() else public.beat_quest_scores.updated_at end,
      boss_id = case when excluded.score > public.beat_quest_scores.score then excluded.boss_id else public.beat_quest_scores.boss_id end,
      party = case when excluded.score > public.beat_quest_scores.score then excluded.party else public.beat_quest_scores.party end,
      claim = case when excluded.score > public.beat_quest_scores.score then excluded.claim else public.beat_quest_scores.claim end,
      user_name = excluded.user_name;

  select score, updated_at into r_score, r_at from public.beat_quest_scores where owner_id = p_owner and kind = v_kind and period = v_period;
  select count(*) + 1 into v_place from public.beat_quest_scores
    where kind = v_kind and period = v_period and not hidden and (score > r_score or (score = r_score and updated_at < r_at));
  return jsonb_build_object('ok', true, 'best', r_score, 'place', v_place, 'period', v_period);
end $$;

revoke all on function public.beat_quest_rank_put(text, text, jsonb) from public;
grant execute on function public.beat_quest_rank_put(text, text, jsonb) to anon, authenticated;
```
