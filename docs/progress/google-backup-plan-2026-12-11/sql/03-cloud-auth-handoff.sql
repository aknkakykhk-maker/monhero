-- クラウドに預ける 段4: iPhone のホーム画面のアプリで、ログインがアプリに戻らないときの受け渡し(2026-12-11 開発部クラフト)
-- 流すのは窓口(1回)。何度流しても同じ結果になる。01・02 とは別の、新しい表と関数を作るだけ。今ある表には触らない。
--
-- 流れ: ホーム画面のアプリが使い捨ての印(nonce)を作り、戻る先に ?mhh=<印> を付けて Google のログインを開く。
--   ログインのあと Safari 側(アプリと保存の置き場が別)に戻ってしまったら、そのページが ?code= を印と一緒にここへ置く。
--   アプリは前に戻ってきたとき、印で code を受け取り、アプリの中にだけある合言葉(PKCE の verifier)で鍵に替える。
-- 安全: code は PKCE なので、合言葉なしでは鍵に替えられない。印は推測できない長さ(32〜64 字)。10 分で消える。1回受け取ったら消える。
-- 表には誰も直接さわれない(RLS 入・policy なし)。置く・受け取るは下の2つの関数だけ(security definer)。

create table if not exists public.cloud_auth_handoff (
  nonce      text        primary key check (nonce ~ '^[A-Za-z0-9_-]{32,64}$'),
  code       text        not null check (char_length(code) between 8 and 512),
  created_at timestamptz not null default now()
);
comment on table public.cloud_auth_handoff is 'ホーム画面のアプリへログインを受け渡す一時の置き場(10分で消える)。2026-12-11';

alter table public.cloud_auth_handoff enable row level security;
revoke all on public.cloud_auth_handoff from anon, authenticated;

-- 置く(Safari 側のページ。ログイン前なので anon で呼ぶ)。同じ印には1回だけ。古い物はついでに消す
create or replace function public.cloud_handoff_put(p_nonce text, p_code text)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
begin
  if p_nonce is null or p_nonce !~ '^[A-Za-z0-9_-]{32,64}$' or p_code is null or char_length(p_code) not between 8 and 512 then
    return jsonb_build_object('ok', false, 'reason', 'bad_input');
  end if;
  delete from public.cloud_auth_handoff where created_at < now() - interval '10 minutes';
  insert into public.cloud_auth_handoff (nonce, code) values (p_nonce, p_code)
  on conflict (nonce) do nothing;
  return jsonb_build_object('ok', true);
end;
$$;

-- 受け取る(アプリ。ログイン前なので anon で呼ぶ)。受け取ったら消す。10 分より古い物は渡さない
create or replace function public.cloud_handoff_take(p_nonce text)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  v_code text;
begin
  if p_nonce is null or p_nonce !~ '^[A-Za-z0-9_-]{32,64}$' then
    return jsonb_build_object('ok', false, 'reason', 'bad_input');
  end if;
  delete from public.cloud_auth_handoff
   where nonce = p_nonce and created_at >= now() - interval '10 minutes'
  returning code into v_code;
  if v_code is null then
    return jsonb_build_object('ok', false, 'reason', 'none');
  end if;
  return jsonb_build_object('ok', true, 'code', v_code);
end;
$$;

revoke all on function public.cloud_handoff_put(text, text) from public;
revoke all on function public.cloud_handoff_take(text) from public;
grant execute on function public.cloud_handoff_put(text, text) to anon, authenticated;
grant execute on function public.cloud_handoff_take(text) to anon, authenticated;

-- 確かめ(流したあとに見る)
-- select relrowsecurity from pg_class where oid = 'public.cloud_auth_handoff'::regclass;   -- true
-- select count(*) from pg_policies where tablename = 'cloud_auth_handoff';                -- 0(直接さわれない)
-- select privilege_type from information_schema.role_table_grants where table_name = 'cloud_auth_handoff' and grantee in ('anon','authenticated');  -- 0 行
-- select proname, prosecdef from pg_proc where proname in ('cloud_handoff_put','cloud_handoff_take');  -- どちらも t
