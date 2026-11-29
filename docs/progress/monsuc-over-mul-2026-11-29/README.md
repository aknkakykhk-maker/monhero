# モンサク 999 を超えた分の効き 0.5倍(r1126-109 追記3・追跡表 r1129-027)

開発部クラフト。2026-11-29。前の点検と方針: [`../monsuc-inflation-2026-11-28/README.md`](../monsuc-inflation-2026-11-28/README.md)(§9 の本命案)

社長「バランス調整は公開しないで行ってある程度整ってからβ3として公開の流れね」

> 状態: **0.5倍は本命から外れた(台帳 r1126-109 追記7)。芯の0.5倍の仕組みは「相性(厳しめ)」に置き換えた**(`DESIGN.md` §7)。
> 下の §1〜§3 は 0.5倍を入れたときの記録(道具 `monsuc-over-mul-sim.js`・検査 `monsuc-over-mul-check.js` は置き換えで外した)。§4 の β3 の設計(ランキングの枠・SQL)は、育成の印を `ovm` → `afit` に読み替えればそのまま使える。

## 1. 作った物

| 所 | 中身 |
|---|---|
| 芯 `monster-hero/data/monhero-success.js` | `overMulOf`・`overEff` を足し、編成の子が次の子へ効く3か所 ①上限アップ `capUpOf` ②能力の補正 `memberOf` の bonus ③はじめの能力 `startAdd` で、999 を超えた分を ×倍率 で数える。`newRun({ overMul })` に 0より大きく1より小さい数を渡したときだけ入り、そのときだけ育成に `ovm` を残す(途中の読み直し `restore` も始めたときの倍率のまま)。子の能力・総合力・ランクの表示・記録は変えない(数え方だけ)。`VERSION` は 9 のまま |
| ゲーム `56-monhero-success-main.jsx` | デバッグの入口(デバッグ設定の「モンヒロサクセス β(試す)」)の HOME のデバッグ欄に「999超えの効き ×0.5」の切替。入にすると次に始める育成から入る。印は新しいキー `mh_monsuc_dbg_overmul_v1`(この端末だけ・`'1'` か無し) |
| ゲーム `56-monsuc-rank.jsx` | `ovm` を持つ育成は送る中身を作らない(今の β1・β2 の枠へ送らない)。デバッグの入口の育成はもともと送らないが、同じ保存を通常の入口で続けた場合の守り |
| 検査 `tools/success/monsuc-over-mul-check.js` | 下の §2。`run-checks.js --changed` が芯・この2部品・検査を触ったときに選ぶ |
| 道具 `tools/success/monsuc-over-mul-play.js` | 芯だけで1回育てる手(検査と試算で共通) |
| 試算 `tools/success/monsuc-over-mul-sim.js` | 下の §3 |

デバッグ専用なので更新履歴・ヘルプには載せていない。

## 2. 切のとき今と1点も違わない証拠

`node tools/success/monsuc-over-mul-check.js`

- 前の芯(この仕組みを入れる前の main `7c9040dc`)を git から引き、**同じ種・同じ手**で 20 育成(4種 × 編成5つ: ベースモンだけ / 999 以下 / 能力 9,000 級 / 40,000 級 / 40,000 級 + 上限アップブースト最大)を回して、はじめの状態・終わりの状態・評価を JSON で丸ごと突き合わせる → **20件とも一致**
- 強い子 18体の `memberOf` と、編成5つの `capOfTeam` も前の芯とじかに一致
- 切の育成には `ovm` の項目が無い(保存の形は今と同じ)。おかしな倍率(1・0・-0.5・2・NaN・Infinity・文字の '0.5'・null)を渡しても切と同じ結果
- 入(0.5)のとき: 補正・はじめの能力・上限が「999 + 超えた分 × 0.5」で数えられる/999 以下の子だけの編成は入でも `ovm` のほかは同じ/強い編成では入のほうが弱くなる
- 入の育成を5ターンごとに保存して読み直しても、倍率はそのまま・総合力は同じ。切の育成を読み直しても `ovm` は付かない
- ゲーム側: 倍率を渡すのはデバッグの入口(`debug && msxDbgOvmRead()`)の1か所だけ・ほかの部品は渡さない・ランキングの送る中身は `ovm` の育成で null
- わざと芯を壊して(切のとき 5,000 を超える能力を1減らす)回すと NG 46件になることを確かめた(見張りが効いている)

## 3. 入のときの試算(本番に近い流れ)

`node tools/success/monsuc-over-mul-sim.js --players 8 --runs 150 --variant now,o05,o05G,nowG`(9分)。本物の芯(写しではない)と本番の試合 `msxR3Fight`。

流れ: 8人がそれぞれ 150回育てる。はじめのボックスは前の試算と同じ「育て終えた子らしい子」6体(real-S)。毎回
①ボックスの総合力の高い順に、種がなるべくばらばらな6体を編成にする ②育てる種は6種を順に ③46ターン(作戦は トレーニング重視・修行重視・大会多め・バランス の4つを人ごとに。トレーニングは伸びの大きい札を選ぶ)
④引退で総合力 → アシストポイント → おまかせ(本番の引退と同じ `AT.autoPick`)⑤ボックスへ入れて次へ。
前の試算(§9 の「代」= 30回ずつまとめて次の編成)と違い、**育てた子が次の回からすぐ編成に入る**。

表は 10回ごとに、その10回で育てた子(8人 × 10 = 80体)の中央と上位1割(9割の値)。全部の表: `sim-tables.md`・生の行: `sim-rows.jsonl.gz`。

### 3-1. 総合力の中央(上位1割)

| 回 | 今のまま | **0.5倍(本命)** | 0.5倍 + 上限アップブースト最大 | 今のまま + ブースト最大 |
|---|---|---|---|---|
| 1〜10 | 22,049(24,723) | 22,000(24,289) | 21,159(23,637) | 21,239(24,383) |
| 11〜20 | 25,228(31,426) | 22,121(26,289) | 20,645(23,414) | 21,339(24,366) |
| 21〜30 | 31,729(45,382) | 23,641(28,145) | 21,542(25,826) | 23,424(30,183) |
| 41〜50 | 49,191(94,638) | 25,072(29,337) | 22,101(27,049) | 26,043(62,213) |
| 61〜70 | 92,096(152,266) | 25,978(29,819) | 23,714(27,819) | 34,931(123,790) |
| 91〜100 | 167,197(264,510) | 26,708(30,806) | 24,377(29,082) | 55,684(266,085) |
| 121〜130 | 256,448(474,768) | 25,265(31,232) | 24,076(30,899) | 138,863(487,732) |
| 141〜150 | **383,069**(479,494) | **27,108**(31,942) | 25,890(31,198) | 195,192(466,432) |

### 3-2. いちばん高い能力の中央 / 上限の中央 / 勝率(0.5倍)

| 回 | いちばん高い能力 | 上限 | 勝率 |
|---|---|---|---|
| 1〜10 | 1,327 | 1,814 | 82.0% |
| 21〜30 | 2,507 | 3,042 | 82.3% |
| 51〜60 | 3,035 | 3,453 | 85.4% |
| 91〜100 | 3,154 | 3,630 | 85.2% |
| 141〜150 | 3,336 | 3,716 | 86.5% |

今のままは 141〜150回目で いちばん高い能力 86,871・上限 104,225・勝率 98.2%。

### 3-3. 強い子を1体借りた新しい人(ほかはベースモン・30回)

| | 借りた子(その流れの最後でいちばん強い子)のいちばん高い能力 | 総合力の中央(上位1割) |
|---|---|---|
| 今のまま | 104,413 | 101,580(106,220) |
| 0.5倍 | 3,742 | 16,678(18,258) |
| 0.5倍 + ブースト最大 | 5,405 | 16,350(20,270) |

(参考: 前の試算でベースモンだけなら 10,021)

### 3-4. 見立て

- **1回目は今と同じ**: 8人とも1回目の総合力が「今のまま」と1点も違わない(編成がまだ 999 以下)。差が出るのは 999 を超えた子が編成に入った2〜10回目から
- **0.5倍は止まる**: 総合力の中央は 40回目ごろから 25,000〜27,000 で横ばい、上位1割も 31,000 前後。上限は 3,700 前後へ寄っていく(計算上の行き先は約 4,000)。前の試算 §9(12代目 25,652)と同じ所に落ち着く
- **本番に近い流れの「今のまま」は前の試算よりずっと悪い**: 育てた子がすぐ次の編成に入るので、150回で中央 38万・いちばん高い能力 8.7万(前の試算は 12代 = 360回で 5.8万)。直さない場合の伸びは前の見立てより速い
- 勝率は 0.5倍で 82〜87%(今のままは 98% まで上がり大会が形だけになる)
- 強い子を借りた新しい人: 0.5倍なら 16,678 で、自分で何十回も育てた人の中央(約 26,000)を超えない

### 3-5. おかしな所と調整案

1. **上限アップブーストの最大は +10%(割合 30%)だった**。前の資料 §9-5 の「最大 +6%・26%」は、表の `genkai: 6`(値段のポイント)を上限と読み違えたもの。30% だと 6体 × 0.3 × 0.5 = 0.9 で、1 より小さいので止まりはするが、行き先が高く・遅い(上限は 150回目で 5,055 とまだ少しずつ伸びる。計算上の行き先は約 19,000 だが、能力の伸びが追いつかないので実際は届かない)。**総合力は 0.5倍と同じ所(中央 約26,000)で止まる**ので、そのままでもよい
   - 案A(推し): **このまま 0.5倍**。総合力が止まるのは確かめた。上限の数字だけがゆっくり伸びる
   - 案B: ブーストを積んでも上限がはっきり止まるように、①上限だけ 0.4倍(6 × 0.3 × 0.4 = 0.72)。上限の行き先 約 7,400
   - 案C: ブーストの最大を +6% に下げる(アシストの表を変える・持っている子の効きが下がるので非推奨)
2. 今のままにブースト最大を足すと伸びが遅く見える(150回で中央 19.5万)のは、ブーストにポイントを使うぶん他のアシストが減るため。止まってはいない
3. デバッグで入にしたときも、編成を選ぶ画面の「上限が上がる」の表示(`56-monhero-success-start.jsx` の `capOfTeam(members)`)は今の数え方のまま(β3 で直す・§4 ⑥)

## 4. β3 の準備の設計(公開はまだ。SQL は窓口が流す)

### 4-1. 端末(β3 を出すとき)

1. 芯: `VERSION` を 10 に。`newRun` は倍率を渡されなくても **0.5 を既定**にする(β3 の育成はみな `ovm: 0.5`)。新しい育成の `rankBeta` を 3 に
2. 芯 `restore`: いまは `raw.rankBeta === 2 ? 2 : 1`。**3 を足す**(`[1, 2, 3].includes(raw.rankBeta) ? raw.rankBeta : 1`)。β3 を出す前に始めた途中の育成(`ovm` 無し・rankBeta 2)は、今の数え方のまま最後まで遊べて β2 へ送る
3. ランキングの送る中身 `monsucRankRowOf`: 今の「`ovm` なら送らない」を「`rankBeta === 3` は `ovm === 0.5` のときだけ、`rankBeta` 1・2 は `ovm` が無いときだけ送る」に替える。`rank_beta: run.rankBeta`(1・2・3)
4. 送り先 `monsucRankPost`: 3 なら `monsuc_rank_submit_beta3`
5. 読み出し: `monsucRankRead({ beta })` の既定を 3 に、見え方の名前に `_beta3`。ランキングの画面は「β3(今)」を開き、β1・β2 は「記録」のタブで読むだけ
6. 倍率を通す所: 編成を選ぶ画面の上限の表示 `SUC.capOfTeam(members, 0.5)`・`SUC.memberOf(m, 0.5)`(補正の表示)・借りた子の効き
7. デバッグの切替(`mh_monsuc_dbg_overmul_v1`)は β3 で役目を終えるので、画面から外す(キーは読まないだけで消さない)
8. 更新履歴・ヘルプ・助手の告知: 「育てた子の能力はそのまま」「編成で 999 を超えた分の効きが半分になる」「ランキングは β3 へ。今までの順位は記録として残る」

### 4-2. サーバ(足すだけ。行は消さない・書き換えない)

今の決まり `check (rank_beta in (1, 2))` に 3 を足し、β3 の見え方2つと送る関数を足す。β1・β2 の見え方と送る関数はそのまま(古い端末からの送信も今までどおり β1・β2 へ入る)。
β3 の枠へは計算の版 10 以上の行だけを入れる(古い端末が間違えて送っても入らない)。

```sql
-- MONSUC_RANK_BETA3.sql(案)。β3 の端末を公開する直前に流す。既存の行は変えない
begin;
-- rank_beta の決まりに 3 を足す(列を足したときの名前は monsuc_finishes_rank_beta_check)
alter table public.monsuc_finishes drop constraint if exists monsuc_finishes_rank_beta_check;
alter table public.monsuc_finishes add constraint monsuc_finishes_rank_beta_check check (rank_beta in (1, 2, 3));

create or replace view public.monsuc_rank_all_beta3 as
  select run_id, user_name, child_name, species, lineage, dye, stats, jsonb_array_length(techs) as tech_count, lv,
         coalesce(power_v3, power) as power, coalesce(grade_v3, grade) as grade, finished_at,
         rank() over (order by coalesce(power_v3, power) desc, finished_at asc) as place, loyal, pop, techs, tech_detail, cap_detail, apt_detail
  from public.monsuc_finishes where not hidden and rank_beta = 3;
create or replace view public.monsuc_rank_lineage_beta3 as
  select run_id, user_name, child_name, species, lineage, dye, stats, jsonb_array_length(techs) as tech_count, lv,
         coalesce(power_v3, power) as power, coalesce(grade_v3, grade) as grade, finished_at,
         rank() over (partition by lineage order by coalesce(power_v3, power) desc, finished_at asc) as place, loyal, pop, techs, tech_detail, cap_detail, apt_detail
  from public.monsuc_finishes where not hidden and rank_beta = 3;
revoke all on public.monsuc_rank_all_beta3     from anon, authenticated;
revoke all on public.monsuc_rank_lineage_beta3 from anon, authenticated;
grant select on public.monsuc_rank_all_beta3     to anon, authenticated;
grant select on public.monsuc_rank_lineage_beta3 to anon, authenticated;

-- 送る関数: β2 と同じ v6 の採点を通し、新しく入った行だけ版を 3 にする。版 10 未満は β3 へ入れない
create or replace function public.monsuc_rank_submit_for_beta(p_owner text, p_key text, p_row jsonb, p_beta integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  result jsonb;
  id text := p_row->>'run_id';
  all_place bigint;
  lineage_place bigint;
begin
  if p_beta = 3 and coalesce(nullif(p_row->>'engine_version', '')::int, 0) < 10 then
    return jsonb_build_object('ok', false, 'reason', 'version');
  end if;
  result := public.monsuc_rank_submit_v6(p_owner, p_key, p_row);
  if result->>'ok' is distinct from 'true' then return result; end if;
  if p_beta in (2, 3) and result->>'reason' is distinct from 'dup' then
    update public.monsuc_finishes set rank_beta = p_beta where run_id = id and owner_id = p_owner;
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

流す前の確かめ(読むだけ): 決まりの名前が合っているか

```sql
select conname, pg_get_constraintdef(oid) from pg_constraint
 where conrelid = 'public.monsuc_finishes'::regclass and conname like '%rank_beta%';
```

流したあとの確かめ: β1・β2 の行の数が流す前と同じ(`select rank_beta, count(*) from public.monsuc_finishes group by 1;`)。

### 4-3. 決めること(β3 を出すときに窓口から社長へ)

- β2 の枠を、β3 を出したあとも受け付けるか(推し: 受け付ける。出す前に始めた途中の育成と、まだ更新していない端末の分。閉じるなら `monsuc_rank_submit_beta2` を `reason: 'closed'` にする)
- 上限アップブーストを積んだときの上限の伸び(§3-5 の案A〜C。推しは案A のまま)

### 4-4. 段取り

1. (済み)芯に入れて既定は切・デバッグで試せる・切は今と同じを検査で見張る
2. 落ち着いたら(クリスマスのイベントのあと)社長がデバッグの入口で触ってみる
3. β3: §4-1 の端末の直し + SQL を窓口が流す → 公開 → ミハリの確認
4. 入れたあと: β3 の上位が1人で埋まっていないか・1回目の人の総合力が下がっていないか
