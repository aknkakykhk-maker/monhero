-- MFバトルカード 公式杯: 対戦表の答えに「エントリーの早い順」(ord)を足す(2026-12-22 総点検186番)
--   勝ち数も倒した数も並んだとき、サーバー(card-tournament-run)はエントリーの早い人を上にする。画面は席の番号の順で並べていたので、順位が食い違うことがあった。
--   表・データは変えない。関数 card_tournament_view を同じ形で置き直し、entries の1人ごとに ord(0から・小さいほど早い)を足すだけ。何度流しても同じ。
--   ゲームの更新と、どちらを先に流しても動く(ord が無いときは、画面は前と同じ並べ方をする)。
--   元に戻すとき: CARD_TOURNAMENT_APPLY.sql の前の版の card_tournament_view を流し直す
--   ★中身は CARD_TOURNAMENT_APPLY.sql の card_tournament_view と同じ(card-tour-history-sql-check.js が見比べる)

create or replace function public.card_tournament_view(p_tour text, p_owner text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'tour', (select jsonb_build_object('id', t.id, 'name', t.name, 'open_on', t.open_on, 'entry_until', t.entry_until, 'status', t.status,
               'first_day', t.first_day, 'done_day', t.done_day, 'groups', t.groups, 'rewards', t.rewards) from card_tournaments t where t.id = p_tour),
    'me', exists (select 1 from card_tournament_entries e where e.tournament_id = p_tour and e.owner_id = p_owner and not e.dropped),
    'entries', coalesce((select jsonb_agg(jsonb_build_object(
        'seat_id', e.seat_id, 'mine', e.owner_id is not null and e.owner_id = p_owner, 'is_assist', e.is_assist, 'assist_id', e.assist_id,
        'user_name', e.user_name, 'icon', e.icon, 'profile_frame', e.profile_frame, 'monsters', e.deck -> 'monsters',
        'grp', e.grp, 'seat', e.seat, 'final_seat', e.final_seat, 'place', e.place, 'wins', e.wins, 'ord', e.ord) order by e.grp, e.seat, e.entered_at)
      from (select x.*, dense_rank() over (order by date_trunc('milliseconds', x.entered_at)) - 1 as ord
              from card_tournament_entries x where x.tournament_id = p_tour and not x.dropped) e), '[]'::jsonb),
    'matches', coalesce((select jsonb_agg(jsonb_build_object(
        'id', m.id, 'stage', m.stage, 'grp', m.grp, 'day', m.day, 'a', m.a_seat, 'b', m.b_seat, 'play_on', m.play_on, 'visible_at', m.visible_at,
        'winner', case when m.visible_at <= now() then m.winner end,
        'kos', case when m.visible_at <= now() then to_jsonb(m.kos) end,
        'decided', case when m.visible_at <= now() then m.decided end,
        'live', case when m.visible_at <= now() then m.live end) order by m.day, m.stage, m.grp, m.id)
      from card_tournament_matches m where m.tournament_id = p_tour), '[]'::jsonb))
$$;
