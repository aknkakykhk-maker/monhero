# ビートクエストの新しい敵の絵 9体(2026-12-12)

設計 [`../beat-quest-design-2026-12-11/PLAN.md`](../beat-quest-design-2026-12-11/PLAN.md) §E-3。チャッピー作の 1254 四方の透過 PNG。

## 入れ方

| 段 | 道具 | すること |
| --- | --- | --- |
| 1 | `node tools/image/prepare-bq-enemy-art.js` | 原本(`tools/art-sources/beat-quest/received/enemies/`・触らない)から、本体から離れた薄いもや・小さな切れ端を消し、縁の薄い画素の色を本体の色へ寄せ(色残り)、正方形の下寄りに置く(左右・上 6%・下 5%)。縮めない・色数を減らさない |
| 2 | `node tools/image/make-bq-enemy-dye-mask.js`(`PREVIEW=1` で確かめ用の絵) | 色替え用の3部位の型(赤=① / 緑=② / 青=③・絵と同じ大きさ) |

| 原本 | 配信 | 名前(種族 id) | 使う所(§E-3) |
| --- | --- | --- | --- |
| tsukumo_drum | bq-tsukumo-drum | 太鼓の付喪神(BqDrum) | 第1章の中ボス・第11章 |
| tsukumo_harp | bq-tsukumo-harp | ハープの付喪神(BqHarp) | 第2章の中ボス・第11章 |
| tsukumo_trumpet | bq-tsukumo-trumpet | ラッパの付喪神(BqTrumpet) | 第7章の中ボス・第11章 |
| monster_organ | bq-organ | オルガンの怪物(BqOrgan) | 第8章の中ボス・第11章 |
| monster_mimic | bq-mimic | ミミック(BqMimic) | 全章のミミック戦(遠征で使っている)・第3章の中ボス |
| monster_noise | bq-noise | 音を食べる影(BqNoise) | まれな手下(遠征の手下の1割)・第9章の手下 |
| blackband_member | bq-blackband-member | 黒い楽団の団員(BqBandMember) | 第10・11章の手下 |
| blackband_conductor | bq-blackband-conductor | 黒い楽団の指揮者(BqConductor) | 第10章の中ボス |
| score_avatar | bq-score-avatar | 楽譜の化身(BqScore) | 深層の番人 |

登録: `39-beat-quest-turn.jsx` の `BEAT_QUEST_EXTRA_MONS`(名前・絵・素早さの元)/`BEAT_QUEST_MUSIC_TECHS`(敵の技 5つずつ)/
`BEAT_QUEST_MINION_SONG_BY_SP`(手下戦の曲)/`BEAT_QUEST_FOE_USE`(使う所)。絵と色替えの型の場所は `data/images/images-enemy.js`(`BQ_*_IMG`・`BEAT_QUEST_FOE_DYE_MASKS`)。
章の山場の戦いはまだデータに無い(第1章の台本は社長が読み終えてから入る)。太鼓の付喪神・ミミックを第1章のどの話に出すかは物語の会話と合わせる。

## 止め絵

- `enemies-9.webp` … 9体を並べた物(下の段はいまのマスモンとの比べ)
- `battle-drum-390x844.webp` / `battle-mimic-390x844.webp` … 戦いの画面で敵として出た所(撮り方 `node tools/mode/beat-quest-turn-shots.js --foe BqDrum --turns 1`)
- `dye-masks.webp` … 色替えの型(左が絵・右が型)

## 残り

- 色替えの型は、色の違う面がはっきりした子(オルガン・宝箱・指揮者・影・太鼓)はきれいに分かれた。ほぼ1色の子(ラッパ・竪琴・楽譜の化身)は陰とつやで分かれているので、変わり種を作るときに手で直す。
  染色の本体(`EXACT_DYE_MASKS`・部位の定義・`dye-precision-check.js`)へはまだ入れていない(変わり種を作るときに移す)
