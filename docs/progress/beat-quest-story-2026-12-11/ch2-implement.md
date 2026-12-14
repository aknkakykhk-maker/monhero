# 第2章「港町ミナトーン」をゲームに入れた記録(2026-12-13・社長「台本のまま作り始める」)

台本の正本は [`ch2-script.md`](ch2-script.md)。データは `node tools/mode/beat-quest-story-build.js --ch 2 --write-data` で
`data/assistants.js` の `BEAT_QUEST_STORY_CH2` に作る(手で直さない)。公開は第1章と同じ公開の印(`BEAT_QUEST_RELEASE`)の中。

## 形

- 話の番号は章をまたいだ通し番号(第2章第1話 = 11 … 第10話 = 20)。物語の進み具合 `mh_beat_quest_story_v1` の `started`・`cleared` に番号を足すだけ(キーも形も意味も変えない)
- お話の id: 遊びの途中 `bq_ch2_ep<1〜10>_start` / `_end`、回想 `bq_ch2_ep<1〜10>`(見た印は今の `mh_rhythm_event_story_v1` に足す)
- 第1話の始まりは「OUT-章の追加」+「OUT-章の始まり」(外側)から(第1章の OUT-0 と同じ置き場所)。第10話の終わりのあとに OUT-章末
- 第2章第1話は第1章第10話の山場に勝つと開く。クエストの画面の物語の札は、いま進めている章を出す。地図の右上に章の切り替え
- 止め絵: [`ch2-shots/`](ch2-shots/)(`BQ_CH=2 SHOT_DIR=… node tools/mode/beat-quest-story-browser-check.js` と `node tools/mode/beat-quest-ch2-flow-shots.js`)

## 絵と曲

絵はチャッピー作(頼み文 [`ch2-art-requests/PROMPTS.md`](ch2-art-requests/PROMPTS.md)・#9925)。原本は `tools/art-sources/beat-quest-ch2/received/`(1254×1254 の PNG・変えていない)。
背景・地図・修行の場は `monster-hero/images/story-bg/bq2_*.jpg`(1080×1080 の JPEG・画質90・70〜171KB。第1章の背景と同じ形)、顔は `monster-hero/images/story-guests/bq2_face_*.png`(縮めず原本のまま)。
背景は場面の名前 `bq2_*` で引く(data/breeder.js の STORY_SCENE_IMAGES)。地図は BEAT_QUEST_MAPS の 2、修行の場は BEAT_QUEST_TRAIN_SPOTS の 2(小さい版 地図 720px・修行の場 240px)。
曲「海の旋律」は今ある曲「風がそよぐ場所」(BEAT_QUEST_STORY_BGM の sea・正式。社長 12/14「曲は新規で作らないで、ありもので雰囲気に合うやつを」。Suno の頼み文は使わない)。

- 台本に背景の行が無いが場所が替わる所は、場面(宿屋・寄り道・ボスの前)の頭(`BEAT_QUEST_STORY_PART_BG`)と、場面の文の頭の字(`BEAT_QUEST_STORY_LINE_BG`)で背景を替える(台本の文は変えない)
- ミーアの顔は台本の決めどおりマスモンのミーア
- メモリ: 背景は1場面に1枚(1080×1080・ほどいて約4.7MB)で第1章と同じ。地図・修行の場も第1章と同じ大きさの小さい版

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
