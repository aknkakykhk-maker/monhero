# 音源の置き場(Supabase Storage)

2026-12-22 社長「音楽をR2に移すのも進めて」→「すーぱーべーすのほうがいいかも 月額払ってるから余裕ありそう」。
GitHub Pages の公開物は1GBまで(このとき 1,048MB)。音楽と効果音 275本・約472MB を Supabase の置き場へ移し、約600MBに減らす。

## 仕組み

| 物 | 場所 |
| --- | --- |
| 置き場 | 公開バケット `game-audio` の `v1/<中身の sha256 の先頭12桁>.mp3`。読むのは誰でも・書くのはサーバーの鍵だけ |
| 写す側 | Edge Function `audio-sync`(`supabase/functions/audio-sync/`)。このリポジトリの main の `monster-hero/` だけから、`asset-manifest.json` の印・大きさと合った物だけを置く |
| 読む側 | `13-audio-source.jsx` の `MH_AUDIO_NET`。音を取る口は `14-audio.jsx` の `fetchAudioBytes` と `25-asset-cache.jsx` の `fetchFile` の2つだけ |
| 見張り | 表 `game_audio_reads`(1日の数と量)・`game_audio_state`(止め札と上限)・関数 `game_audio_report` |
| SQL | `docs/sql/game-audio/`(01 置き場と見張り・02 定期に写す・99 戻し方) |
| 検査 | `node tools/audio/audio-storage-check.js` |

- 名前が中身の印なので、中身が変われば別の名前になる。古い控えを読むことが無い(ブラウザの控えは1年)
- ゲームは読んだ中身の印をもう一度計算し、違えば使わない。同じ中身なので、曲と判定の時刻は変わらない
- 端末にためる場所と鍵は事前ダウンロード([`ASSET_PREFETCH.md`](ASSET_PREFETCH.md))と同じ `mh-assets-v1`・`パス?v=印`。
  **もう持っている人は取り直さない(0MB)。** 新しく読んだ物も2回目から通信しない。オフラインで遊べる物も減らない
  - 例外: 設定やデバッグで事前ダウンロードを切にした端末など、`mh-assets-v1` を使わない端末は、聴いた曲を1回だけ読み直す(そのあとはブラウザの控え)
- 置き場から読むのは本番の公開先だけ。手元・CI では今までどおり同じ場所から読む

## どこから読むか(1か所)

`13-audio-source.jsx` の `MH_AUDIO_SOURCE.mode`: `pages`(今までどおり) / `trial`(試しの1曲だけ) / `supabase`(全部)

GitHub Pages へ戻るとき: 返事が4秒来ない・途中で6秒止まる・つながらない(→10分休む)/ 置き場に無い・印が違う(→その曲だけ)/
見張りが「止める」と返した(→その起動のあいだ)

## 読み出しの量

- Pro は、控え(CDN)に当たらない分 250GB/月と、当たった分 250GB/月が別々に込み。超えた分は 1GB あたり $0.09 / $0.03
- 支出の上限(Spend Cap)が**入**のまま超え続けると、**プロジェクト全体が止まることがある**(402・読むだけになる。ランキングもクラウドセーブも)。**切**なら超えた分の料金がかかるだけ
- 見張りは、当たった・当たらないを分けずに直近31日を足し、**200GB(250GB の8割)で自動で GitHub Pages へ戻す**
- 数は「ゲームが読み終えたあとに知らせた分」。知らせる前に閉じた分や、ゲームを通さない直接の読み出しは入らない。Supabase の Usage の画面と月に1回比べる

```sql
-- 直近31日の量と、だめだった数
select result, sum(reads) as reads, round(sum(bytes) / 1e9, 1) as gb from public.game_audio_reads
 where day > (now() at time zone 'Asia/Tokyo')::date - 31 group by result order by result;
-- 見込み: 直近30日に「端末 × 曲」が何通りあったか(1通り=初めての読み込み1回。端末にたまるので2回目は0)
select count(*) as plays, count(distinct device_key) as devices, count(distinct (device_key, song_id)) as first_reads
  from public.rhythm_play_logs where created_at > now() - interval '30 days';
```

見込みの出し方: `first_reads × 1曲の平均(約4MB)` + `「全部」を入れた端末の数 × 472MB` + 初めて来た人の BGM。

## 段階

1. **試し** — SQL 01 → `audio-sync` を配る → `select public.audio_sync_call('trial');` → `'check'` で外からの見え方を確かめる → `mode: 'trial'` で公開
2. **全曲** — `select public.audio_sync_call('all');` を残り0になるまで(約17回)→ SQL 02(1時間ごと)→ `mode: 'supabase'` で公開。GitHub Pages にも残す
3. **Pages から外す** — 数日の記録を見て、**社長に聞いてから**。リポジトリの元の音源は消さない。始める前に決めること:
   - 戻り先が無くなるので、見張りの「止める」は音が鳴らなくなる意味に変わる。上限の扱いを作り直す
   - 新曲は、置き場に写し終わってからゲームに出る順番にする
   - iPhone などで一覧(`asset-manifest.json`)の音源の行は残す(消すと、端末にためた物が掃除される)

返事の見方: `select status_code, content from net._http_response order by created desc limit 1;`

## 止め方

`docs/sql/game-audio/99_ROLLBACK.sql`。①止め札(ゲームが次に知らせたあとから戻る)②置き場を閉じる(すぐ。控えが消えるまで最大1分ほど)。
どちらもゲームの公開はいらない。公開で戻すなら `mode: 'pages'`。

## iPhone で試してもらうこと(段階1のあと・試しの曲は「Monster Hero」)

1. モンヒロビートで「Monster Hero」を遊ぶ。始まるまでの待ちと、音と判定がいつもどおりかを見る
2. ゲームを閉じ、機内モードにして開き直し、同じ曲を遊ぶ。同じように鳴ればよい(端末にたまっている)
3. 機内モードを戻し、別の曲も1曲遊ぶ
