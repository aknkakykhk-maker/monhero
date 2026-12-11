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

-- 自分の行だけ読める。表には select だけ渡す。書くのは下の「比べて書く」関数だけ
-- (関数は security definer で、auth.uid() の本人の行だけを書く。じかの insert / update / delete はさせない)
drop policy if exists cloud_saves_select_own on public.cloud_saves;
create policy cloud_saves_select_own on public.cloud_saves
  for select to authenticated
  using (user_id = auth.uid());

-- 前の版で作った書く権限・policy が残っていれば外す(何度流しても同じ形になるように)
drop policy if exists cloud_saves_insert_own on public.cloud_saves;
drop policy if exists cloud_saves_update_own on public.cloud_saves;

revoke all on public.cloud_saves from anon;
revoke insert, update, delete, truncate, references, trigger on public.cloud_saves from authenticated;
grant select on public.cloud_saves to authenticated;

-- ===== 2. 比べて書く(食い違い防止) =====
-- p_expected_rev: この端末が最後に見た「最新」の rev。まだ無いと思っているときは null。
-- 'latest' は、クラウドの rev と p_expected_rev が同じときだけ書く。違えば書かずに ok=false と今の rev を返す
--   (呼んだ端末は「どちらのデータで遊びますか」の窓を出す)。
--   行がまだ無いとき(初回)は on conflict do nothing で入れ、入らなかった(同時に別の端末が先に入れた)ら conflict を返す。
--   2台が同時に初回を書いても、後の端末は黙って上書きしない。
-- 'before_restore' と 'not_chosen' は控えなので、比べずに上書きする。
-- security definer: 表へじかに書く権限を authenticated に渡さないため。書く行は必ず auth.uid() の本人の行。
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
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_cur public.cloud_saves%rowtype;
  v_found boolean;
  v_new bigint;
  v_summary jsonb := coalesce(p_summary, '{}'::jsonb);
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'reason', 'not_signed_in');
  end if;
  if p_slot is null or p_slot not in ('latest', 'before_restore', 'not_chosen') then
    return jsonb_build_object('ok', false, 'reason', 'bad_slot');
  end if;
  -- 中身の置き場は自分のフォルダの中だけ
  if p_object_path is null or split_part(p_object_path, '/', 1) <> v_uid::text then
    return jsonb_build_object('ok', false, 'reason', 'bad_path');
  end if;

  select * into v_cur from public.cloud_saves
   where user_id = v_uid and slot = p_slot
   for update;
  v_found := found;

  if p_slot = 'latest' then
    if not v_found then
      if p_expected_rev is not null then
        return jsonb_build_object('ok', false, 'reason', 'conflict', 'current_rev', null);
      end if;
      -- 初回: 入れられたときだけ書けたことにする
      insert into public.cloud_saves
        (user_id, slot, rev, object_path, saved_at, device_id, last_played_at, size_bytes, hash, summary)
      values
        (v_uid, 'latest', 1, p_object_path, now(), p_device_id, p_last_played_at, p_size_bytes, p_hash, v_summary)
      on conflict (user_id, slot) do nothing
      returning rev into v_new;
      if v_new is null then
        select * into v_cur from public.cloud_saves where user_id = v_uid and slot = 'latest';
        return jsonb_build_object('ok', false, 'reason', 'conflict',
          'current_rev', v_cur.rev, 'current_saved_at', v_cur.saved_at,
          'current_device_id', v_cur.device_id, 'current_summary', v_cur.summary);
      end if;
      return jsonb_build_object('ok', true, 'rev', v_new);
    end if;
    if p_expected_rev is null or p_expected_rev <> v_cur.rev then
      return jsonb_build_object('ok', false, 'reason', 'conflict',
        'current_rev', v_cur.rev, 'current_saved_at', v_cur.saved_at,
        'current_device_id', v_cur.device_id, 'current_summary', v_cur.summary);
    end if;
    update public.cloud_saves set
      rev = v_cur.rev + 1, object_path = p_object_path, saved_at = now(), device_id = p_device_id,
      last_played_at = p_last_played_at, size_bytes = p_size_bytes, hash = p_hash, summary = v_summary
    where user_id = v_uid and slot = 'latest'
    returning rev into v_new;
    return jsonb_build_object('ok', true, 'rev', v_new);
  end if;

  -- 控えの枠('before_restore' / 'not_chosen'): 比べずに上書き
  insert into public.cloud_saves as c
    (user_id, slot, rev, object_path, saved_at, device_id, last_played_at, size_bytes, hash, summary)
  values
    (v_uid, p_slot, 1, p_object_path, now(), p_device_id, p_last_played_at, p_size_bytes, p_hash, v_summary)
  on conflict (user_id, slot) do update set
    rev = c.rev + 1, object_path = excluded.object_path, saved_at = excluded.saved_at,
    device_id = excluded.device_id, last_played_at = excluded.last_played_at,
    size_bytes = excluded.size_bytes, hash = excluded.hash, summary = excluded.summary
  returning rev into v_new;
  return jsonb_build_object('ok', true, 'rev', v_new);
end;
$$;

revoke all on function public.cloud_save_put(text, bigint, text, text, timestamptz, integer, text, jsonb) from public, anon;
grant execute on function public.cloud_save_put(text, bigint, text, text, timestamptz, integer, text, jsonb) to authenticated;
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
-- select policyname, cmd from pg_policies where tablename = 'cloud_saves' order by 1;     -- select の1つだけ
-- select privilege_type from information_schema.role_table_grants where table_name = 'cloud_saves' and grantee = 'authenticated';  -- SELECT だけ
-- select prosecdef, proconfig from pg_proc where proname = 'cloud_save_put';             -- t / {search_path=pg_catalog, public, pg_temp}
-- select id, public, file_size_limit from storage.buckets where id = 'cloud-saves';      -- public = false
-- select policyname, cmd from pg_policies where schemaname = 'storage' and policyname like 'cloud_saves_obj_%' order by 1;  -- 4つ
