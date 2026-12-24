# モンヒロビート ランキング設計書

> **イベントを開く手順は [`RHYTHM_EVENT_PLAYBOOK.md`](RHYTHM_EVENT_PLAYBOOK.md) にまとめてある。**
> この文書は仕組みの説明、あちらはやることの順番(2026-09-11・週末ゲリラ杯の形を雛形として残したもの)。


モンヒロビート（音ゲー）のランキング全体の**正本**。
2026-09-11、ユーザーの指示「ランキングにブリーダー別の全スコア合算ランキングがほしい。
また今後イベントで実装するための週間ランキングとイベント曲に選ばれたランキングなども含めて
まず仕様から決めたい」を受けてまとめた。

- 現行の曲別ランキング（実装済み）の仕組みは
  [`RHYTHM_MODE.md`](RHYTHM_MODE.md) §9.5 に詳しい。ここでは前提として要約だけ置く
- [`RHYTHM_MODE.md`](RHYTHM_MODE.md) §18〜22 にあった「週間ランキング（確定・未実装）」
  「未確定事項」は、この文書へ引き継いだ。あちらは経緯として残し、
  **確定内容の参照先はこの文書**とする

> **実装状況**（2026-09-11）
>
> | フェーズ | 状態 |
> | --- | --- |
> | 1. `breeder_id` を送り始める | **完了**（アプリ公開済み・SQL適用済み 2026-09-11。§4・§12） |
> | 2. ブリーダー別 全曲合算ランキング | **完了**（SQL適用・公開とも 2026-09-11。§3・§12） |
> | 3. 週間ランキング（報酬なし） | **実装済み・公開待ち**（2026-09-11。SQLの適用後に公開フラグを立てる。§6・§12） |
> | 4. 報酬と期間限定イベント | **一部完了**（2026-09-11。期間限定イベントと報酬の受け取りを実装。§7・§9） |
>
> フェーズ1はアプリ側を先に出してある。`breeder_id`の列がまだ無いあいだは自動でIDを外して
> 送るため、**SQLの適用が後になっても記録は落ちない**（IDが付かないだけ）。

---

## 1. 2026-09-11 にユーザーが決めたこと

先に結論だけ。詳細はそれぞれの節にある。

| 論点 | 決定 |
| --- | --- |
| 合算の単位 | **曲ごとのベスト1件（難易度を問わない最高スコア）を全曲合計**（§3） |
| 集計をどこでやるか | **Supabase に読み取り専用の集計ビュー／関数を追加**する（§8） |
| 週の区切り | **毎週月曜 4:00 JST**(2026-11-09 から。それより前の週は 5:00)。期間限定イベントは開始・終了を自由に決める（§6・§7） |
| イベントの部門構成 | **対象3曲＋週間総合の4部門**（`RHYTHM_MODE.md` §19 のまま）（§7） |
| ブリーダーの見分け方 | **`rankings` へ `breeder_id` 列を足す**（§4） |
| 曲が増えることへの備え | **曲数をどこにも書かない作りにする**（§5） |

---

## 2. いまあるもの（実装済み・2026-09-04〜）

新しい仕組みは、すべてこの上に足す。既存の動きは変えない。

- **曲別ランキング**（難易度合算）。曲えらびの「🏆この曲の全国ランキング」から開く
- 保存先は既存の Supabase `rankings` テーブル。`difficulty` 列へ
  `Rhythm-<songId>-<難易度id>` という専用キーを入れて他モードと区別する。
  **新しいテーブルは作っていない**
- 1プレイ＝1行。表示のときにユーザー名で畳んで最高スコア1件だけを見せる
  （`rhythmRankingDedupeByUser`）
- 送るのは体験版からのプレイだけ（`rhythmPlay.from==='demo'`）。デバッグプレイは送らない
- 公開曲は17曲（`RHYTHM_DEMO_SONG_IDS`）、難易度は EASY / NORMAL / HARD / EXPERT / MASTER の5つ

難易度ごとの最大スコアは `RHYTHM_MODE.md` §3 のとおり。

| 難易度 | 最大スコア |
| --- | ---: |
| EASY | 800,000 |
| NORMAL | 850,000 |
| HARD | 900,000 |
| EXPERT | 950,000 |
| MASTER | 1,000,000 |
| HELL | 1,050,000 |

2026-10-13 社長の決定で5万刻みにした(それまでは EASY 60万から10万刻み)。古い記録は換算しない(遊び直すと新しい点で記録される)。HELL は 2026-10-12 から 105万。

---

## 3. ブリーダー別 全曲合算ランキング（常設）

### 3.1 何を競うか

**その人が持っている「曲ごとのベスト1件」を、公開曲すべてぶん足した合計点**で競う。

1. ある曲について、その人のいちばん高いスコアを1件だけ取る（**難易度は問わない**）
2. それを公開曲すべてぶん合計する
3. 合計点の高い順に並べる

難易度を問わないのは、既存の曲別ランキングとまったく同じ考え方
（`RHYTHM_MODE.md` §19 の「全難易度」。2026-10-13 からは曲別ランキングに難易度別の表示も足したが、全難易度の表は残し、全曲合算はこの考え方のまま）。難易度が高いほど満点も高いので、
**MASTER を高精度で通した曲の記録が自然と採用される**。ただし MASTER で崩れたときは
HARD をフルコンボしたほうが上になることもあり、その場合はそちらが採用される。
難易度そのものへの順位補正は付けない。

### 3.2 いまの上限

17曲すべてで MASTER 満点＝ **17,000,000点**。曲が増えれば上限も上がる（§5）。

「曲×難易度ごとのベストを全部足す（5難易度ぶん埋める）」方式は採らない。
EASY まで含めて全部埋めた人が強くなる＝作業量が順位になってしまうため。

### 3.3 同点のとき

合計点が同じときは、**その合計に先に到達したほうを上**にする
（合算に採用された記録のうち、いちばん新しいものの記録時刻が早い順）。

現行の曲別ランキングは同点処理を持たない（取得順に並ぶ）が、合算は同点が起きやすいので
ここだけ決めておく。既存の曲別ランキングの並びには手を触れない。

**2026-10-15 から(社長の決定「案2」)**: 曲別(「この曲」・#3030)と同じく、合計点が同じなら
**JUST MARVELOUS の合計が多いほうを上**、それも同じなら上の「先に到達したほう」。週間(§6)・イベント(§7)の総合も同じ。

- JUST MARVELOUS は記録の `party[0].precise`。無い・壊れている記録は 0
- 数え方: 総合・イベント総合は「曲ごとのベスト1件」(同じ点が2件あれば JM の多いほう)の合計、週間は期間中の記録すべての合計。
  イベントの曲ごとの部門は行の `party` から読む
- 既存のビュー・関数(`rhythm_total_rankings` / `rhythm_week_score_totals` / `rhythm_event_totals(_bonus)`)は変えない。
  新しい関数 `rhythm_total_precise` / `rhythm_week_precise` / `rhythm_event_precise`(と `rhythm_party_precise`)を足しただけ
  (`docs/sql/rankings/RHYTHM_JM_TIEBREAK_APPLY.sql`・検査 `tools/ranking/rhythm-jm-tiebreak-sql-check.js`)
- アプリ(26-supabase.jsx `rhythmTieFix`)は上位を `RHYTHM_TIE_PAD`(20)件多めに取り、同点の人の JM 合計だけを新しい関数に聞いて
  同じ点の中を並べ直してから表示の件数に切る。関数が無い(SQL 適用前)・通信の失敗では、いままでの並びのまま出す。
  報酬の順位を決める取得も同じ経路を通る。自分の行だけを取る取得(圏外の自分)は並べ直さない

### 3.4 一覧に出す項目

| 項目 | 内容 |
| --- | --- |
| 順位 | 1位から |
| ブリーダー名・アイコン | 既存の曲別ランキングと同じ |
| 合算スコア | 例: 12,480,300 |
| 載っている曲数 | 例: 「14 / 17曲」。分母は公開曲数から自動で入る（§5） |
| 達成率 | 例: 「73.4%」。合計 ÷（公開曲数 × 1,000,000） |
| ブリーダーLv | 最後にプレイしたときの値 |

「載っている曲数」と「達成率」を出すのは、**まだ遊んでいない曲がある人に伸びしろを見せる**ため。
1曲も遊んでいない人は載らない。

表示件数は上位50件（現行の `RHYTHM_RANKING_DISPLAY_LIMIT` と同じ）。

### 3.5 対象にする記録

- 対象は `rankings` テーブルの `Rhythm-` で始まる行すべて
- テスト曲・デバッグプレイは**送信の入口で弾いている**ので、そもそも記録として入らない。
  そのため集計側で曲の一覧を二重に持たない（§5）
- ただし万一まぎれ込んだときや、曲を下げることになったときに備え、
  **除外用の小さなテーブルを1つ用意**する（§8.5）。平常時は空のまま

---

## 4. ブリーダーの同一性（`breeder_id`）

**2026-09-11、ユーザーが「ID列を足すでオーケー」と判断した。**

### 4.1 なぜ要るか

いまは `user_name` だけで人を見分けている。曲別ランキング（最高1件を見せるだけ）なら
同名がいても「その名前でいちばん高い記録」が出るだけだが、**合算は「その人の全曲を足す」ため、
同名の人がいると合計が混ざって別人の点まで足されてしまう**。報酬（§9）を配るなら、
ここが曖昧なままでは進められない。

### 4.2 端末側

- 新しい保存キー **`mh_breeder_id_v1`** に、端末で1回だけ作った UUID を保存する
- `crypto.randomUUID()` を使い、無い環境では `createRunId()` と同じ作り方へ落とす
- **一度作ったら変えない。** ブリーダー名を変えても同じIDのまま
- 端末を変えると別IDになる（引き継ぎの仕組みが無いため）。これは現行と同じ状況で、
  悪くはならない
- 保存キーは**新設のみ**。既存の `mh_*` は読みも書きも変えない（`CLAUDE.md` ⑦）

### 4.3 DB側

```sql
alter table public.rankings add column if not exists breeder_id text;
```

- **既存行は NULL のまま。** 行の書き換えも移行も一切しない
- `turns` / `reached_wave` を後から足したときとまったく同じやり方（前例がある）
- 列を足す前でも送信が壊れないよう、**「その列は無い」という応答を見て自動で落として送り直す**
  仕組みを用意する（既存の `_isMissingColumnError` / `rankingRunStatsUnavailable` と同じ形）。
  これがあると、SQLの適用とアプリの公開の順番が前後しても記録が失われない

### 4.4 IDが無かった時代の記録をどう引き継ぐか

そのまま「IDのある行」と「IDの無い行」を別人扱いすると、**これまで遊んだぶんが消えたように見える**。
かといって名前だけで結び付けると、同名別人を混ぜてしまう。そこで、
**名前とIDの対応が1対1のときだけ橋渡しする。**

集計に使う人の単位（`identity_key`）はこう決める。

| その行 | 使うキー |
| --- | --- |
| `breeder_id` がある | その `breeder_id` |
| `breeder_id` が無く、その名前に結び付くIDが**1つだけ**観測されている | そのID（＝過去の記録が引き継がれる） |
| `breeder_id` が無く、その名前に**2つ以上**のIDがある（＝同名別人がいる） | `name:<名前>`（推測で誰かに足さない） |

3つめは「昔の記録が誰のものか判定できない」ケース。**推測で足すより、分けたまま置く**。

### 4.5 表示

- 表示名は、そのグループの**いちばん新しい記録の `user_name`**。名前を変えても追従する
- 同名別人は、同じ表示名で2行並ぶことがある。これは正しい状態
  （ブリーダーLvとアイコンで見分ける）

### 4.6 対策の水準

`breeder_id` はクライアントが送る値なので、他人のIDを送ること自体は技術的には可能。
ただし現行も名前を自由に名乗れるので、**水準は下がらない（むしろ上がる）**。
`RHYTHM_MODE.md` §9.5 の「既存モードと同じ水準」をそのまま引き継ぐ。

### 4.7 実装（2026-09-11・アプリ側は公開済み）

| ところ | 中身 |
| --- | --- |
| `26-supabase.jsx` | `BREEDER_ID_KEY` / `createBreederId` / `ensureBreederId`、列が無い環境の判定（`_isMissingBreederIdError`）と送り直し |
| `60-app.jsx` | 曲を終えたときの送信で `ensureBreederId()` を呼び、取れたときだけ `breeder_id` を付ける |
| SQL | [`../sql/rankings/BREEDER_ID_APPLY.sql`](../sql/rankings/BREEDER_ID_APPLY.sql)（予行演習版・確認版・iPhone手順つき） |
| 検査 | `tools/mode/rhythm-breeder-id-check.js` |

検査は実際に関数を動かして、次を確かめている。

- 初回にIDを作って保存し、2回目からは同じIDを返す（作り直さない）
- 保存が止まっているときは `null` を返し、**その場かぎりのIDを送らない**
- 列が無ければ `breeder_id` を外して送り直し、**スコアは必ず保存される**
- 送り直しでも同じ `clear_id` を使う（重複行を作らない）
- `breeder_id` と関係のない 400 では送り直さない（失敗を握りつぶさない）
- 既存モードの送信（`sbInsertScore`）に `breeder_id` を足していない

### 4.8 適用範囲

- 列は `rankings` 全体へ足すが、**送るのはまずモンビーの送信経路だけ**（`sbInsertRhythmScore`）。
  既存モードの送信（`sbInsertScore`）は今回触らない
- 通常バトル・プロ・極限・種族チャレンジや、ブリーダーLvランキングの名寄せへ広げるのは
  別の依頼として扱う。**列は共通なので、あとから送り始めるだけで使える**

---

## 5. 曲が増え続けることへの対応

**2026-09-11、ユーザーの指示「曲数はこれからふえるからそれも対応できる仕様にして」。**

### 5.1 曲数をどこにも書かない

| 場所 | 曲を足したときにやること |
| --- | --- |
| 公開曲の一覧 | `RHYTHM_DEMO_SONG_IDS` へ1行（いまと同じ） |
| 集計SQL | **なし**。`Rhythm-` で始まる行すべてが対象で、曲の一覧を持たない |
| 「◯ / ◯曲」の分母 | **なし**。`RHYTHM_DEMO_SONG_IDS.length` から取る |
| 達成率の理論満点 | **なし**。公開曲数 × 1,000,000 で計算する |
| ヘルプ | **なし**。`{ t:'data', id:'...' }` が実データから作る（`CLAUDE.md` ⑤） |
| 週間・イベントの対象曲 | イベント定義に曲IDを3つ書くだけ（§7） |

つまり、**新曲を足す手順（`RHYTHM_MODE.md`「動画1本から曲を足す手順」）は今までどおりで、
ランキングのための追加作業は発生しない。** 曲数を数字で書き写した場所を作らないことが、
この節の一番の中身。

### 5.2 曲が増えても重くならない

- 端末が受け取るのは**集計済みの上位50件**。曲数に依存しない
- 集計そのものは行数に比例するが、Rhythm行だけを見る部分索引で足りる（§8.6）
- さらに増えて重くなったときは、`rhythm_total_rankings` を
  **マテリアライズドビューへ差し替えられる**ようにしておく。
  ビューの名前と列を先に決めてあるので、**クライアントの取得URLを変えずに置き換えられる**。
  そのときは更新間隔（5分程度を想定）と、画面へ「◯分前の集計」と出すことをセットにする

### 5.3 新しい曲が出た直後

- 全員がその曲ぶん0点なので、**相対順位は動かない**。上限だけが上がる
- 総合タブに「**まだ載っていない曲: 3曲**」を出し、そこから曲えらびへ飛べるようにする。
  新曲が「伸びしろ」として見えるようにする
- 曲が増えたことを理由にランキングをリセットしたり、作り直したりはしない

### 5.4 数字のインフレを見えるようにする

合計点だけだと、曲が増えるほど数字が大きくなって「去年の1,200万点」と比べられなくなる。
**達成率**（合計 ÷ 公開曲数 × 1,000,000）を必ず併記して、
「全曲MASTER満点に対してどこまで来たか」で比べられるようにする。

### 5.5 曲が減る方向

権利などの都合で曲を下げることになったら、**除外テーブルへ1行足す**と合算から外れる。
`rankings` の行は消さない（`CLAUDE.md` ⑦「消さない・上書きしない・別のキーに足す」）。

> **実例（2026-09-11）**: 公開の直後、合算だけが **18曲**（公開曲は17曲）になっていた。
> 原因は `monster_hero_theme_candidate`（体験版のいちばん最初に出していた
> 「Monster Hero 候補」）の記録が3件・1人ぶん残っていたこと。いまの `monster_hero` と
> **同じ音源で譜面だけが古いもの**で、曲を入れ替えたあとも記録は残り続けていた。
>
> 曲を入れ替える・下げるたびに同じことが起きる。**公開曲から外した曲は、そのとき
> 除外テーブルへも入れる**こと。`RHYTHM_TOTAL_VERIFY.sql` の「合算に入っている曲の一覧」で
> 気づけるようにしてある。
>
> なお「同じ曲の古い譜面」を公開曲へ戻して数を合わせるのは誤り。同じ曲が2つ並び、
> その曲を持っている人だけ合計が2曲ぶんになる。

### 5.6 将来の逃げ道 — 「ベストN曲合計」

曲が30曲・50曲と増えると、「全曲やった人が強い＝作業量が順位になる」度合いが上がり、
新しく始めた人が追いつけなくなる。そうなったときは
**「ベストN曲合計」を新しい部門として足す**（既存の全曲合算は消さない）。

そのための土台を先に用意しておく。集計は §8.3 の `rhythm_song_bests`（曲ごとのベスト）を
共有しているので、**ビューを1枚足すだけ**で作れる。

```sql
-- 将来の例: 上位20曲だけ合計する（いまは作らない）
select identity_key, sum(score)::bigint as total_score
  from (select b.*, row_number() over (partition by b.identity_key order by b.score desc) as rn
          from public.rhythm_song_bests b) t
 where rn <= 20
 group by identity_key;
```

**切り替えの目安は公開曲30曲。** そこへ来たら改めて相談する（勝手に切り替えない）。
この判断があることを忘れないよう、§13 の未確定事項にも残す。

### 5.7 週間・イベントの対象曲えらび

曲が増えるほど選べる曲が増える。同じ曲が続けて選ばれないよう、イベント定義に `id` を
持たせてある（§7）ので、**過去の対象曲を見て避けるローテーションを後から足せる**。
いまは手で選ぶ。

### 5.8 `songId` の約束

**`songId` にハイフンを使わない。** ランキングキー `Rhythm-<songId>-<難易度id>` を
ハイフンで割って曲と難易度に戻しているため（§8.2）。曲が増えるほど踏みやすくなるので、
検査で見張る（§11）。

---

## 6. 週間ランキング

### 6.1 期間の区切り

**毎週月曜 4:00 JST**（＝日曜 19:00 UTC）。2026-11-09(月)4:00 から。

- 2026-11-07 社長「てかぜんぶ4時に統一して」で、週も「次の週から月曜4:00」にそろえた。
  それより前の週は**月曜 5:00 JST** 区切り。切り替えの週(11/2 5:00 〜 11/9 4:00・weekly_2026_11_02)だけ1時間短い。
  週のIDの形・値は前も後も変わらない。ゲーム側は `RHYTHM_WEEK_SWITCH_MS`(rhythm-event.js)、
  サーバーは `docs/sql/rankings/RHYTHM_WEEK_4AM_APPLY.sql` のビューが、同じ日時で切り替わる
- (前の決めごと)ウィークリーミッションの月曜 **4:00** と1時間ずらしていたが、上のとおりそろえた
- 期間の権威は**サーバー（Supabase）側**に置く。端末の時計を進めても週は変わらない。
  クライアントは DB から「今週の開始・終了」を受け取って表示する（§8.4）
- 画面には残り時間を出す。残り時間の見た目だけは端末時計で数える（1秒ごとの再描画を
  サーバーへ聞きに行かないため）

#### 6.1.1 記録の「いつ」は `created_at`。送り直しでも遊んだ時刻のまま送る（2026-09-14）

週の集計は `rankings.created_at` で期間を絞る。この列の既定値は `now()` なので、
**行を入れた時刻**が記録の時刻になる。ふつうに遊んだときはそれで正しいが、
**送り直し**（送れなかった記録を次の起動でもう一度送るしくみ・2026-09-13追加）では
遊んだ時刻と入れた時刻がずれる。

実際に 2026-09-14 6:22 にアプリを開いただけで、先週以前の4曲ぶんが今週の週間へ載った
（ユーザー指摘「この時間は開いた時間なんだけど、それがスコアとして
何かしらの方法でカウントされてる？」）。

- 送り直すときだけ、端末が控えていた時刻（`entry.at`）を `created_at` に入れて送る
  （`rankingCreatedAtFromLocal` / `insertResentRankingRow`・`26-supabase.jsx`）
- ふつうの送信には付けない。これまでどおり DB の `now()` が入る
- 端末の時計が狂っている場合に備え、2024年より前・現在より1分以上先の値は**付けない**
  （付けなければ従来どおりの動きになる）
- `created_at` を指定できない環境（anon に列単位の制限がある等）では、
  **今週ぶんに限って**付けずに送り直す。先週以前は送らず端末に残す
  （付けて送ると遊んでいない週の合計へ足されるため。記録は消えない）
- 既にあるデータの `created_at` は書き換えない
- 確かめ方は `node tools/ranking/pending-resend-check.js` と
  `docs/sql/rankings/RHYTHM_RESEND_CREATED_AT_TEST.sql`

### 6.2 何を競うか — **累計スコア方式**（2026-09-13・ユーザーが決めた）

> 「曲別合算方式じゃなくて、どの曲でもやった分のスコア加算」

週間は**その週のあいだに出した記録だけ**で競う。常設の合算ランキング（§3）とは
完全に別枠で、互いに影響しない。先週の記録は今週のランキングに載らないが、
**常設ランキングと自己ベスト（`mh_rhythm_best_v1`）には残り続ける**。

数え方は**累計**。その週に出した記録を**ぜんぶそのまま足す**。
同じ曲を何回遊んでも、そのつど積み上がる。

| | 数え方 | 測っているもの |
| --- | --- | --- |
| 総合（常設） | 曲ごとのベストを全曲ぶん合計 | **うまさ** |
| 週間 | その週に出した記録をぜんぶ足す | **やりこみ量** |
| イベント | 対象曲のベスト＋回数ボーナス | 対象曲の腕前＋通った回数 |

- **重み付けはしない。** 難易度ごとに満点が違う（EASY 80万／NORMAL 85万／HARD 90万／
  EXPERT 95万／MASTER 100万／HELL 105万。2026-10-13 から5万刻み。古い記録は換算しないので、古い点と新しい点が混ざる）ので、足すだけで難易度差は自然に付く
- **上限は付けない**（イベントの回数ボーナスと同じ考え方）
- **回数ボーナス（`playBonus`）は週間には付けない。** 累計そのものが回数を反映しているので二重になる
- 短い曲を何度も回すのが効率的になるが、これは**やりこみを測る以上どうしても付いてくる性質**。
  上限を付けない以上避けられないので、そのまま受け入れる（2026-09-13・ユーザーへ説明済み）
- 集計はサーバーの `public.rhythm_week_score_totals(from_at, to_at)`
  （`docs/sql/rankings/RHYTHM_WEEK_TOTAL_APPLY.sql`）。**対象曲の引数を持たない**
  （週間は公開曲すべてが対象なので、期間だけで足りる）
- 除外曲（`rhythm_ranking_song_exclusions`）はこれまでどおり外す

### 6.2.1 報酬（2026-09-13・ユーザーが決めた）

**1位から10位まで。** 主軸は新アイテム**勇者の証片**。
数字は10行書き写さず、**式で出す**（幅を変えるのが1か所で済む）。

    勇者の証片    = 11 − 順位      (1位=10片 … 10位=1片)
    虹のプシュケー = 片 × 50
    ダイヤ         = 片 × 3,000

**参加報酬**は「その週に**3回遊ぶ**」で成立（週間に対象曲は無いので、イベントの
「何曲遊んだか」ではなく**何回遊んだか**で見る）。中身は10位より軽く、
🎖️証片×1 ／ 💗虹のプシュケー×30 ／ 💎ダイヤ×2,000。順位報酬とは別なので両方もらえる。

**勇者の証片**（`hero_proof_shard`）

- マーケットで**20個 → 勇者の証1個**（`HERO_PROOF_SHARD_PER_PROOF`）。20個未満でも貯まる
- 入手先は週間ランキング（順位報酬・参加報酬）と、**クイックGODの1周クリアごとに1個**
  （2026-09-13・ユーザー指示。∞周回とモンヒロビート換算の周回にも周回数ぶん入る。
  詳細は `docs/spec/BATTLE_SYSTEM.md`「クイックの極限難易度」）
- 所持数は既存の `mh_owned_items` の中。**新しい保存キーは作らない**（CLAUDE.md ⑦）
- 証そのものではないので、魂格進化には直接使えない（先に証へ交換する）
- プロフィールの「アイテム」に並ぶ。マーケットの上部にも、ダイヤと同じように所持数を出す
  （2026-09-13・ユーザー指示「マーケットにプシュケーとか証片もいくつあるかダイヤみたいに表示がほしい」）

**受け取り**はイベントと同じ仕組み。週が切り替わったあと、次にゲームを開いたときに出る。
受取期限は2週間。受取済みフラグは**イベントと同じ配列**（`mh_rhythm_event_reward_v1`）へ
週ID（`weekly_YYYY_MM_DD`）で入れる。イベントのIDとは形が違うので取り違えない。

> ⚠️ **`RHYTHM_WEEKLY_REWARD_FROM_MS` より前に終わった週は対象にしない。**
> 入れておかないと、公開した瞬間に「先週・先々週ぶん」がまとめて配られる。

### 6.3 部門

> **2026-09-11・ユーザー指示で取り消した。**
> 「週間ランキングはそれのみにして、対応曲があるのはイベントのほうにして」。
> **週間に対象曲は無い。公開曲すべてが対象で、部門も分けない1本のランキング。**
> 中身は「総合」（§3）とまったく同じ計算で、違うのは数える期間だけ。
>
> | | 数える期間 | 対象曲 | 部門 |
> | --- | --- | --- | --- |
> | 総合 | ずっと | 公開曲すべて | 1つ |
> | 週間 | 今週だけ（月曜4:00 JST区切り） | 公開曲すべて | 1つ |
> | イベント | イベントの期間 | イベントが決めた曲 | 対象曲＋総合 |
>
> **対象曲・部門を持つのはイベント（§7）だけ**になった。以下は経緯として残す。

~~`RHYTHM_MODE.md` §19 のとおり、**対象3曲＋週間総合の4部門**。~~

1. 対象曲A スコアランキング
2. 対象曲B スコアランキング
3. 対象曲C スコアランキング
4. 週間総合スコアランキング

- 各曲ランキング＝その週に出したその曲のベスト1件（難易度は問わない）
- 週間総合＝**対象3曲それぞれのその週のベストを単純合算**した点数。
  上限は 3,000,000点（3曲すべて MASTER 満点）
- 3曲のうち1曲しか遊んでいない人も総合に載る（残り2曲は0点として扱う）。
  「3曲そろわないと載らない」にすると、途中参加した人が一切見えなくなるため

### 6.4 対象曲の選び方（**週間では廃止。イベントの話として読む**）

その週の対象3曲は、**正式譜面が完成している曲**から選ぶ。
曲として並んでいるだけでは対象にしない（`RHYTHM_MODE.md` §19 の条件をそのまま引き継ぐ）。

対象曲の一覧は**クライアント側の静的データ**（`monster-hero/data/rhythm-event.js`）に置く。
Supabase 側は「期間×曲ごとの集計」までを汎用に返し、
どの3曲を対象にするかは知らない（§8.4）。こうしておくと、
**イベントを差し替えるのに SQL を触らなくて済む**。

### 6.5 ~~対象曲はローテーションで決める~~（**廃止・2026-09-11**）

> 週間が対象曲を持たなくなったので、ローテーション（`RHYTHM_WEEKLY_ROTATION`）は消した。
> 曲を足しても週間のためにやることは無い（公開曲に足せば、そのまま週間の対象にも入る）。
> 以下は経緯。

手で選んだ3曲の組を `RHYTHM_WEEKLY_ROTATION` へ並べ、**週ごとに順に回す**。
一巡したら先頭へ戻る。どの組を使うかは、週の始まり（サーバーが決めた `week_start`）から
数えた通し番号で決まる。

- **毎週デプロイしないと週間ランキングが消える、という作りにしないため**。
  「その週の3曲を毎週書き足す」形だと、書き忘れた週にランキングそのものが無くなる
- 曲は手で選ぶ（§5.7 の「いまは手で選ぶ」はそのまま）。自動で選ぶのは
  「並べた組のうちどれを今週にするか」だけ
- 組み方の決めごとは3つ。`tools/mode/rhythm-event-window-check.js` が見張る
  1. となりあう週で同じ曲を選ばない（最後の組と先頭の組のあいだも見る）
  2. 一巡すると公開曲がひととおり対象になる
  3. 正式譜面が完成している曲（＝曲えらびに並んでいる公開曲）からだけ選ぶ
- 曲を足したら、この一覧へも組を足す（足さないと、その曲はいつまでも対象にならない）
- 週のIDは `weekly_YYYY_MM_DD`（その週の始まりの月曜の日付）。フェーズ4の受取フラグの
  一部になるので、**あとから形を変えない**

期間限定イベント（`kind:'limited'`）は `RHYTHM_EVENTS` へ直接書く。
期間が重なっているあいだは、そちらが優先されて週間は休む（§7）。

---

## 7. イベント曲ランキング

「週間ランキング」と「イベントランキング」は**同じ1つの仕組み**として作る。
違うのは期間の決め方だけ。

| | 週間 | 期間限定イベント |
| --- | --- | --- |
| 期間 | 毎週月曜 5:00 JST 区切りで自動更新 | イベント定義に開始・終了日時を直接書く |
| 対象曲 | その週の3曲 | イベントごとに決める（3曲を基本とする） |
| 部門 | 対象3曲＋総合の4部門 | 同じ |
| 報酬 | §9 | 同じ表を使う。イベント固有の報酬を足せる |

イベント定義（案）は次のような形にする。

```js
// data/rhythm-event.js（実装時に作る）
const RHYTHM_EVENTS = Object.freeze([
  {
    id: 'weekly_2026_09_14',      // 受取フラグの一部になるので、後から変えない
    kind: 'weekly',               // 'weekly' | 'limited'
    name: '今週のモンヒロビート',
    songIds: ['monster_hero', 'toriko', 'crossing_field'],
    // kind:'weekly' は期間を書かない（月曜5:00 JST 区切りで自動）
    // kind:'limited' は startAt / endAt を ISO8601 で書く
  },
]);
```

- ~~同時に成立するイベントは**1つまで**にする。週間と期間限定を重ねない~~
  **→ 取り消し（2026-09-11・ユーザー指示「週間ランキングとイベントランキングは
  別々に作ったほうがいい」）。週間と期間限定は別のタブで、同時に動く。**
  報酬が付くのは期間限定だけなので、「どちらの報酬か分からなくなる」ことは起きない。
  週間は常設で止まらず、期間限定は開催しているときだけタブが増える
- ~~開催していないときは、ランキング画面のイベントタブそのものを出さない~~
  **→ 取り消し（2026-09-14・ユーザー依頼「イベントタブを常設して、前回のランキングと
  今回のランキングを見れるようにしたい。前回や今回がない場合はそのような文言をいれとく」）。**
  詳しくは §7.3
- `songIds` の数は3曲を基本とするが、**配列の長さで動く**ように作る。
  曲が増えて4曲・5曲のイベントをやりたくなったときに、部門の数だけが変わる（§5）
- 開催の告知は助手（みゅあ）の吹き出しで出す。`CLAUDE.md` ⑤の
  「大きい追加は画面のなかでの使い方案内もセット」に該当する

### 7.1 告知画像（2026-09-11・ユーザー指示「告知用画像を表示できる仕組みを作って」）

イベント定義に `banner: 'images/events/…'` を書くと、その画像を2か所へ出す。

| 出す場所 | 見え方 |
| --- | --- |
| ランキングの「イベント」タブ | 期間の帯の上に、横幅いっぱい |
| 曲えらびの開催中の案内 | みゅあの吹き出しの下に、横幅いっぱい |

- **書かなければ何も出ない。** 画像が無いイベントでも画面は壊れない
- 読めなかったときは黙って消す（壊れた画像のアイコンを残さない）。
  綴り間違いは `tools/image-asset-check.js` が先に捕まえる
- **入れる前に軽くする**（`CLAUDE.md` ⑥-2）。目安は次のとおり

| 項目 | 目安 |
| --- | --- |
| 置き場所 | `monster-hero/images/events/<イベントid>.jpg` |
| 形式 | JPEG（`sharp` の `quality:80` / `mozjpeg`） |
| 横幅 | 1080px（縦は自由。横長のバナーを想定） |
| 大きさ | 150KB以内（検査は200KBで止める） |

- キャッシュキー（`?v=`）は `node tools/build.js` が中身のハッシュから打つ。
  画像を差し替えたら必ずビルドし直す（しないと古い画像が端末に残る）
- **起動時には読まない。** `index.html` の `SIZES` へ入っていないことを検査で見張る
  （告知画像のために起動が重くなってはいけない）
- 画像を参照するファイルが増えたので、`tools/stamp-version.js` の `IMAGE_HOST_FILES` と
  `tools/image-asset-check.js` の `sources` の**両方**へ `data/rhythm-event.js` を足した

### 7.2 回数ボーナス（2026-09-11・ユーザー指示）

> 「イベントランキングでただスコアを競うだけだと、うまい人が毎回上位に行くけど、
> それはそれでいいけど頑張った人が報われるシステムにもしたい。
> 例えばやった回数×1%の加点がかかるみたいな」

イベント定義に `playBonus: true` を書くと、**期間中にその曲を遊んだ回数ぶん**、
その人のベストスコアへ加点する。

    加点 = ベストスコア × （期間中の1回ごとの割合の合計）
    表に出るスコア = ベストスコア + 加点

| 難易度 | 1回あたり |
| --- | --- |
| EASY | +0.1% |
| NORMAL | +0.2% |
| HARD | +0.3% |
| EXPERT | +0.5% |
| MASTER | +0.7% |

- 割合は `monster-hero/data/rhythm-event.js` の `RHYTHM_EVENT_PLAY_BONUS_RATES`。
  **問い合わせのたびに引数で渡す**ので、数字を変えてもSQLは流し直さない
- 1回あたりの割合は**その回を遊んだ難易度**で決まる。
  EASYを何度も回すより、MASTERを数回のほうが大きい
- **上限は付けない**（ユーザー指示「回数で抜かれたら抜き返せばいいから、上限とかはいらない」）。
  SQL側で1回あたりを 0〜0.1 へ丸めているのは上限ではなく**書き間違いよけ**
  （`0.007` のつもりで `7` と書くと1回で+700%になるため）
- 総合の部門は、対象曲それぞれの**加点込みのスコア**を足し合わせたもの。
  結局その対象曲ぶんの回数が効く
- **ランク（S/SS/…）は素点で決める。** 加点込みの点で決めると満点を超えて評価が化ける
- 週間ランキング（`kind:'weekly'`）には付けない。`playBonus` を書いたイベントだけ

**なぜサーバー側で足すのか。** 並べ替え（`order=score.desc`）と上位50件の切り出しは
PostgREST がしている。端末で加点すると「50件を切り出したあと」の加点になり、
**加点すれば50位以内に入るはずの人が一覧から消える**。だから加点込みの値を
`score` / `total_score` として返し、それで並べる。

実体は `public.rhythm_event_song_bests_bonus` / `public.rhythm_event_totals_bonus`
（§8.4・`docs/sql/rankings/RHYTHM_EVENT_BONUS_APPLY.sql`）。
加点なしの `rhythm_event_song_bests` / `rhythm_event_totals` はそのまま残してあり、
関数がまだ無い環境ではアプリがそちらへ自動で戻る（順位は出て、加点と内訳だけ出ない）。

**画面での見せ方**（ユーザー指示「加点分含めたスコアが表に出て、内訳を見るボタンをつけて、
そこで加点分と合わせた詳細スコアが見れるようにしたいね」）。

- 一覧に出る点は**加点込み**。加点があった行には `+12,345（7回）` を小さく添える
- 曲の部門は「詳細」、総合の部門は「内訳」ボタンから、
  **素点 / 遊んだ回数 / 回数ボーナス / 合計** の4行を出す
- 「遊んだ回数」の下に**難易度ごとの回数**を並べる（2026-09-12・ユーザー指示
  「難易度別回数の内訳もあったほうがいい」）。0回の難易度は出さない。
  数はSQLが `play_counts`（`{"MASTER":2,"HARD":1}` の形）で返す。
  総合の部門では対象曲ぶんを足し合わせたものになる
- 難易度ごとの割合は「🎁 イベント詳細」に出す。数字は `RHYTHM_EVENT_PLAY_BONUS_RATES` から作る
- ヘルプの表（`{t:'data', id:'rhythmEventPlayBonus'}`）も同じ実データから作る

**報酬の受け取りも同じ計算で見る。** `checkRhythmEventRewards` にも同じ割合を渡す。
渡し忘れると「ランキングでは1位だったのに報酬が来ない」が起きる。

---

### 7.3 イベントタブは常設し、中で「今回／前回」を切り替える（2026-09-14・ユーザー依頼）

> 「モンビーのランキングでイベントタブを常設して、前回のランキングと今回のランキングを
> 見れるようにしたい。前回や今回がない場合はそのような文言をいれとく」

これまではイベントを開催しているあいだしかタブを出していなかったので、**終わった瞬間に
ランキングの画面から結果へ辿れなくなっていた**（プロフィールの「これまでの記録」からは
見られるが、順位を見に来た人がそこへ行き着けない）。

- `{id:'event',label:'イベント'}` は公開フラグ（`rhythmWeeklyRanking`）が立っていれば**常に出す**
- タブの中に「今回」「前回」の2つを置く
  - **今回** … `rhythmLimitedEventAt(now)`。開催中のイベント
  - **前回** … `rhythmPreviousLimitedEvent(now)`（`rhythmHistoryEvents(now)[0]`）。
    いちばん最近に終わったイベント。集計は履歴（`kind:'history'`）とまったく同じで、
    渡す期間が違うだけ
- 押されるまではおまかせ。開催中なら「今回」、開催していなければ「前回」を先に見せる
- **無いときは文言を出す**
  - 今回が無い … 「いま開催しているイベントはありません」。
    `rhythmNextLimitedEvent(now)` で次の予定が分かるときは、その日時と名前も出す
  - 前回が無い … 「まだ終わったイベントがありません」
- 一覧の置き場所は `prevEvent` として**別に持つ**（`rhythmEventRanking.prevEvent`）。
  「これまでの記録」の画面（`history`）と行き来しても、お互いの順位を上書きしない
- **どちらも見るたびに数え直す**（`CLAUDE.md` ⑥-4）。開きっぱなしの端末でも、
  開始・終了の時刻をまたいだ瞬間に中身が入れ替わる
- 確かめ方は `node tools/mode/rhythm-event-window-check.js`

## 8. Supabase の設計

### 8.1 守ること

- **既存の `rankings` テーブルの行・RLS・権限は一切変えない。** 足すのは
  `breeder_id` 列（NULL許容・既存行は NULL のまま）、読み取り専用のビュー／関数、索引だけ
- ビューは `security_invoker = on` で作り、`rankings` の RLS をすり抜けないようにする
- 適用は `docs/sql/rankings/` の既存手順と同じ形（`*_APPLY.sql` / `*_VERIFY.sql` /
  `*_IPHONE_STEPS.md`）で用意する。iPhone の Supabase 画面から貼れること

### 8.2 土台 — Rhythm行を曲・難易度・人へ割る

```sql
-- ① Rhythm行を曲・難易度へ割る
create or replace view public.rhythm_scores
with (security_invoker = on) as
select r.id, r.created_at, r.user_name, r.breeder_id, r.level, r.icon, r.score,
       split_part(r.difficulty, '-', 2) as song_id,
       split_part(r.difficulty, '-', 3) as difficulty_id
  from public.rankings r
 where r.difficulty like 'Rhythm-%'
   and array_length(string_to_array(r.difficulty, '-'), 1) = 3
   and r.score is not null;

-- ② 名前とIDの橋渡し（§4.4）。1対1のときだけIDへ寄せる
create or replace view public.rhythm_identity_map
with (security_invoker = on) as
select user_name,
       case when count(distinct breeder_id) = 1 then min(breeder_id) end as merged_breeder_id
  from public.rhythm_scores
 where breeder_id is not null
 group by user_name;

-- ③ 人の単位(identity_key)を付ける
create or replace view public.rhythm_identified_scores
with (security_invoker = on) as
select s.*,
       coalesce(s.breeder_id, m.merged_breeder_id, 'name:' || s.user_name) as identity_key
  from public.rhythm_scores s
  left join public.rhythm_identity_map m on m.user_name = s.user_name;
```

`split_part` で割れるのは **songId にハイフンが入っていない**ことが前提（§5.8）。

### 8.3 常設の合算ランキング

```sql
-- ④ 曲ごとのベスト1件（難易度は問わない）
create or replace view public.rhythm_song_bests
with (security_invoker = on) as
select distinct on (s.identity_key, s.song_id)
       s.identity_key, s.user_name, s.song_id, s.difficulty_id,
       s.score, s.created_at, s.level, s.icon
  from public.rhythm_identified_scores s
 where not exists (select 1 from public.rhythm_ranking_song_exclusions x
                    where x.song_id = s.song_id)
 order by s.identity_key, s.song_id, s.score desc, s.created_at asc, s.id asc;

-- ⑤ ブリーダー別 全曲合算
create or replace view public.rhythm_total_rankings
with (security_invoker = on) as
select b.identity_key,
       (array_agg(b.user_name order by b.created_at desc))[1] as user_name,
       sum(b.score)::bigint                                   as total_score,
       count(*)::int                                          as song_count,
       max(b.created_at)                                      as last_scored_at,
       (array_agg(b.level order by b.created_at desc))[1]     as level,
       (array_agg(b.icon  order by b.created_at desc))[1]     as icon
  from public.rhythm_song_bests b
 group by b.identity_key;
```

表示名・Lv・アイコンは**いちばん新しい記録のもの**を採る（§4.5）。

並び順はビューに書かず、取得のたびに指定する（PostgREST は `order` で上書きするため）。

```
GET /rest/v1/rhythm_total_rankings
    ?select=identity_key,user_name,total_score,song_count,level,icon
    &order=total_score.desc,last_scored_at.asc
    &limit=50
```

同点処理（§3.3）は、この `order` の2番目でそのまま実現できる。
自分の順位は `identity_key` が自分の `breeder_id`（IDが無かった人は `name:<名前>`）の行を
探して求める。

### 8.4 週間・イベント

**期間と対象曲をパラメータで受ける関数**にする。イベントを差し替えても SQL を触らない。

```sql
-- 今週の開始・終了（月曜5:00 JST 区切り）。端末時計に依存させないための正本
create or replace view public.rhythm_week_window
with (security_invoker = on) as
select ws.week_start,
       ws.week_start + interval '7 days' as week_end
  from (select ((date_trunc('week', (now() at time zone 'Asia/Tokyo') - interval '5 hours')
                 + interval '5 hours') at time zone 'Asia/Tokyo') as week_start) ws;

-- 期間×対象曲の「曲ごとベスト」
create or replace function public.rhythm_event_song_bests(
  song_ids text[], from_at timestamptz, to_at timestamptz)
returns table(identity_key text, user_name text, song_id text, difficulty_id text,
              score integer, scored_at timestamptz, level integer, icon text)
language sql stable security invoker as $$
  select distinct on (s.identity_key, s.song_id)
         s.identity_key, s.user_name, s.song_id, s.difficulty_id,
         s.score, s.created_at, s.level, s.icon
    from public.rhythm_identified_scores s
   where s.song_id = any(song_ids)
     and s.created_at >= from_at and s.created_at < to_at
   order by s.identity_key, s.song_id, s.score desc, s.created_at asc, s.id asc;
$$;

-- 期間×対象曲の「総合」
create or replace function public.rhythm_event_totals(
  song_ids text[], from_at timestamptz, to_at timestamptz)
returns table(identity_key text, user_name text, total_score bigint, song_count int,
              last_scored_at timestamptz, level integer, icon text)
language sql stable security invoker as $$
  select b.identity_key,
         (array_agg(b.user_name order by b.scored_at desc))[1],
         sum(b.score)::bigint, count(*)::int, max(b.scored_at),
         (array_agg(b.level order by b.scored_at desc))[1],
         (array_agg(b.icon  order by b.scored_at desc))[1]
    from public.rhythm_event_song_bests(song_ids, from_at, to_at) b
   group by b.identity_key;
$$;
```

`date_trunc('week', ...)` は月曜始まりなので、5時間ずらすだけで「月曜5:00 JST」になる。
期間限定イベント（§7）は、`from_at` / `to_at` にイベント定義の日時をそのまま渡す。
**対象曲は配列で渡すので、3曲でも5曲でも同じ関数で足りる**（§5.7）。

### 8.5 除外テーブル（平常時は空）

```sql
create table if not exists public.rhythm_ranking_song_exclusions (
  song_id text primary key,
  reason  text,
  created_at timestamptz not null default now()
);
```

テスト曲の記録がまぎれ込んだときや、曲を下げることになったとき（§5.5）に
1行足すためだけのもの。**`rankings` の行を消す運用はしない**（`CLAUDE.md` ⑦）。
記録はそのまま残り、集計から外れるだけになる。

### 8.6 索引

Rhythm行だけを対象にした部分索引を足す。既存の索引は触らない。

```sql
-- 合算（人×曲のベスト取り）。IDが付く前の行も名前で束ねるため両方置く
create index if not exists rankings_rhythm_breeder_score_idx
  on public.rankings (breeder_id, difficulty, score desc)
  where difficulty like 'Rhythm-%' and breeder_id is not null;

create index if not exists rankings_rhythm_user_score_idx
  on public.rankings (user_name, difficulty, score desc)
  where difficulty like 'Rhythm-%';

-- 週間・イベントの期間絞り込み
create index if not exists rankings_rhythm_created_at_idx
  on public.rankings (created_at desc)
  where difficulty like 'Rhythm-%';
```

> 索引を足すのは、2026-07 に「記録が増えて実機で8秒待っても返らず、
> 一度出たランキングが消える」障害を出しているため
> （`supabase/migrations/202607300001_rankings_indexes.sql`）。同じことを繰り返さない。

### 8.7 なぜ端末側で集計しないか

ブリーダーLvランキングは端末側で最大24,000行を取って集計している（`sbFetchAllBreederRows`）。
同じやり方を合算へ持ち込むと、**公開曲すべて×5難易度の全プレイ行**を端末が取ることになる。
1プレイ＝1行で増え続けるうえ、**曲が増えるほど行も増える**構造なので、
記録が貯まるほど確実に上の障害へ近づく。
集計済みの数十行だけを受け取る形にすれば、曲が増えても通信量は変わらない（§5.2）。

### 8.8 権限

```sql
grant select on public.rhythm_scores, public.rhythm_identity_map,
                public.rhythm_identified_scores, public.rhythm_song_bests,
                public.rhythm_total_rankings, public.rhythm_week_window,
                public.rhythm_ranking_song_exclusions to anon, authenticated;
grant execute on function public.rhythm_event_song_bests(text[], timestamptz, timestamptz),
                          public.rhythm_event_totals(text[], timestamptz, timestamptz) to anon, authenticated;
```

書き込み権限は一切与えない。除外テーブルへの追加は Supabase の画面から手で行う。

### 8.9 プロフィールフレーム列（`profile_frame`・2026-09-15）

ランキングには**他のブリーダーが選んだ飾り枠**も出す。そのため記録と一緒にフレームidを残す。
仕様の本体は [`PROFILE_FRAME.md`](PROFILE_FRAME.md)。ここではランキング側の決めごとだけを書く。

- `rankings` へ **NULL許容の `profile_frame` 列を1つだけ**足す（`NULL` = フレームなし）。
  既存の行は NULL のままで、あとから埋めない。既存の `icon` / `party` へ詰め込まない
- **順位・スコア・集計方法は一切変えない。** この列は表示にしか使わない
- 上のビュー4つ（`rhythm_scores` / `rhythm_identified_scores` / `rhythm_song_bests` /
  `rhythm_total_rankings`）と関数5つ（`rhythm_event_song_bests` / `rhythm_event_totals` /
  `rhythm_week_score_totals` / `rhythm_event_song_bests_bonus` / `rhythm_event_totals_bonus`）へ
  そのまま通す。集計するときは、表示名・Lv・アイコンと同じく
  **その人のいちばん新しい記録のもの**を採る
- ★ビューへ足す列は必ず**いちばん最後**。`create or replace view` は列の名前も並びも
  変えられず、真ん中へ入れると `42P16` で止まる（§8.2 の `party` と同じ)
- 適用は `docs/sql/rankings/PROFILE_FRAME_APPLY.sql`（予行演習は `_TEST`、確認は `_VERIFY`、
  手順は `PROFILE_FRAME_IPHONE_STEPS.md`）

SQLの適用とアプリの公開は**どちらが先でもよい**。列が無い間は `breeder_id`（§4.7）と
まったく同じ構えで、送るときは列を外して送り直し（記録は必ず残る）、出すときは列を外して
取り直す（枠が出ないだけ）。判定と旗は `26-supabase.jsx` の
`_isMissingProfileFrameError` / `_rankingProfileFrameUnavailable` に1か所だけ置き、
ビューも関数も同じものを使う。`node tools/ranking/profile-frame-check.js` が、
列が無い環境で送信が落ちないことを実際に関数を動かして確かめる。

### 8.10 絆Lv・総合力ランキング（`bond_levels`・2026-09-15）

この2つだけは `rankings` ではなく専用テーブル `bond_levels`（1人×1個体で1行）から読むので、
§8.9 の列を足しただけでは飾り枠が出ない。そちらへも**同じ形の列を1つ**足す。

- `bond_levels` へ NULL許容の `profile_frame` 列（`rankings` と同じ検査制約）
- ビューも関数もぶら下がっていないので、列を足すだけで済む
- **絆Lv・総合力の順位や集計は何も変えない**
- 適用は `docs/sql/rankings/PROFILE_FRAME_BOND_APPLY.sql`
  （手順は `PROFILE_FRAME_BOND_IPHONE_STEPS.md`）。§8.9 とは**独立**で、どちらが先でもよい
- `breeder_profiles`（`docs/spec/BREEDER_PROFILE.md`）もまだなら、2本をまとめた
  `docs/sql/rankings/PROFILE_LOOK_ALL_APPLY.sql` が1回で両方入れる（中身は同じ）

★アプリは**テーブルごとに別々に**「列があるか」を覚える
（`_rankingProfileFrameUnavailable` と `_bondLevelsProfileFrameUnavailable`）。
片方だけSQLを当てた状態でも、もう片方を巻き添えにしない。

> `rankings` と違い、`bond_levels` は同じ個体を1行で上書きし続ける。
> そのため列を足したあとにその個体でもう一度遊べば、古い行がそのまま枠付きへ変わる
> （`rankings` のように枠なしの古い行が残り続けることはない）。

---

## 9. 報酬

`RHYTHM_MODE.md` §20 で確定していた表をそのまま引き継ぐ。

| 順位 | 超越の実 | プシュケー |
| --- | ---: | ---: |
| 1位 | 5個 | 1,000 |
| 2位 | 4個 | 800 |
| 3位 | 3個 | 600 |
| 4位 | 2個 | 400 |
| 5位 | 1個 | 200 |

- 各曲ランキングは対応する種族の**超越の実**、**週間総合は虹の超越の実**
  （2026-09-11 の週末ゲリラ杯では、ユーザー指示で**総合を勇者の証**にした。
  イベント定義の `totalReward` に `'heroProof'` / `'rainbowFruit'` を書いて選ぶ）
- プシュケー数は暫定値。実装前に経済バランスを見直す
- 3曲側でどの種族の超越の実を使うかは**実装前に対応表を確認する**。会話だけから割り当てない

### 9.1 受け取り方（**実装済み・2026-09-11**）

このゲームはサーバー処理を持たない（Supabase は記録の保存と閲覧だけ）。そのため、

1. 週／イベントが終わったあと、最初に起動したときに、締め切り後の順位をサーバーへ問い合わせる
2. 自分の順位に応じた報酬をその場で受け取る
3. 受け取り済みは**新しい保存キー** `mh_rhythm_event_reward_v1` へイベントIDの配列で残し、
   二重受取を防ぐ（`CLAUDE.md` ⑦「一度きりの付与には専用のフラグ」）

自分がどの行かは `identity_key`（§4）で確実に分かるので、同名の人がいても取り違えない。
未受取のまま次の週へ入っても、フラグに無いイベントIDは受け取れる（何週ぶんか貯めておける）。
**実装で決めたこと**（2026-09-11）

- **受け取れるのは終了から2週間まで**（ユーザーが決めた）。順位は終了した時点で固まるので、
  遅れても内容は変わらない。期限を切ってあるのは、古いイベントの問い合わせが溜まらないようにするため
- 問い合わせるのは**各部門の上位5件だけ**。報酬は5位までなので、それより下は見なくてよい
- **入賞していなかったときも受け取り済みにする。** そうしないと、受取期限のあいだ
  毎回起動のたびに問い合わせ直すことになる
- **通信に失敗したときは受け取り済みにしない**（次の起動でやり直す）
- 受け取りは**先にフラグを保存してからアイテムを足す**。逆順にすると、途中で終了したときに
  二重に配りうる（`CLAUDE.md` ⑦）
- 画面は**重ねて出すだけ**で、新しい `gameState` は増やしていない（§10.1 と同じ理由）
- 報酬は既存の `mh_owned_items` の個数として足す。虹のプシュケーも同じ入れ物
  （`rainbow_psyche`）なので、新しい保存の形を作っていない

### 9.2 参加報酬（**一部確定・2026-09-11**）

**成立条件は「対象曲をすべて遊んだら」**（2026-09-11・ユーザーが決めた）。
付与単位は**イベントで1回**（部門ごとではない）。個数は `RHYTHM_MODE.md` §20 の候補
（ダイヤ×3,000 / プシュケー×50）をそのまま使っている。

- イベント定義の `participationReward: { songs, gold, psyche }` に書く。
  書かなければ参加報酬は無し（週間には付けていない）
- 成立の判定は**総合部門の自分の行の `song_count`**（その期間に何曲ぶん記録があるか）で行う。
  上位5件に入っていなくても成立するので、自分の行だけを別に取りにいく
- 入賞していなくても、参加報酬だけで受け取り画面が出る（見出しが
  「ご参加ありがとうございました！」に変わる）
- ダイヤは `mh_gold`、虹のプシュケーは `mh_owned_items` と入れ物が別なので分けて足す

**週間ランキングには報酬を付けない**（2026-09-11・ユーザーが決めた）。
毎週配ることになるので、インフレの影響を見てから決める。

---

## 10. 画面と導線

### 10.1 ランキング画面にタブを置く

いまの `RHYTHM_RANKING` 画面（`RhythmRankingScreen`）へタブを足す。
**新しい `gameState` は増やさない**（画面を増やすと `HELP_SCREEN_COVERAGE` から
ヘルプ・戻り先・BGM継続の対象漏れが出るため）。

| タブ | 中身 | 出す条件 |
| --- | --- | --- |
| この曲 | 現行の曲別ランキング（難易度合算） | 常時 |
| 総合 | ブリーダー別 全曲合算（§3） | 常時 |
| 週間 | その週の対象曲＋総合の部門（§6） | 常時 |
| イベント | 期間限定の対象曲＋総合の部門（§7） | 開催中だけ |

> **2026-09-11・ユーザー指示で「週間」と「イベント」を別のタブに分けた。**
> もとは1つのタブを差し替える形だったが、それだと期間限定のあいだ週間が見られない。
> 状態も `kind`（`'weekly'` / `'limited'`）ごとに分けて持つので、片方を読み込んでも
> もう片方の一覧は消えない。

- 開いたときの既定は「この曲」。曲えらびの「🏆この曲の全国ランキング」から入る
  導線をそのまま保つため
- 「総合」には自分の順位・合算スコア・載っている曲数・達成率を上に固定で出す。
  50位以内に入っていない人でも自分の位置が分かるようにする
- 「総合」には**まだ載っていない曲**も出し、そこから曲えらびへ飛べるようにする（§5.3）
- イベントの部門はタブの中でさらに切り替える（曲ごと＋総合）。
  部門の数は対象曲の数から作る（§7）

#### 10.1.1 「みんな」タブ(2026-12-24・台帳 r1223-194 / 195 / 198)

曲を選ばなくても、誰がどれを遊んでいるかを見て、そのまま遊べるようにするタブ。画面は `58-rhythm-rank-all.jsx`、集計は
`docs/sql/rankings/RHYTHM_RANK_ALL_APPLY.sql` の `rhythm_rank_all_songs / _recent / _people / _person`(1画面1回・JSON 1つ)。

- 入口: モード選びの「ランキング」は「みんな」から、曲選びの「順位」は今までどおり「この曲」から(社長 r1223-198)
- 「最近の記録」は自己ベストが出た時だけ(社長 r1223-198)。難易度の選択は「全曲・最近の記録・人・人から見る」で引き継ぐ
- 点・同点・鍵の決まりは「この曲」(`rhythmRankingDedupeByUser`)と同じ。違いは1つ: 改名した人のIDなしの古い記録は、総合と同じ `rhythm_identity_map` で1人にまとめる
- 答えに `breeder_id` を出さない。人の目印は、データベースの中だけにある秘密の値を混ぜた16字
- 行を押すと曲選びへ(演奏は始めない)。鍵・未購入は曲選びの表示に任せる。マルチの部屋の中では飛ばない(部屋から外れるため)
- 関数が無い間は「ただいま準備中です」。検査: `tools/mode/rhythm-rank-all-check.js`・`tools/ranking/rhythm-rank-all-sql-check.js`

### 10.2 ヘルプ・更新履歴・告知

`CLAUDE.md` ⑤のとおり、実装のたびに次をセットで行う。

- ヘルプ（`data/help.js`）にランキングの項目を作る／書き直す。
  部門・集計方法・週の区切りを載せる。報酬表のような一覧になるものは
  `{ t:'data', id:'...' }` で実データから作り、手で書き写さない
  （**曲の一覧や曲数もここへ手で書かない**。§5.1）
- 更新履歴（`data/changelog.js`）へ1件。日時は書いているその時刻（JST）
- 助手（みゅあ）の告知を付ける。種別は
  **合算ランキング＝`content`**、**イベント開始＝`content`**
- 開催中は曲えらびにも助手の吹き出しで「今週の対象曲」を出す。
  一度きりの案内には新しい `mh_rhythm_event_notice_v1` を作る（既存キーは触らない）

---

## 11. 既存を壊さないための決めごと

`CLAUDE.md` ⑦を、この機能に当てはめたもの。

- **既存の `rankings` の行・RLS・権限を変えない。** 足すのは `breeder_id` 列（NULL許容）・
  ビュー・関数・索引・除外テーブルだけ。**既存行の書き換えや移行は一切しない**
- **既存の曲別ランキングの送受信（`sbInsertRhythmScore` / `sbFetchRhythmRankings`）を変えない。**
  合算・週間は取得の口を別に足す
- **`normalizeRankingDifficulty` を緩めない**（他モードの検証まで一緒に緩むため）
- **保存キーは新しく足す。** `mh_rhythm_best_v1` は触らない。
  新設するのは `mh_breeder_id_v1` / `mh_rhythm_event_reward_v1` / `mh_rhythm_event_notice_v1`
- **`breeder_id` 列が無い環境でも送信が通る**ようにする（§4.3）
- **songId にハイフンを使わない**（§5.8）
- 週間・イベントの結果を端末へ書き戻さない。ランキングの正本は常に Supabase 側に置く

### 追加する検査（実装時）

| 検査 | 見るもの |
| --- | --- |
| `tools/mode/rhythm-total-ranking-check.js` | 合算の集計（曲ごとベスト→合計）・同点処理・表示件数・達成率 |
| `tools/mode/rhythm-identity-check.js` | `identity_key` の決め方（§4.4 の3ケース）と、IDが無い行の引き継ぎ |
| `tools/mode/rhythm-event-window-check.js`（**実装済み**） | 月曜5:00 JST の週境界、期間限定の開始・終了、対象曲の組み方（§6.5）、部門の数、公開フラグ |
| `tools/mode/rhythm-play-bonus-check.js`（**実装済み**） | 回数ボーナスの割合、加点をサーバー側で足していること、関数が無い環境での戻し方、内訳の表示、ランクが素点で決まること、報酬の受け取りへ同じ割合を渡していること（§7.2） |
| `tools/mode/rhythm-weekly-reward-check.js`（**実装済み**） | 週間の累計方式、順位報酬の式（1〜10位）、参加報酬（3回）、勇者の証片と交換、始める前の週へ遡らないこと、週間に回数ボーナスを付けないこと（§6.2・§6.2.1） |
| `tools/mode/rhythm-song-count-check.js` | 曲数を数字で書き写した場所が無いこと（分母・理論満点・ヘルプ・SQL）（§5.1） |
| `tools/mode/rhythm-song-id-hyphen-check.js` | songId にハイフンが入っていないこと |
| 既存 `tools/mode/rhythm-ranking-check.js` | 既存の曲別ランキングが変わっていないこと |

---

## 12. 実装フェーズ

小さく切って、それぞれで公開まで通す。

### フェーズ1 — `breeder_id` を送り始める（**実装済み・2026-09-11**）

1. ✅ `docs/sql/rankings/BREEDER_ID_*.sql` と iPhone 手順を用意（§4.3）
2. ✅ ユーザーが Supabase の画面から適用した（2026-09-11。予行演習→本適用とも、件数1432のまま・RLS・ポリシー・権限に変化なし）
3. ✅ `mh_breeder_id_v1` を作り、モンビーの送信へ `breeder_id` を足した。
   列が無い環境でも通るフォールバック付き（§4.7）
4. ✅ 画面の見た目は変わらない

> このフェーズを先にやったのは、合算の正しさがIDの有無で決まるため。
> 適用が済んだので、**これ以降の記録にはIDが付く**。それより前の記録はNULLのままで、
> 合算のときに §4.4 の決めごとで引き継ぐ。

### フェーズ2 — ブリーダー別 全曲合算ランキング（常設）

1. ✅ 集計ビュー・除外テーブル・索引・権限の適用SQLを用意した（§8.2・§8.3・§8.5〜§8.8）
2. ✅ ユーザーが Supabase の画面から適用した（2026-09-11。13人・1位16,485,177点=達成率97%が並ぶことを確認）
3. ✅ 取得関数（`sbFetchRhythmTotalRankings`）を `26-supabase.jsx` へ足した。既存の口は触らない
4. ✅ ランキング画面へ「この曲 / 総合」タブを足した。自分の順位・達成率・未プレイ曲も出す
5. ✅ ヘルプ・更新履歴・助手の告知（§10.2）
6. ✅ 公開フラグ `RHYTHM_TOTAL_RANKING_PUBLIC_RELEASE` を `true` にして公開した（2026-09-11）

#### 公開フラグでまとめて出し入れする

集計はSupabase側のビューが行うので、**SQLを適用するまで中身が出せない**。
そのため `RELEASE_FLAGS.rhythmTotalRanking` 1つで、次の4つを同時に出し入れする。

| 出るもの | 隠し方 |
| --- | --- |
| ランキング画面の「この曲 / 総合」タブ | `totalReleased` が false ならタブごと出さない |
| ヘルプの「総合」の説明 | ブロックごとの `releaseFlag:'rhythmTotalRanking'` |
| 更新履歴の1件 | 項目の `releaseFlag:'rhythmTotalRanking'` |
| 助手の告知 | 更新履歴が出ないので自動的に止まる |

> ⚠️ **一度これを怠って「まだ遊べないのにお知らせだけ出た」**（2026-09-11・ユーザー指摘
> 「総合ランキングがまだできてないのにお知らせでできたみたいに書かれてる」）。
> `CLAUDE.md` ⑤の「公開フラグを持つ機能なら、案内も同じフラグで出し入れする」はこのためにある。

**公開の手順**（SQLの適用が済んでから）

1. `RHYTHM_TOTAL_VERIFY.sql` で `上位3人` に実際の名前と合計点が並ぶことを確かめる
2. `17-release-changelog-login-missions.jsx` の
   `RHYTHM_TOTAL_RANKING_PUBLIC_RELEASE` を `true` にする
3. ヘルプの `rhythm-ranking` 項目の**助手のひとこと**を「総合」に触れた文へ書き直す
   （`tools/mode/rhythm-total-ranking-check.js` が、フラグが true のときだけこれを見張る）
4. `node tools/build.js` と検査を通してからコミットする

### フェーズ3 — 週間ランキング（報酬なし）（**実装済み・公開待ち・2026-09-11**）

1. ✅ 週境界ビューと期間×対象曲の関数の適用SQLを用意した（§8.4）。
   `docs/sql/rankings/RHYTHM_EVENT_APPLY.sql` / `_APPLY_TEST.sql` / `_VERIFY.sql` /
   `RHYTHM_EVENT_IPHONE_STEPS.md`。**ユーザーの適用待ち**
2. ✅ `data/rhythm-event.js` を作り、対象曲をローテーションで書いた（§6.5）
3. ✅ 取得関数（`sbFetchRhythmWeekWindow` / `sbFetchRhythmEventSongBests` /
   `sbFetchRhythmEventTotals`）を `26-supabase.jsx` へ足した。既存の口は触らない
4. ✅ イベントタブ（対象曲ごと＋総合の部門）と残り時間表示
5. ✅ 曲えらびでの「今週の対象曲」案内（`mh_rhythm_event_notice_v1`）
6. ✅ ヘルプ・更新履歴・助手の告知（§10.2）
7. ⬜ 公開フラグ `RHYTHM_WEEKLY_RANKING_PUBLIC_RELEASE` を `true` にして公開する
   （SQLの適用が済んでから）

#### 公開フラグでまとめて出し入れする

総合ランキングと同じく、`RELEASE_FLAGS.rhythmWeeklyRanking` 1つで次の5つを同時に出し入れする。

| 出るもの | 隠し方 |
| --- | --- |
| ランキング画面の「イベント」タブ | `eventReleased` が false ならタブごと出さない |
| 曲えらびの「今週の対象曲」案内 | `rhythmEventReleased` が false なら出さない |
| ヘルプの「イベント」タブの説明 | ブロックごとの `releaseFlag:'rhythmWeeklyRanking'` |
| 更新履歴の1件 | 項目の `releaseFlag:'rhythmWeeklyRanking'` |
| 助手の告知 | 更新履歴が出ないので自動的に止まる |

**公開の手順**（SQLの適用が済んでから）

1. `RHYTHM_EVENT_VERIFY.sql` で「今週の始まり」が月曜 5:00 になっていること、
   `上位3人(今週の総合)` が出ることを確かめる
2. `17-release-changelog-login-missions.jsx` の
   `RHYTHM_WEEKLY_RANKING_PUBLIC_RELEASE` を `true` にする
3. ヘルプの `rhythm-ranking` 項目の**助手のひとこと**を週間に触れた文へ書き直す
   （`tools/mode/rhythm-event-window-check.js` が、フラグが true のときだけこれを見張る）
4. `node tools/build.js` と検査を通してからコミットする

### フェーズ4 — 報酬と期間限定イベント

1. 順位の問い合わせと受取（§9.1）、受取フラグ `mh_rhythm_event_reward_v1`
2. 超越の実の種族対応表をユーザーと確定させてから実装する
3. 期間限定イベント（`kind:'limited'`）
4. 週間ミッション（`RHYTHM_MODE.md` §21）は、必要になった時点で改めて決める

フェーズ2は**いまのデータのまま動く**（過去のプレイもそのまま合算に載る。§4.4）。
フェーズ3以降は、開始した週からの記録で走り出す。

> フェーズ2以降の集計SQLは、フェーズ1の `BREEDER_ID_APPLY.sql` とは別に用意する。
> 1回のSQLへ詰め込むと、失敗したときにどこまで進んだのか分からなくなるため。

---

## 13. まだ決めていないこと

実装のときに必ず確認する。勝手に決めてコードやスキーマへ固定しない。

- 週間総合に載る最低条件（いまは「1曲でも遊べば載る」＝§6.3）
- ~~未受取報酬をいつまで受け取れるか~~ → **終了から2週間**（2026-09-11 決定・§9.1）
- ~~参加報酬の成立条件と付与単位~~ → **対象曲すべて／イベントで1回**（2026-09-11 決定・§9.2）
- ~~週間ランキングに報酬を付けるか~~ → **付けない**（2026-09-11 決定・§9.2）
- 3曲側の超越の実の種族対応表（§9）。※2026-09-11 の週末ゲリラ杯ぶんは、
  ユーザーが対象曲ごとに直接指定した（Monster Hero＝スエゾー種／風がそよぐ場所＝モッチー種／
  Close To Your Heart＝ライガー種）。**曲と種族の対応は毎回ユーザーに確認する**
- プシュケーの個数（暫定値のまま）
- 週間ミッション（`RHYTHM_MODE.md` §21 のまま未確定）
- **公開曲が30曲に近づいたときに「ベストN曲合計」を足すかどうか**、足すなら N の値（§5.6）
- `breeder_id` を他モード（通常バトル・プロ・極限・種族チャレンジ、ブリーダーLvランキング）へ
  広げるかどうか（§4.7）
- `rhythm_total_rankings` をマテリアライズドビューへ差し替える時期と更新間隔（§5.2）

---

## 14. 参照

- [`RHYTHM_MODE.md`](RHYTHM_MODE.md) §9.5（現行の曲別ランキングの実装）・§18〜22（この文書の元になった検討）
- [`RHYTHM_FUTURE_IMPLEMENTATION_PLAN.md`](RHYTHM_FUTURE_IMPLEMENTATION_PLAN.md) §5（マスモン能力込みのプレイを正式に許可する方針）
- [`../sql/rankings/RANKINGS_IPHONE_STEPS.md`](../sql/rankings/RANKINGS_IPHONE_STEPS.md)（iPhone から SQL を適用する手順）
- [`SAVE_DATA.md`](SAVE_DATA.md)（保存キーの一覧）
