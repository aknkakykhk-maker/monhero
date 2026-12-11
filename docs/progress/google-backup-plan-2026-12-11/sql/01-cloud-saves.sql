-- クラウドに預ける 段1: 表・バケット・権限(RLS)・「比べて書く」(2026-12-11 開発部クラフト・r1211-013/014)
-- 流すのは窓口(Supabase の SQL Editor か execute_sql で1回)。何度流しても同じ結果になる形にしてある。
-- 今ある表(rankings・breeder_profiles・friend_* など)には一切触らない。新しく作るだけ。

-- ===== 1. 要約の表(中身は Storage。ここは要約と「どの版か」だけ) =====
create table if not exists public.cloud_saves (
  user_id        uuid        not null references auth.users (id) on delete cascade,
  slot           text        not null check (slot in ('latest', 'before_restore', 'not_chosen')),
  rev            bigint      not null default 1 check (rev >= 1),
  object_path    text        not null check (char_length(object_path) between 1 and 200),
  saved_at       timestamptz not null default now(),
  device_id      text        check (device_id is null or device_id ~ '^[a-z0-9]{12,40}$'),
  last_played_at timestamptz,
  size_bytes     integer     check (size_bytes is null or size_bytes between 0 and 5242880),
  hash           text        check (hash is null or hash ~ '^[0-9a-f]{16,64}$'),
  summary        jsonb       not null default '{}'::jsonb check (jsonb_typeof(summary) = 'object' and pg_column_size(summary) < 4096),
  primary key (user_id, slot)
);

comment on table public.cloud_saves is 'クラウドに預けたセーブの要約(1人3枠)。中身は Storage の cloud-saves バケット。2026-12-11';

alter table public.cloud_saves enable row level security;

-- 自分の行だけ読める。ゲームは下の「比べて書く」関数で書く(じかに書けても RLS で自分の行にしか届かない)
drop policy if exists cloud_saves_select_own on public.cloud_saves;
create policy cloud_saves_select_own on public.cloud_saves
  for select to authenticated
  using (user_id = auth.uid());

revoke all on public.cloud_saves from anon;
revoke delete on public.cloud_saves from authenticated;
grant select on public.cloud_saves to authenticated;

-- ===== 2. 比べて書く(食い違い防止) =====
-- p_expected_rev: この端末が最後に見た「最新」の rev。まだ無いと思っているときは null。
-- 'latest' は、クラウドの rev と p_expected_rev が同じときだけ書く。違えば書かずに ok=false と今の rev を返す
--   (呼んだ端末は「どちらのデータで遊びますか」の窓を出す)。
-- 'before_restore' と 'not_chosen' は控えなので、比べずに上書きする。
create or replace function public.cloud_save_put(
  p_slot           text,
  p_expected_rev   bigint,
  p_object_path    text,
  p_device_id      text,
  p_last_played_at timestamptz,
  p_size_bytes     integer,
  p_hash           text,
  p_summary        jsonb
) returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_cur public.cloud_saves%rowtype;
  v_new bigint;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'reason', 'not_signed_in');
  end if;
  if p_slot not in ('latest', 'before_restore', 'not_chosen') then
    return jsonb_build_object('ok', false, 'reason', 'bad_slot');
  end if;
  -- 中身の置き場は自分のフォルダの中だけ
  if p_object_path is null or split_part(p_object_path, '/', 1) <> v_uid::text then
    return jsonb_build_object('ok', false, 'reason', 'bad_path');
  end if;

  select * into v_cur from public.cloud_saves
   where user_id = v_uid and slot = p_slot
   for update;

  if p_slot = 'latest' and (
       (found and (p_expected_rev is null or p_expected_rev <> v_cur.rev))
    or (not found and p_expected_rev is not null)
  ) then
    return jsonb_build_object('ok', false, 'reason', 'conflict',
      'current_rev', case when found then v_cur.rev else null end,
      'current_saved_at', case when found then v_cur.saved_at else null end,
      'current_device_id', case when found then v_cur.device_id else null end,
      'current_summary', case when found then v_cur.summary else null end);
  end if;

  v_new := case when found then v_cur.rev + 1 else 1 end;

  insert into public.cloud_saves as c
    (user_id, slot, rev, object_path, saved_at, device_id, last_played_at, size_bytes, hash, summary)
  values
    (v_uid, p_slot, v_new, p_object_path, now(), p_device_id, p_last_played_at, p_size_bytes, p_hash, coalesce(p_summary, '{}'::jsonb))
  on conflict (user_id, slot) do update set
    rev = excluded.rev, object_path = excluded.object_path, saved_at = excluded.saved_at,
    device_id = excluded.device_id, last_played_at = excluded.last_played_at,
    size_bytes = excluded.size_bytes, hash = excluded.hash, summary = excluded.summary;

  return jsonb_build_object('ok', true, 'rev', v_new);
end;
$$;

revoke all on function public.cloud_save_put(text, bigint, text, text, timestamptz, integer, text, jsonb) from public, anon;
grant execute on function public.cloud_save_put(text, bigint, text, text, timestamptz, integer, text, jsonb) to authenticated;

-- 関数の中から表へ書けるよう、関数の持ち主の権限ではなく「呼んだ人(authenticated)の RLS」で書く形にしている。
-- そのため authenticated に insert / update を戻し、RLS で「自分の行だけ」に絞る(じかに書かれても他人の行には届かない)。
grant insert, update on public.cloud_saves to authenticated;
drop policy if exists cloud_saves_insert_own on public.cloud_saves;
create policy cloud_saves_insert_own on public.cloud_saves
  for insert to authenticated
  with check (user_id = auth.uid());
drop policy if exists cloud_saves_update_own on public.cloud_saves;
create policy cloud_saves_update_own on public.cloud_saves
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
-- delete の権限・policy は作らない(枠は上書きで回す)。預けた物を消す口は段2で別の関数として足す。

-- ===== 3. 中身の置き場(Storage の非公開バケット) =====
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cloud-saves', 'cloud-saves', false, 5242880, array['application/octet-stream'])
on conflict (id) do nothing;

-- 置き場は cloud-saves/<自分の user_id>/... だけ。他人のフォルダは読めない・書けない
drop policy if exists cloud_saves_obj_select_own on storage.objects;
create policy cloud_saves_obj_select_own on storage.objects
  for select to authenticated
  using (bucket_id = 'cloud-saves' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists cloud_saves_obj_insert_own on storage.objects;
create policy cloud_saves_obj_insert_own on storage.objects
  for insert to authenticated
  with check (bucket_id = 'cloud-saves' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists cloud_saves_obj_update_own on storage.objects;
create policy cloud_saves_obj_update_own on storage.objects
  for update to authenticated
  using (bucket_id = 'cloud-saves' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'cloud-saves' and (storage.foldername(name))[1] = auth.uid()::text);

-- 古い版の中身(表から指されなくなった物)を片づけるため、自分のフォルダの物だけ消せる。
-- 表の行は消せないので、「最新」を指している中身を消しても表の rev・要約は残る(段2で消す前に表を見て、指されている物は消さない)
drop policy if exists cloud_saves_obj_delete_own on storage.objects;
create policy cloud_saves_obj_delete_own on storage.objects
  for delete to authenticated
  using (bucket_id = 'cloud-saves' and (storage.foldername(name))[1] = auth.uid()::text);

-- ===== 4. 確かめ(流したあとに見る) =====
-- select relrowsecurity from pg_class where oid = 'public.cloud_saves'::regclass;        -- true
-- select policyname, cmd from pg_policies where tablename = 'cloud_saves' order by 1;     -- select / insert / update の3つ
-- select id, public, file_size_limit from storage.buckets where id = 'cloud-saves';      -- public = false
-- select policyname, cmd from pg_policies where schemaname = 'storage' and policyname like 'cloud_saves_obj_%' order by 1;  -- 4つ
