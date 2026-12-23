# 音を測る道具(12/23 に使った物。作業用の置き場が要る)

`WORK=<作業用の置き場> REPO=<monhero のフォルダ>` を付けて動かす。`WORK` に置く物:
- `kit/bt2/` … OK済みの音。枝 claude/ex-se-samples の tools/art-sources/ex-se/ の `se-bt2-◯.mp3` は `◯.mp3`、`se-su-◯`・`se-cb-◯` は `su-◯.mp3`・`cb-◯.mp3` の名前で
- `ms/se/` … `../monsuc/` の写し / `ms/sound-times.json` … 試合の見本の時刻 / `ms/old.wav` … 比べる前の動画の音 / `ms/techs.json` … bout-techs.js の LIST

| 道具 | 見る事 |
| --- | --- |
| `all_techs.py` | 349の技を計算で鳴らし、弱い・割れる・小さいスピーカーで減る技を出す |
| `fit.py` | 技ごとの大きさ `techDb` を決め直す(**`master` を -2 に戻すので、後で -4 に直す**) |
| `final.py` | 仕上がりの表のまま、ふつう・会心・とどめの山を測る。**表を変えたら必ずこれ**。1.0 以下が合格 |
| `bout_mix.py <効果音dB> <ざわめきdB>` → `bout_check.py` | 試合の動画の時刻に当てて混ぜ、絵とのずれと曲との釣り合いを測る。見本は `-2 -35`(`techDb` と `master` は使わない) |
| `onset.py <wav>` | 音の立ち上がりの時刻 |
| `sampler.py` | 技の名前と音だけの聞き比べ動画 |
| `beatquest_fit.py --fit` | ビークエの表(後回し中) |
| `clip_mix.py <動画> <出す mp4> '<設定>'` | 技だけの短い動画に、部品と同じ決まりで音を付ける(設定の書き方はファイルの頭) |
| `steady.py [音の名前…]` | 一定の高さで鳴り続ける音(機械っぽく聞こえる元)の割合。名前なしで 349 の技を数える |
| `before_after.py` | 技の音の「前 → 新」の聞き比べ動画(使い方はファイルの頭) |
| `similar.py` | 似た技どうしで音が近すぎないか(1.00 = 同じ音)と、同じ行を使い回している技の数 |
