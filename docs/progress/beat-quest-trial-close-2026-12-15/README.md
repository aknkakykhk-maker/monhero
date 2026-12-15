# ビートクエスト体験版は第1章で閉じる(GAPS 1・2026-12-15 ビート部)

社長 12/14「つづくで閉じる」・台帳 r1215-001。公開の印 `BEAT_QUEST_RELEASE` は偽のまま(本番の見た目は変わらない)。
撮り方: `SHOT_DIR=<ここ> node tools/mode/beat-quest-trial-close-shots.js`(第1章を全部クリアした端末・見る印あり)。390×844 / 320×568 / 844×390。

## 決めごとと止め絵の突き合わせ

| 決めごと(台帳の行) | どこで満たすか(止め絵) |
| --- | --- |
| r1215-001 第1章を全部クリアしたら地図に「第2章につづく」 | `flow-2-map-*.png` 下の札の頭の帯「第1章 クリア 第2章につづく」(地図の場所を隠さない) |
| r1215-001 入口の物語の札にも「第2章につづく」 | `flow-0-hub-*.png` 「物語 ▶」の下の字 |
| r1215-001 地図の章のタブ(第1章/第2章)を出さない | `flow-2-map-*.png` 右上にタブが無い(前は `../beat-quest-trial-gap-2026-12-15/01-map-ch2-open.png`) |
| r1215-001 第11話の出発・第2章の修行の場を出さない | `flow-2-map-*.png` 話は1〜10・修行は第1章の4か所だけ / `flow-1-quest-*.png` 物語の札は第1章 10/10話のまま |
| r1215-001 見る印の端末でも閉じる | 撮った端末は見る印あり(`mh_beat_quest_preview_proto`) |
| r1212-001 追記2「体験版は第1章ぜんぶ(10話)」 | 第1〜10話はそのまま遊べる(第10話「もう一度遊ぶ」) |

## 作り

- `39-beat-quest.jsx` に `BEAT_QUEST_TRIAL_LAST_CHAPTER = 1` と `beatQuestLastChapter()`。第2章を作り続けるときは数字を上げる(`null` で全部)
- `80-screen-rhythm-quest.jsx` の `beatQuestStoryChapterList` が遊べる章だけを返す(地図・話・修行の場・入口の札は全部ここを通る)
- 撮る道具・検査だけ `window.__mhBeatQuestAllChapters = true` で全部の章を開ける(`tools/mode/beat-quest-ch2-flow-shots.js` に足した)
- 保存は増やさない・変えない(物語の進み具合 `mh_beat_quest_story_v1` を読むだけ)
