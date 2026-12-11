-- クラウドに預ける 段2: 預けた物を消す口(2026-12-11 開発部クラフト・r1211-014)
-- 流すのは窓口(1回)。何度流しても同じ結果になる。01-cloud-saves.sql を流したあとに流す。
-- プライバシーの一文「預けたデータを消したいときは消せます」のため。本人の3つの枠の行だけを消す。
-- 表に delete の権限は渡さない(01 のまま)。消すのはこの関数だけで、auth.uid() の本人の行に限る。
-- 中身(Storage の cloud-saves/<user_id>/...)は、ゲームが自分のフォルダの物を消す(01 で作った delete の policy)。

create or replace function public.cloud_save_forget()
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_n integer;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'reason', 'not_signed_in');
  end if;
  delete from public.cloud_saves where user_id = v_uid;
  get diagnostics v_n = row_count;
  return jsonb_build_object('ok', true, 'deleted', v_n);
end;
$$;

revoke all on function public.cloud_save_forget() from public, anon;
grant execute on function public.cloud_save_forget() to authenticated;

-- 確かめ(流したあとに見る)
-- select prosecdef, proconfig from pg_proc where proname = 'cloud_save_forget';   -- t / {search_path=pg_catalog, public, pg_temp}
-- select privilege_type from information_schema.role_table_grants where table_name = 'cloud_saves' and grantee = 'authenticated';  -- SELECT だけ(変わらない)
