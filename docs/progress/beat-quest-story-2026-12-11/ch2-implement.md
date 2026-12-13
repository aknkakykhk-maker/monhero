# 第2章「港町ミナトーン」をゲームに入れた記録(2026-12-13・社長「台本のまま作り始める」)

台本の正本は [`ch2-script.md`](ch2-script.md)。データは `node tools/mode/beat-quest-story-build.js --ch 2 --write-data` で
`data/assistants.js` の `BEAT_QUEST_STORY_CH2` に作る(手で直さない)。公開は第1章と同じ公開の印(`BEAT_QUEST_RELEASE`)の中。

## 形

- 話の番号は章をまたいだ通し番号(第2章第1話 = 11 … 第10話 = 20)。物語の進み具合 `mh_beat_quest_story_v1` の `started`・`cleared` に番号を足すだけ(キーも形も意味も変えない)
- お話の id: 遊びの途中 `bq_ch2_ep<1〜10>_start` / `_end`、回想 `bq_ch2_ep<1〜10>`(見た印は今の `mh_rhythm_event_story_v1` に足す)
- 第1話の始まりは「OUT-章の追加」+「OUT-章の始まり」(外側)から(第1章の OUT-0 と同じ置き場所)。第10話の終わりのあとに OUT-章末
- 第2章第1話は第1章第10話の山場に勝つと開く。クエストの画面の物語の札は、いま進めている章を出す。地図の右上に章の切り替え
- 止め絵: [`ch2-shots/`](ch2-shots/)(`BQ_CH=2 SHOT_DIR=… node tools/mode/beat-quest-story-browser-check.js` と `node tools/mode/beat-quest-ch2-flow-shots.js`)

## 絵と曲(社長 12/13「仮の背景で先に入れ、絵が届いたら差し替える」)

絵はチャッピー、曲は Suno に頼んだ(頼み文 [`ch2-art-requests/PROMPTS.md`](ch2-art-requests/PROMPTS.md)・#9925)。届くまでは今ある絵の仮置き。
いったん今ある素材から合成した背景を作ったが、社長の方針変更(「画像は用意する」)で外した(合成の絵・道具は入れていない)。

**背景は場面の名前 `bq2_*` で引く**(data/breeder.js の STORY_SCENE_IMAGES)。届いたら breeder.js の名前の指す先だけを替える(台本・assistants.js は替えない)。

| 場面の名前 | 届く絵(tools/art-sources/beat-quest-ch2/received/) | 今の仮置き |
| --- | --- | --- |
| bq2_fog_bridge | bq2_bg_fog_bridge.png(岩の橋の霧) | bq_great_rock |
| bq2_lighthouse_day | bq2_bg_lighthouse_day.png(灯台 昼) | bq_watchtower |
| bq2_lighthouse_night | bq2_bg_lighthouse_night.png(灯台 夜) | bq_watchtower |
| bq2_harbor_inn | bq2_bg_harbor_inn.png(宿の前の港町) | monhero_town |
| bq2_pier | bq2_bg_pier.png(桟橋) | monhero_town |
| bq2_library | bq2_bg_library.png(図書館) | bq_town_shop |
| bq2_inn_room_night | bq2_bg_inn_room_night.png(宿の夜の部屋) | bq_inn_room |
| bq2_breakwater_dawn | bq2_bg_breakwater_dawn.png(防波堤の明け方) | monhero_plaza_evening |
| bq2_undersea_passage | bq2_bg_undersea_passage.png(海底通路) | bq_whisper_cave |
| bq2_undersea_hall | bq2_bg_undersea_hall.png(海底の広間) | dark_void |

| ゲームの所 | 届く絵 | 今の仮置き |
| --- | --- | --- |
| 第2章の地図の地(80-screen-rhythm-quest.jsx の BEAT_QUEST_MAPS の 2) | bq2_map_harbor.png | monhero_night |
| 修行の場 霧の防波堤(BEAT_QUEST_TRAIN_SPOTS の 2) | bq2_spot_breakwater.png | monhero_plaza_evening |
| 修行の場 桟橋の裏 | bq2_spot_pier_back.png | forest_morning |
| 修行の場 夜の岩場 | bq2_spot_night_reef.png | monhero_night |
| 修行の場 海底のほら穴 | bq2_spot_undersea_cave.png | bq_whisper_cave |
| 顔 あつの父(npc_inn) | bq2_face_atsu_father.png | 黒羽の顔(kuroba_face) |
| 顔 漁師(npc_net) | bq2_face_fisherman.png | 事件簿の祖父の顔(grandfather_face) |
| 曲「海の旋律」(BEAT_QUEST_STORY_BGM_HOLD の '<海の旋律・仮>') | tools/art-sources/song-audio/bq_umi_no_senritsu/ | 今ある曲「風がそよぐ場所」 |

- 地図・修行の場の絵は小さい版(地図 720px・修行の場 240px・tools/image/make-small-art.js)も作る
- 台本に背景の行が無いが場所が替わる所は、場面(宿屋・寄り道・ボスの前)の頭(`BEAT_QUEST_STORY_PART_BG`)と、場面の文の頭の字(`BEAT_QUEST_STORY_LINE_BG`)で背景を替える(台本の文は変えない)
- ミーアの顔は台本の決めどおりマスモンのミーア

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
