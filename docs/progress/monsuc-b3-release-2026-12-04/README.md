# モンサク β3 の公開(r1204-044)・2026-12-04

開発部 クラフトくん。社長「すぐ公開の準備を始める」。

## したこと

| 物 | 中身 |
| --- | --- |
| 公開の印 | `RELEASE_FLAGS.monsucBeta3: true`(`src/parts/17-release-changelog-login-missions.jsx`) |
| β3 の入り方 | `56-monsuc-beta.jsx` の `msxBeta3Rel()`(印が真か)・`msxBeta3On(dbg)`(印が真、または印が偽のときデバッグの入口で切替が入)・`msxRunIsB3(run)` |
| 新しい育成 | 印が真なら、デバッグの切替が無くても、みんなの新しい育成が β3 の中身ぜんぶで始まる(`56-monhero-success-main.jsx` の `startRunNow`)。<br>共通: アシモンの相性 `assistFit`(afit)・体力のアシスト `hpAssist3`(hp3)・受け継ぐもの `uketsugu3`(uk3)・助手の服 `wear`<br>みゅあ: キラキラ声援 `aidSkill3`(ax3)+褒め 0.5 `muaHalf`(mh05) / きき: 一撃入魂 `aidSkill3`(ax3) / あつ: あつ流アレンジ `atsuArrange3`(ar3)(あつの特色「朝の積み重ね」#8760 も ar3 の育成で効く。あつは ax3 を持たない)<br>芯へ `rankBeta3: true` を渡し、育成の記録の `rankBeta` が 3 になる |
| 選べる助手 | みゅあ・あつ・きき(`msxBetaAidOk`)。ほかの5人は「準備中」のまま |
| 見た目 | 助手ごとの見た目(aidlook)は β3 で始めた育成だけ。準備画面の札(ききの効き「失敗率 −5」・みゅあの褒め)は β3 の文。始める前の見込み(はじめの能力・上限アップ)も相性の数え方で出す |
| 受け継がせる技 | マスモン・メモモンの画面の「受け継がせる技」の欄が誰にでも出る(題の「(β3の試し)」は外れる) |
| 途中の育成 | 公開の前に始めた途中の育成は、記録の印(rankBeta 2・β3 の印なし)のまま最後まで今までどおり。芯の `restore` は保存の rankBeta(1・2・3)をそのまま読み、印も保存のまま読み直す。見た目(aidlook)・服も替えない |
| デバッグの切替 | 印が偽のときは今までどおり(デバッグの入口の試し・ランキングへ送らない)。印が真の間は、デバッグの入口で始めた育成も β3(ランキングへは今までどおり送らない) |

## ランキング

β2 と同じ形で β3 を分けた(`56-monsuc-rank.jsx`)。

- 送る: `rankBeta === 3` の育成は、β3 の中身がそろっているときだけ(`monsucRankB3Ok`)`rank_beta: 3` で `rpc/monsuc_rank_submit_beta3` へ。欠けた育成は送らない
- β2 までの決まりは変えない: `rankBeta` が 3 でない育成で β3 の印(afit・mh05・hp3・ax3・uk3・ar3)を持つもの・みゅあ以外の助手は今までどおり送らない
- 読む: 見え方 `monsuc_rank_all_beta3`・`monsuc_rank_lineage_beta3`。画面の切り替えは印が真なら「β3・β2・β1」で β3 が先頭(偽なら今までの「β2・β1」)。引退の画面の順位も β3 の見え方から
- 登録待ち(`mh_monsuc_rank_pending_v1`)は行の `rank_beta` で送り先を決めるので、SQL を流す前に引退した β3 の育成は、流したあとに自動で送られる(送れない間は登録待ちに残る)
- 見張り: `tools/success/monsuc-rank-check.js` の ⑫

## ヘルプ・お知らせ

- 更新履歴の先頭(未来の日付のクリスマスの項目の次)に β3 公開のお知らせ(`releaseFlag:'monsucBeta3'`・告知 `update_notice_monsuc_beta3_v1`・`type:'content'`)。
  下書き(`docs/progress/monsuc-b3-help-2026-12-04/README.md`)から、いまの仕様に合わせて直した: 詳しい説明はヘルプ「助手ごとの特別な力」へ案内/見た目の枠/受け継がせる技を選べる/上限アップ・修行・体力のアシストの見直し/ランキングが β3 で分かれる。
  シナリオと助手の表示は先に公開済み(10:36 の項目)なので外した
- ヘルプ: 「ランキング」の段落を β3 版に(印で出し分け)・「β版について」の助手のひとことから「助手はあたしだけ」を外した・
  「アシモンの相性(β3)」「体力のアシスト(β3)」「受け継ぐもの(β3)」の注を足した(印で出る)。「助手ごとの特別な力」は前のまま(数字は芯と同じ)

## 止め絵(幅390・320。HOME の入口から・デバッグの切替なし)

- `01-scenario-*` お話を選ぶ段 / `02-aid-{mua,atsu,kiki}-*` 助手の段(3人が選べる・ききの効きは「失敗率 −5」)/ `03-rank-*` ランキング(β3・β2・β1、β3 が先頭)

## SQL(窓口が流す・自分では流していない)

ファイル: `supabase/migrations/202612040002_monsuc_rank_beta3.sql`(同じ物を `docs/sql/monsuc-rank/MONSUC_RANK_BETA3.sql`)。
v7(`202612040001_monsuc_rank_v7_coach.sql`)を流してあることが前提。既存の行は書き換えない。

手順:
1. Supabase の SQL Editor を開く
2. 下の本文をそのまま貼って流す(`begin`〜`commit` の1回)
3. 確かめ(下の「確かめの SQL」)を流し、`rank_beta` の check に 3 が入り、見え方2つと関数1つがあることを見る

```sql
begin;

do $$
declare c record;
begin
  for c in select conname from pg_constraint
            where conrelid = 'public.monsuc_finishes'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%rank_beta%'
  loop
    execute format('alter table public.monsuc_finishes drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.monsuc_finishes add constraint monsuc_finishes_rank_beta_check check (rank_beta in (1, 2, 3));

create or replace view public.monsuc_rank_all_beta3 as
  select run_id, user_name, child_name, species, lineage, dye, stats, jsonb_array_length(techs) as tech_count, lv,
         coalesce(power_v3, power) as power, coalesce(grade_v3, grade) as grade, finished_at,
         rank() over (order by coalesce(power_v3, power) desc, finished_at asc) as place, loyal, pop, techs, tech_detail, cap_detail, apt_detail, coach
  from public.monsuc_finishes where not hidden and rank_beta = 3;
create or replace view public.monsuc_rank_lineage_beta3 as
  select run_id, user_name, child_name, species, lineage, dye, stats, jsonb_array_length(techs) as tech_count, lv,
         coalesce(power_v3, power) as power, coalesce(grade_v3, grade) as grade, finished_at,
         rank() over (partition by lineage order by coalesce(power_v3, power) desc, finished_at asc) as place, loyal, pop, techs, tech_detail, cap_detail, apt_detail, coach
  from public.monsuc_finishes where not hidden and rank_beta = 3;
revoke all on public.monsuc_rank_all_beta3     from anon, authenticated;
revoke all on public.monsuc_rank_lineage_beta3 from anon, authenticated;
grant select on public.monsuc_rank_all_beta3     to anon, authenticated;
grant select on public.monsuc_rank_lineage_beta3 to anon, authenticated;

create or replace function public.monsuc_rank_submit_for_beta(p_owner text, p_key text, p_row jsonb, p_beta integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  result jsonb;
  id text := p_row->>'run_id';
  all_place bigint;
  lineage_place bigint;
  v_coach text := p_row->>'coach';
begin
  result := public.monsuc_rank_submit_v6(p_owner, p_key, p_row);
  if result->>'ok' is distinct from 'true' then return result; end if;
  if p_beta in (2, 3) and result->>'reason' is distinct from 'dup' then
    update public.monsuc_finishes set rank_beta = p_beta where run_id = id and owner_id = p_owner;
  end if;
  if result->>'reason' is distinct from 'dup' and jsonb_typeof(p_row->'coach') = 'string' and v_coach ~ '^[a-z]{1,16}$' then
    update public.monsuc_finishes set coach = v_coach where run_id = id and owner_id = p_owner and coach is null;
  end if;
  if p_beta = 3 then
    select place into all_place from public.monsuc_rank_all_beta3 where run_id = id;
    select place into lineage_place from public.monsuc_rank_lineage_beta3 where run_id = id;
  elsif p_beta = 2 then
    select place into all_place from public.monsuc_rank_all_beta2 where run_id = id;
    select place into lineage_place from public.monsuc_rank_lineage_beta2 where run_id = id;
  else
    select place into all_place from public.monsuc_rank_all where run_id = id;
    select place into lineage_place from public.monsuc_rank_lineage where run_id = id;
  end if;
  return result || jsonb_build_object('place_all', all_place, 'place_lineage', lineage_place);
end $$;
revoke all on function public.monsuc_rank_submit_for_beta(text,text,jsonb,integer) from public, anon, authenticated, service_role;

create or replace function public.monsuc_rank_submit_beta3(p_owner text, p_key text, p_row jsonb)
returns jsonb language sql security definer set search_path = public as $$
  select public.monsuc_rank_submit_for_beta(p_owner, p_key, p_row, 3);
$$;
revoke all on function public.monsuc_rank_submit_beta3(text,text,jsonb) from public;
grant execute on function public.monsuc_rank_submit_beta3(text,text,jsonb) to anon, authenticated, service_role;
notify pgrst, 'reload schema';
commit;
```

確かめの SQL(読むだけ):

```sql
select pg_get_constraintdef(oid) from pg_constraint where conrelid = 'public.monsuc_finishes'::regclass and conname = 'monsuc_finishes_rank_beta_check';
select to_regclass('public.monsuc_rank_all_beta3') as all3, to_regclass('public.monsuc_rank_lineage_beta3') as lin3,
       to_regprocedure('public.monsuc_rank_submit_beta3(text,text,jsonb)') as fn3;
select rank_beta, count(*) from public.monsuc_finishes group by rank_beta order by rank_beta;
```

- 3つ目は流す前と後で数が変わらないこと(既存の行を書き換えていない)
- 戻すとき: 端末の印 `monsucBeta3` を偽にする(β3 の育成の新しい開始が止まる)。SQL は足しただけなので戻さなくても β1・β2 は今までどおり

## 本番の送信の確かめ(SQL のあと・マージの前)

`monsuc_rank_submit_beta3` を本番の形で1回呼べるか(見え方を読む `GET /rest/v1/monsuc_rank_all_beta3?select=run_id&limit=1` が 200 で返ること・関数が 404 でないこと)を確かめてからマージする。
