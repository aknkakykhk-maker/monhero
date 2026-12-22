# iPhone で SINGULARITY の重さを確かめる手順

2026-12-23 ダンくん(ビート部)。main に入ったあと(公開の印は切のまま)に使う。
目的は、**HELL と SINGULARITY を同じ iPhone で比べて、コマの遅れが増えていないかを数字で見る**こと。

## 社長の手順(4回・約15分)

1. 本番のページを開き直す
2. デバッグ設定を開き、「HELL のお話と説明」の欄の「SINGULARITY の公開の印が真だったら」を **入** にする
3. モンヒロビート → ソロライブ。設定はふだんのまま、画面の向きは4回とも同じにする
4. 次の順に、最後まで1回ずつ遊ぶ(熱くなる分が片方だけに乗らないよう、2曲目は順を逆にしてある)
   - ① **綺季一閃 ～花雪に舞う詠姫～**(4分22秒)の HELL
   - ② 同じ曲の SINGULARITY
   - ③ **MŪ：偽りの凱歌**(2分・いちばん激しい)の SINGULARITY
   - ④ 同じ曲の HELL
5. SINGULARITY は、その曲の MASTER をクリアしていると、6枚の札の下に出る
6. 終わったら、2 の切り替えを **切** に戻す

点が低くても、ミスが多くてもよい。最後まで流れれば数字が残る。
印が切のあいだは、SINGULARITY の点は全国ランキングへ送られない(自己ベストには残る)。HELL の点は、いつもどおり送られる。

遊びながら見てほしい所:
- カクつき、熱くなり方
- 目が回らないか(いちばん激しい曲が MŪ)
- 叩く場所が、見えている所と合っているか

## 窓口が数字を読む所

1曲終わるごとに、端末の診断が1行残る(`rhythm_touch_diagnostics` の `stats.frame`・前からある仕組み)。読むだけの SQL:

```sql
select created_at, app_build, song_id, difficulty,
       stats->'frame'->>'n'      as frames,
       stats->'frame'->>'avg'    as avg_ms,
       stats->'frame'->>'p95'    as p95_ms,
       stats->'frame'->>'over17' as over17,
       stats->'frame'->>'over34' as over34,
       stats->'frame'->>'tickAvg' as js_avg_ms,
       stats->'frame'->'late'    as after_2min,
       stats->'frame'->>'effect' as effect, stats->'frame'->>'light' as light
  from rhythm_touch_diagnostics
 where platform = 'ios' and song_id in ('kiki_issen','mu_itsuwari_no_gaika')
   and difficulty in ('HELL','SINGULARITY')
 order by created_at desc limit 20;
```

社長の行は、遊んだ時刻と `app_build`(本番の版)で見分ける。

## 判断のしかた(おすすめ)

| 見る数字 | よし | 作りを替える |
| --- | --- | --- |
| `over34`÷`frames`(1コマ以上とんだ割合) | HELL との差が 0.5ポイント以内 | それより増えた |
| `avg_ms`(コマの間隔) | 16.7〜17.0 | 17.0 を超えた |
| `after_2min` の `avg`(熱くなったあと・2分より長い曲だけ残るので、綺季一閃で見る) | HELL とほぼ同じ | HELL より明らかに遅い |
| 社長の感じ | カクつかない | カクつく・熱い |

`js_avg_ms` は参考。ゲームの計算だけの時間で、画面を組み立てる時間は入っていない。
1回だけの数字は揺れるので、迷う時は、同じ2つをもう1回ずつ遊んで比べる。

## 重かった時の次の手

動きを画面の表示の側に任せる作りに替える(1コマごとの書き換えが無くなる)。
この作業環境の測りでは、差の +0.88ミリ秒のうち、見た目の計算と塗りの準備の約0.6ミリ秒がこれで消せる見込み(書き換えを全部止めて測った差)。
曲の時計とのずれの直し・一時停止・やり直し・画面の向き替えの作り込みが要る。
