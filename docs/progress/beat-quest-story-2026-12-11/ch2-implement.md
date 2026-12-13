# 第2章「港町ミナトーン」をゲームに入れた記録(2026-12-13・社長「台本のまま作り始める」)

台本の正本は [`ch2-script.md`](ch2-script.md)。データは `node tools/mode/beat-quest-story-build.js --ch 2 --write-data` で
`data/assistants.js` の `BEAT_QUEST_STORY_CH2` に作る(手で直さない)。公開は第1章と同じ公開の印(`BEAT_QUEST_RELEASE`)の中。

## 形

- 話の番号は章をまたいだ通し番号(第2章第1話 = 11 … 第10話 = 20)。物語の進み具合 `mh_beat_quest_story_v1` の `started`・`cleared` に番号を足すだけ(キーも形も意味も変えない)
- お話の id: 遊びの途中 `bq_ch2_ep<1〜10>_start` / `_end`、回想 `bq_ch2_ep<1〜10>`(見た印は今の `mh_rhythm_event_story_v1` に足す)
- 第1話の始まりは「OUT-章の追加」+「OUT-章の始まり」(外側)から(第1章の OUT-0 と同じ置き場所)。第10話の終わりのあとに OUT-章末
- 第2章第1話は第1章第10話の山場に勝つと開く。クエストの画面の物語の札は、いま進めている章を出す。地図の右上に章の切り替え
- 止め絵: [`ch2-shots/`](ch2-shots/)(`BQ_CH=2 SHOT_DIR=… node tools/mode/beat-quest-story-browser-check.js` と `node tools/mode/beat-quest-ch2-flow-shots.js`)

## 絵と曲(社長 12/13「今ある素材でつくって」・新しく描いていない)

背景は `node tools/image/make-bq-ch2-bg.js` が、今ある背景に色・明るさの調整と霧・夜・水・光の重ねをかけて作る(元の絵は変えない。1080×1080 で第1章の背景と同じ大きさ)。

| 台本の場所 | 作った絵(images/story-bg/) | 元にした絵 |
| --- | --- | --- |
| 岩の橋の霧 | bq_harbor_fog_bridge | bq_great_rock(湖の見える大岩)+霧 |
| 灯台(昼・夜) | bq_harbor_lighthouse / _night | bq_watchtower(煙を空で覆い、灯室に光と光の帯・かもめ/星) |
| 宿の前・港町 | bq_harbor_town | monhero_plaza+海の色・海霧・かもめ |
| 桟橋 | bq_harbor_pier | monhero_plaza_evening+夕方の海の色・かもめ |
| 図書館 | bq_harbor_library | xmas_study(窓の外の雪の夜だけを昼の海に置き換え) |
| 宿の夜の部屋 | bq_harbor_inn_night | bq_room を夜に+窓からさしこむ灯台の光 |
| 防波堤の明け方 | bq_harbor_breakwater_dawn | bq_great_rock+明け方の色・低い霧 |
| 海底通路 | bq_harbor_undersea_passage | bq_whisper_cave を水の色に+光の筋・泡 |
| 海底の広間 | bq_harbor_undersea_hall | dark_void+グジラの絵(zilla)の影・光の筋・泡 |

- 地図の地(第2章)= bq_harbor_town の小さい版(720px)。修行の場4か所 = 防波堤の明け方・桟橋・灯台(夜)・海底通路の小さい版(240px)。第1章と同じ大きさ
- 台本に背景の行が無いが場所が替わる所は、場面(宿屋・寄り道・ボスの前)の頭と、場面の文の頭の字(`BEAT_QUEST_STORY_LINE_BG`)で背景を替える(台本の文は変えない)
- 顔: あつの父 = 黒羽の顔(kuroba_face)、漁師 = 事件簿の祖父の顔(grandfather_face)、ミーア = マスモンのミーア(台本の決め)。※黒羽は第1章の大会の主催でも出る
- 曲「海の旋律」(第10話の歌が戻る行)= 今ある曲「風がそよぐ場所」(kaze_ga_soyogu)
- メモリ: お話の画面は1場面に背景1枚(第1章と同じ 1080×1080・ほどいて約4.7MB)、地図・修行の場も第1章と同じ大きさの小さい版なので、第1章と比べて同時に持つ絵は増えない。新しい音源のファイルは足していない

山場の敵(名前は台本の仮の名前。種族は水の子と第2章の敵から台本の姿に合わせた仮置き):
1 波止のつぶ=ウンディーネ / 2 巻き潮の番人=アーク / 3 帆綱の力持ち=ライガー / 4 しおりさらい=オボロゲソウ /
5 網目の踊り手=メルホイップ / 6 綱鳴りの番人=スネグーラチカ / 7 窓辺の弦守り=ハープの付喪神 / 8 引き波の門番=ヤオビクニ /
9 封じ糸の団員=黒い楽団の団員 / 10 グジラ=グジラ(今ある絵 zilla・敵だけ・技5つを足した)

## 台本から直した所(2つ・意味は変えていない)

- 第4話の寄り道「受付に「返却がおくれている本」の**札**」→「**貼り紙**」(画面の文に「札」を使わない決まり・`fuda-word-check.js`)
- 第5話の山場の名前「網目の踊り**子**」→ゲームの中の名前は「網目の踊り**手**」(モンスターを「子」と呼ばない決まり・`monster-ko-check.js`。台本の見出しはそのまま)

## 名前の記号(社長 12/13)

場面の文(帯)の `{name}` がそのまま出ていたのを、プレイヤーの名前に置き換えるようにした(60-app.jsx の storyFxText・どのお話も)。
`tools/mode/beat-quest-story-browser-check.js`(第1章・`BQ_CH=2` で第2章)が、全話の全行で画面に `{name}` などの記号が残っていないかを見る。
