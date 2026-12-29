# ビートクエスト体験版: 公開の時にする事(2026-12-29・main 50d213730 と枝 claude/beat-tooshi2-1228 で照合)

**社長の合図が窓口から来るまで、何も動かさない。** 手順の元: [`beat-quest-trial-release-2026-12-25/README.md`](../beat-quest-trial-release-2026-12-25/README.md)

## 1. 公開の印4つ(必ず一緒に真へ)

| 印 | 場所 | 今 |
| --- | --- | --- |
| `BEAT_QUEST_RELEASE` | `src/parts/39-beat-quest.jsx` | 切 |
| `BEAT_QUEST_TRIAL_NOTICE_RELEASE` | `src/parts/10-core.jsx` | 切 |
| `BEAT_QUEST_PERK_ON`(アビリティ) | `src/parts/39-beat-quest-perk-ui.jsx` | 切 |
| `BEAT_QUEST_WIELD_RELEASE`(武器を持つ) | `src/parts/39-beat-quest-wield.jsx` | 切 |

- `BEAT_QUEST_TRIAL` は真のまま(体験版の形)
- 切のまま残す印: `BEAT_QUEST_GC_ON`・`BEAT_QUEST_AI_ON`・`BEAT_QUEST_UQ_ON`(4つに入っていない)
- 公開の道具 `kokai.py` が4つを一度に入れる。**使うのは、枝 `claude/beat-quest-kokai-1229` の新しい方**(記録のキーの名前も替える)

## 2. 試した記録を消す名簿に足りないキー

(12/29 枝 `claude/beat-quest-kokai-1229` で27個にした。公開の日の手順は [`beat-quest-kokai-junbi-2026-12-29`](../beat-quest-kokai-junbi-2026-12-29/README.md))

枝 `claude/beat-quest-tameshita-kiroku-134` の名簿(`BEAT_QUEST_TRIED_NAMES`)は24個。その後に増えたキーが入っていない。

| キー | 何 | どうする |
| --- | --- | --- |
| `mh_beat_quest_tech_rate_v1` | 技ごとの、いつもの成績 | **名簿に足す** |
| `mh_beat_quest_guide_v1` | 案内をやめた印 | **名簿に足す** |
| `mh_beat_quest_resume_v1` | 途中で閉じた話の続き | **名簿に足す**(残すと、消えた隊の続きを指す) |
| `mh_beat_quest_volume_v1` | 専用の音量 | **残す**(窓口の決め)。名前も替えない |

- 名簿は27個になる。`kokai.py` の「24個ではない」で止まる所の数と、`beat-quest-tried-drop-check.js`・枝の README の「24個」も27へ
- 今のままの枝で動かすと、上の3つは前の名前のまま使い続け、公開の後も試した時の値が残る
- 残す物(今の枝と同じ): `play_v1`・`wield_see_v1`・`rank_v1`・`preview_proto`・もう読まない前の `_v1`(`gear` `gear_book` `loadout` `mats` `party` `starter` `weapons` `wield`)・`mh_gear_common_*`・`lmf_` で始まる物
- 枝は 12/26 の main から。入れる前に最新の main を取り込む(`39-beat-quest-starter.jsx`・`help.js`・`changelog.js` が重なる)

調べ方: `src/parts` と `index.html` の `mh_beat_quest_*` を全部拾い(40個)、名簿24・足りない3・残す13 に分かれる事を確かめた。

## 3. お知らせ(`data/changelog.js` の「ビートクエスト体験版が、新しくなって戻ってきました」)

- 日時を、公開のPRを出す時の実時刻に(3日より前だと NEW が付かない)。`newsPin`(今は 2027-01-06)も、その時に決める。どちらも `kokai.py` が入れる
- ポスターの絵2枚を付ける(`kokai.py`)
- 「前の記録は消さずに残してあります」を消す(枝134に入っている。実際は消すので、残すとうそになる)
- 告知のお話の1行目「12月のある朝」を、年が明けていたら直す(`data/assistants.js`。`kokai.py` も知らせる)
- 今回直した所: 武器の表示・アビリティの場所を「ステータス」に

## 4. ヘルプ(`data/help.js` の `beat-quest`)

- 「前の記録は消さずに残してあります」を消す(同じく枝134)
- 今回直した所: 武器の表示・アビリティ・合体技・共有経験値・名前と色の場所を「ステータス」に。共有経験値は第5話から
- 公開の前に、もう一度だけ画面と読み比べる(途中で閉じた時・専用の音量・遊び方は、もう書いてある)

## 5. 検査

公開の形にしてから回す物:

- `beat-quest-release-flags-check.js`・`beat-quest-release-flip-check.js`・`beat-quest-trial-check.js`・`player-words-check.js`・`image-asset-check.js`・`beat-quest-tried-drop-check.js`(枝134)

夜だけの検査(公開のPRでは自動で回らないので、手で1回ずつ回す):

- `beat-quest-full-bag-landscape-check.js`・`beat-quest-story-browser-check.js`・`beat-quest-turn-check.js`

## 6. 人が見る物

- iPhone の実機(叩き心地・曲と音の合い方・続けて遊んだ時の重さ)。ここまでの点検は全部、手元のブラウザ
