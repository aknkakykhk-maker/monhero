# ビートクエストのランキング(今週のボス)の上限の SQL(2026-12-12・ビート部 テンポくん → 窓口)

ミハリの宿題(#9738)「覚醒 Lv70 のボスへの与ダメが、ランキングの上限 50万に近い」への答え。**こちらからは流していない**(窓口が流す)。

> **2026-12-12 23時台 社長の選択で流した**: 社長の答えは「200万に広げる」(案 C)。窓口が本番の関数 `beat_quest_rank_put` の上限を
> 500000 → 2000000 に変えて流し済み(`pg_get_functiondef` の中身をそのまま・数字1か所だけ置き換え。確かめ `prosrc like '%2000000%'` が true)。
> 記録の移行ファイルは `supabase/migrations/202612120003_beat_quest_rank_cap_2m.sql`(`202612120002` と同じ中身で数字だけ 2000000)。
> 下の「流さなくてよい」は、流す前の見立ての記録として残す。

## 先に結論(流す前の見立て): 今は流さなくてよい(推奨)

総ダメージの上限(固有効果も含めて ×2.4 まで)を入れた後の、今週のボスへの4ラウンドの合計のいちばん高い所を測った
(`N=200 node docs/progress/beat-quest-design-2026-12-11/balance-sim.js --plan --rest` の ②)。
全部満点・会心型は全部会心・装備は上限いっぱい・今の本体のボス3体のうち高い方。

| Lv(覚醒の段) | 装備なし | 装備の上限 ×2.4 | ×2.4・ガッツを気にしない | 同じ種族3体で組めたとして(上の見積もり) | 上限 500,000 に対して |
| --- | --- | --- | --- | --- | --- |
| Lv50(0) | 35,944 | 86,278 | 107,996 | 130,308 | 26% |
| Lv60(1) | 41,004 | 98,568 | 123,192 | 147,744 | 30% |
| Lv70(2) | 45,996 | 110,482 | 138,356 | 167,244 | 33% |

- いちばん上の見積もり(覚醒2・Lv70・同じ種族3体・ガッツを気にしない)でも 167,244。上限 500,000 の約3分の1
- 直す前の式(×2.4 に連打の手甲 ×1.6 と賭けの指輪 ×1.6 が掛かる)だと同じ条件で 347,868(70%)。ミハリの指摘はこの形の時の話で、総ダメージの上限で遠のいた
- 上限に近づくのは、Lv の上限を設計書の 100(覚醒 110・120)へ上げる時と、威力の高い技(設計書の技を覚える Lv 50・75)を足す時。その PR と同じ時に下の SQL を流す

## 手順(流す時)

1. Lv の上限・新しい技を本体に入れる PR ができたら、上の道具の ② を回し直し、いちばん上の見積もりが 2,000,000 の半分より下にあることを確かめる(超えるなら数字を上げる)
2. 下の SQL を1回流す(関数 `beat_quest_rank_put` を同じ中身で作り直し、上限の数字だけ 500,000 → 2,000,000。表・見え方・権限・今ある記録には触らない。何度流しても同じ)
3. 確かめ: `select prosrc like '%2000000%' from pg_proc where proname = 'beat_quest_rank_put';` が `true`
4. 流した SQL は `supabase/migrations/` へ新しいファイルで足す(その PR で)

元に戻す時は、同じ SQL の `2000000` を `500000` にして流す(記録は消えない。上限より大きい記録が既にあっても、そのまま残る)。

## SQL の本文

```sql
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
  v_cap := case when v_kind = 'boss' then 2000000 else 9999 end; -- 変えるのはこの数字だけ(今は 500000)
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
```

今の関数は `supabase/migrations/202612120002_beat_quest_rank_period.sql`(#9757 で、遠征を始めた週 `period` を受ける形に差し替えた物)。上の本文はそれと同じ中身で、違いは上限の行の数字と行末の注釈だけ。
**2026-12-12 夜に作り直した**: 前の版のこの資料は1本目(`202612120001`)の関数を元にしていて、流すと #9757 の直し(始めた週で受ける)が巻き戻る形だった。流していないので実害は無い。

## 上限をどうするかの選択肢(社長・窓口の判断)

| 案 | 上限 | 良い所 | 気になる所 |
| --- | --- | --- | --- |
| **A(推奨)今のまま** | 500,000 | SQL を流さなくてよい。いちばん上の見積もり 167,244 の約3倍の余裕 | 見積もりの3倍までの作った記録は通る(今も同じ) |
| B 絞る | 250,000(見積もりの約1.5倍) | 作った記録が入りにくい | Lv の上限・技・敵を足すたびに見直しが要る。見直しを忘れると本物の記録が `over_cap` で落ちる |
| C 先に広げる | 2,000,000 | Lv の上限を 100 にしても足りる | 今は広げる理由が無い(作った記録が入りやすくなるだけ) |

B・C のどちらも、上の SQL の数字1つを変えて流す(B は `250000`)。確かめは `select prosrc like '%<その数字>%' from pg_proc where proname = 'beat_quest_rank_put';`。

2026-12-12 夜に main(#9747・#9757・#9760 が入った後)で測り直して、表の数字は同じ。ランキングに載るのは段2(HARD)で始めた遠征だけ(#9757)で、見積もりも段2。

## 追記(2026-12-12 深夜・opus の会話): 選べる子を31種にした時・刻印2つを入れた時

台帳 r1212-001 追記17(選べる子を23体31種に)の表の数字と音楽の技(`docs/progress/beat-quest-roster-2026-12-12/PLAN.md` §2・§4)を、
道具の写しに差し込んで ② を回し直した(本体は8種のまま・写しは作業用の場所だけ)。

| Lv(覚醒の段) | 上から3体の合計 8種 → 31種(装備の上限 ×2.4) | いちばん強い種族×3(×2.4・ガッツを気にしない) 8種 → 31種 | 上限 500,000 に対して |
| --- | --- | --- | --- |
| Lv50(0) | 86,278 → 96,660 | 130,308 → 130,308 | 26% |
| Lv60(1) | 98,568 → 110,355 | 147,744 → 147,744 | 30% |
| Lv70(2) | 110,482 → 124,047 | **167,244 → 167,244** | 33% |

- 上の3体は ジャック・クロミー・イルミネ(ガッツを気にしないとゴーレム・クロミー・剣士モッチー)。**いちばん上の見積もりはゴーレム3体のまま変わらない**(案の「ゴーレムの戦力 25.2 を超える子は作らない」・攻撃 18 が上限、が効いている)
- 刻印 MARVELOUS(+40%)・フルコンボ(+50%)を本体に入れた(装備は公開の印を切ったまま)。どちらも「その番の足し算」で総ダメージの上限(×2.0〜×2.4)の内側に入るので、上の「装備の上限 ×2.4」の列は変わらない
- 結論は前と同じ: **500,000 のまま・SQL は流さない**(案 A)。見直すのは Lv の上限を上げる時と、威力の高い技を足す時
