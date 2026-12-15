# ビートクエストの「体験版」の札(2026-12-15 ビート部)

社長 12/15(窓口経由)選択「入口と帯に付ける」・台帳 r1215-002。公開の印の中(本番は今のまま)。保存は触らない。
撮り方: `SHOT_DIR=<ここ> node tools/mode/beat-quest-trial-badge-shots.js`(体験版の形と、全部の章を開けた形の両方を確かめる)。

| 決めごと | どこで満たすか(止め絵) |
| --- | --- |
| モード選びの BEAT QUEST の帯に「体験版」(NEW と並べるか置き換えるかは窓口の判断・置き換え) | `flow-trial-mode-390x844.png` / `-320x568.png` 帯の左下、前の「NEW」の所が黄の「体験版」 |
| ビートクエストの入口のロゴの下に「体験版」 | `flow-trial-hub-390x844.png` / `-320x568.png` ロゴ BEATQUEST のすぐ下・「今週の最大」の上 |
| 体験版の印のあいだだけ・第2章を開けたら消える | 道具の確かめ: 全部の章を開けた形(`window.__mhBeatQuestAllChapters`)では帯は「NEW」に戻り、入口の札も無い |

作り: `80-screen-rhythm-quest.jsx` の `beatQuestTrialOn()`(`BEAT_QUEST_TRIAL_LAST_CHAPTER` で閉じた章があるあいだ真)。
