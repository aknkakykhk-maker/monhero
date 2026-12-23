# 音源などの置き場(Supabase Storage)

2026-12-22 社長「音楽をR2に移すのも進めて」→「すーぱーべーすのほうがいいかも 月額払ってるから余裕ありそう」。
GitHub Pages の公開物は1GBまで(このとき 1,048MB)。音楽と効果音 275本・約472MB を Supabase の置き場へ移し、約600MBに減らす。

## 仕組み

| 物 | 場所 |
| --- | --- |
| 置き場 | 公開バケット `game-assets` の `v1/<中身の sha256 の先頭12桁>.mp3`。読むのは誰でも・書くのはサーバーの鍵だけ |
| 写す側 | Edge Function `asset-sync`(`supabase/functions/asset-sync/`)。音源はこのリポジトリの main の `monster-hero/` だけから読む。一覧 `asset-manifest.json` はビルドで作る物で git に無いので、公開先のゲームから読む。一覧の印・大きさと合った物だけを置く(公開が main より遅れている間の食い違いは飛ばし、次に呼んだときに置く) |
| 読む側 | `13-asset-source.jsx` の `MH_ASSET_NET`。音を取る口は `14-audio.jsx` の `fetchAudioBytes` と `25-asset-cache.jsx` の `fetchFile` の2つだけ |
| 見張り | 表 `game_asset_reads`(1日の数と量)・`game_asset_state`(止め札と上限)・関数 `game_asset_report` |
| SQL | `docs/sql/game-assets/`(00 古い名前の片づけ・01 置き場と見張り・02 定期に写す・03 直近1時間の本当の読み出し・99 戻し方) |
| 検査 | `node tools/boot/asset-storage-check.js` |

- 名前が中身の印なので、中身が変われば別の名前になる。古い控えを読むことが無い(ブラウザの控えは1年)
- ゲームは読んだ中身の印をもう一度計算し、違えば使わない。同じ中身なので、曲と判定の時刻は変わらない
- 端末にためる場所と鍵は事前ダウンロード([`ASSET_PREFETCH.md`](ASSET_PREFETCH.md))と同じ `mh-assets-v1`・`パス?v=印`。
  **もう持っている人は取り直さない(0MB)。** 新しく読んだ物も2回目から通信しない。オフラインで遊べる物も減らない
  - 例外: 設定やデバッグで事前ダウンロードを切にした端末など、`mh-assets-v1` を使わない端末は、聴いた曲を1回だけ読み直す(そのあとはブラウザの控え)
- 置き場から読むのは本番の公開先だけ。手元・CI では今までどおり同じ場所から読む

## どこから読むか(1か所)

`13-asset-source.jsx` の `MH_ASSET_SOURCE.mode`: `pages`(今までどおり) / `trial`(試しの1曲だけ) / `supabase`(全部)

GitHub Pages へ戻るとき: 返事が4秒来ない・途中で6秒止まる・つながらない(→10分休む)/ 置き場に無い・印が違う(→その曲だけ)/
見張りが「止める」と返した(→その起動のあいだ)

## 読み出しの量

- Pro は、控え(CDN)に当たらない分 250GB/月と、当たった分 250GB/月が別々に込み。超えた分は 1GB あたり $0.09 / $0.03
- この枠は組織全体のもの。**ランキング・クラウドセーブ・Edge Function などの読み出しも同じ枠を使う**
- **支出の上限(Spend Cap)は「入」(2026-12-22 社長の画面で確認)。** 追加の料金は出ない代わりに、枠を超え続けると
  組織全体に制限がかかることがある(API が全部 402・DB が読むだけ・一時停止)。だから枠よりかなり手前で戻す
- **自動で GitHub Pages へ戻す線: 直近31日で 100GB(枠の4割)/ 1日で 10GB(その日だけ戻す)。** 控えに当たった分・当たらない分は分けずに足す。
  値は表 `game_asset_state` の `limit_gb`・`day_limit_gb`。ゲームは開いて最初に音を読むときにも聞くので、止まったあとに漏れるのは開いた直後の分だけ
- 全曲へ切り替える前に、線が働くことを本番で確かめる(段階1の終わり)
- 知らせる口は誰でも呼べるので、1回40本まで・同じ物は1つに数える・1日に足す量は 10GB まで、で守る。それでも、嘘の知らせで
  「その日は戻る」を起こすことはできる(10日続ければ31日の線にも届く)。Pages が残っている間は、起きても音は鳴る
- **この線で守れない物: 公開の置き場を、ゲームを通さず直接読む読み出し。** 止めるには置き場を閉じる(下の「止め方」②)。
  直近1時間の本当の読み出しは `03_HOURLY_LOG.sql`(直接の分も入る・`query_logs` で流す)で見る。使用量を前もって知らせる設定は公式資料に見つからず、メールが来るのは枠を超えたとき。だから Usage の画面を見て気づく
- 数は「ゲームが読み終えたあとに知らせた分」。知らせる前に閉じた分や、ゲームを通さない直接の読み出しは入らない。Supabase の Usage の画面と、全曲へ切り替えた週は毎日・そのあとは週に1回比べる

```sql
-- 直近31日の量と、だめだった数
select result, sum(reads) as reads, round(sum(bytes) / 1e9, 1) as gb from public.game_asset_reads
 where day > (now() at time zone 'Asia/Tokyo')::date - 31 group by result order by result;
-- 見込み: 直近30日に「端末 × 曲」が何通りあったか(1通り=初めての読み込み1回。端末にたまるので2回目は0)
select count(*) as plays, count(distinct device_key) as devices, count(distinct (device_key, song_id)) as first_reads
  from public.rhythm_play_logs  -- 端末は device_key(fingerprint は譜面の印)。最後まで遊んだ分だけの記録
 where created_at > now() - interval '30 days';
```

見込みの出し方: `first_reads × 1曲の平均` + `「全部」を入れた端末の数 × 472MB` + 初めて来た人の BGM。

## 絵へ広げるとき(まだ作らない)

次は、過去のストーリー(事件簿・クリスマスなど期間限定・終わったイベント)の絵と動画を同じ置き場へ移す方針(2026-12-22 社長)。
名前の決め方・端末にためる鍵・見張り・写す関数はそのまま使う。足す物は、①種類の表に拡張子を足す(ゲームの `MH_ASSET_KINDS`・
`asset-sync` の `KINDS`・置き場の `allowed_mime_types` の3か所)②移す絵だけを選ぶ決まり(いつも見る絵は移さない)③絵は `<img>` や CSS が
自分で取りに行くので、`sw.js` の `loadAsset` にも同じ「置き場 → だめなら元の場所」を足す(SW の無い端末では、画面の側で URL を選び、
失敗したら元の場所に替える)④動画は iPhone が途中から読む(Range)ので、丸ごとためず置き場の URL をそのまま渡し、失敗したら元の場所に替える。
印の照合と読んだ数は、動画では取れないので別に見る。⑤動画は `asset-manifest.json` に載っていないので、写す対象の一覧に足す。

## 段階

1. **試し** — SQL 00(本番に古い名前 `game-audio` の版があるときだけ。中身が1つでもあれば何も消さずに止まる。`01` とは分けて、1回でまとめて流す)→ SQL 01 → `asset-sync` を配る → `select public.asset_sync_call('trial');` → `'check'` で外からの見え方を確かめる → `mode: 'trial'` で公開
   - 線の確かめ(1曲の試しのあいだに): `update public.game_asset_state set limit_gb = 0;` → 端末にためていない状態で試しの曲を遊ぶと Pages から鳴り、
     `game_asset_reads` の `ok` が増えない → `update public.game_asset_state set limit_gb = 100;` で元へ
2. **全曲** — `select public.asset_sync_call('all');` を残り0になるまで(約17回)→ SQL 02(1時間ごと)→ `mode: 'supabase'` で公開。GitHub Pages にも残す
3. **Pages から外す** — 数日の記録を見て、**社長に聞いてから**。リポジトリの元の音源は消さない。始める前に決めること:
   - 戻り先が無くなるので、見張りの「止める」は音が鳴らなくなる意味に変わる。誰でも呼べる口の返事では止めず、窓口への知らせだけにする
   - 新曲は、置き場に写し終わってからゲームに出る順番にする
   - iPhone などで一覧(`asset-manifest.json`)の音源の行は残す(消すと、端末にためた物が掃除される)

返事の見方: `select status_code, content from net._http_response order by created desc limit 1;`

## 止め方

`docs/sql/game-assets/99_ROLLBACK.sql`。①止め札(ゲームが次に知らせたあとから戻る)②置き場を閉じる。
どちらもゲームの公開はいらない。閉じたあとも CDN の控えから返り続けないかは、段階1で確かめる(公式資料に書いてあるのは、
物を替えた・消したときに控えが最大60秒で消えることだけ)。返り続けるなら、置き場の物を消す止め方を足す。公開で戻すなら `mode: 'pages'`。

## iPhone で試してもらうこと(段階1のあと・試しの曲は「Monster Hero」)

1. モンヒロビートで「Monster Hero」を遊ぶ。始まるまでの待ちと、音と判定がいつもどおりかを見る
2. ゲームを閉じ、機内モードにして開き直し、同じ曲を遊ぶ。同じように鳴ればよい(端末にたまっている)
3. 機内モードを戻し、別の曲も1曲遊ぶ
