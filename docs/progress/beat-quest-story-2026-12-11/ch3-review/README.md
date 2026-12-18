# 第3章「宝箱の島」の仕組み(絵以外)— テンポくん 2026-12-19

社長 12/19「体験版の準備と3章以降も作らないと」→ 選択「クロード側は第3章の仕組みを作る」。台本は ♪ぽっけ♪ の #10181(`ch3-script.md`)。
第3章は体験版で閉じたまま(`BEAT_QUEST_TRIAL_LAST_CHAPTER = 1`)。保存・ランキング・報酬は変えていない。

写真: [390×844](ch3-flow-390x844.jpg) / [320×568](ch3-flow-320x568.jpg) / [844×390](ch3-flow-844x390.jpg)(入口 → クエスト → 地図 → 第1話の始まり → 島の場面 → 第10話の終わり)。
撮り直し: `SHOT_DIR=<フォルダ> SHOT_W=390 SHOT_H=844 node tools/mode/beat-quest-ch3-flow-shots.js`

| 頼み | 入れた所・写真のどこ |
|---|---|
| ① 第2章の終わり → 第3章の入口・地図・話のつなぎ・解放 | 章の一覧に第3章(`beatQuestStoryChapters`)。第2章を全部クリアすると、入口の札が第3章第1話・クエストの札が「第3章 宝箱の島 0/10話」・地図に第3章のタブと第21〜30話(写真の1〜3枚目)。開く条件は第2章と同じ(前の話の山場に勝つ) |
| ② #10181 の台本を物語のデータへ | `beat-quest-story-build.js --ch 3 --write-data` で `BEAT_QUEST_STORY_CH3` を作った(第1・2章の手書きの行には触れない)。話ごとの曲の色(第21〜30話)を足した |
| ③ 絵は第2章の絵を仮に当て、仮の印 | 背景の名前 9 つを第2章の絵へ(`BEAT_QUEST_STORY_BG`)・印は `BEAT_QUEST_STORY_BG_STANDIN`。地図は港の地図の絵と第2章の並び・印は `BEAT_QUEST_MAP_STANDIN`(写真の3・5枚目) |
| ④ 敵の表(メロくん)はつなぐ所だけ | `BEAT_QUEST_STORY_FOES` に 21〜30 を足せば山場がつながる。無いあいだは「出発」で遠征が始まらず、地図の欄は「山場は準備中」 |

## 絵・敵の表が届いたらやること
- ぽっけの島の絵: `data/breeder.js` に `bq3_*` を足し、`BEAT_QUEST_STORY_BG` の第3章の右側を替えて `BEAT_QUEST_STORY_BG_STANDIN` から外す。島の地図は `BEAT_QUEST_MAPS[3].pic` と並び・`BEAT_QUEST_MAP_STANDIN` から 3 を外す
- 第10話の終わりなど、台本に背景の行が無くて場所が替わる所は、第2章と同じく `BEAT_QUEST_STORY_PART_BG` / `BEAT_QUEST_STORY_LINE_BG` に足す(今は第10話の終わりが絵なし)
- 修行の場(`BEAT_QUEST_TRAIN_SPOTS[3]` と地図の修行の点)は、手下の顔ぶれと強さが敵の表と一緒に決まるので、メロくんの表が届いてから
- 父の回想(第3章第8話「受け取りの印」)は第3章の絵が入ったら、第1・2章と同じ作りで(`../father-memories/README.md`)
