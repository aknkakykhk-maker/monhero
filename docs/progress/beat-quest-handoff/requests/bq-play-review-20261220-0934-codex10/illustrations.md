# ビークエの地図に置く全身絵の対応表

main `80b0cc6e` の既存絵だけを使う案。第0章は専用の物語で、地図に戦闘のマスはない。第1・2章の20話には18種類の絵が使える。

## 山場の敵と試作で使った画像

章内の話数は画面表示、通し番号は `src/parts/80-screen-rhythm-quest.jsx` の `BEAT_QUEST_STORY_FOES` のキー。パスは `monster-hero/` からの相対指定。小画像は64px以下の枠向けの既存全身絵。

| 章・話 | 通し | 山場の敵 | 種族 | 小画像 | 地図用パス |
|---|---:|---|---|:---:|---|
| 1章1話 | 1 | 大きなハム | `Ham` | あり | `images/monster-thumbs/ham.png` |
| 1章2話 | 2 | 大きなモッチー | `Mocchi` | あり | `images/monster-thumbs/mocchi.png` |
| 1章3話 | 3 | 村はずれの手下 | `Plant` | あり | `images/monster-thumbs/plant.png` |
| 1章4話 | 4 | ピクシー | `Pixie` | あり | `images/monster-thumbs/pixie.png` |
| 1章5話 | 5 | 迷路の主スエゾー | `Suezo` | あり | `images/monster-thumbs/suezo.png` |
| 1章6話 | 6 | 記録帳どろぼう | `Spooky` | あり | `images/monster-thumbs/spooky.png` |
| 1章7話 | 7 | 太鼓の付喪神 | `BqDrum` | なし | `images/monsters/bq-tsukumo-drum.png` |
| 1章8話 | 8 | 下っぱ隊長 | `BqBandMember` | なし | `images/monsters/bq-blackband-member.png` |
| 1章9話 | 9 | 村1番の力自慢 | `Tiger` | あり | `images/monster-thumbs/tiger.png` |
| 1章10話 | 10 | ゴーレム | `Golem` | あり | `images/monster-thumbs/golem.png` |
| 2章1話 | 11 | 波止のつぶ | `Undine` | あり | `images/monster-thumbs/undine.png` |
| 2章2話 | 12 | 巻き潮の番人 | `Ark` | あり | `images/monster-thumbs/ark.png` |
| 2章3話 | 13 | 帆綱の力持ち | `Tiger` | あり | `images/monster-thumbs/tiger.png` |
| 2章4話 | 14 | しおりさらい | `Oboro` | あり | `images/monster-thumbs/oboro.png` |
| 2章5話 | 15 | 網目の踊り手 | `MelWhip` | あり | `images/monster-thumbs/melwhip.png` |
| 2章6話 | 16 | 綱鳴りの番人 | `Snegurochka` | あり | `images/monster-thumbs/snegurochka.png` |
| 2章7話 | 17 | 窓辺の弦守り | `BqHarp` | なし | `images/monsters/bq-tsukumo-harp.png` |
| 2章8話 | 18 | 引き波の門番 | `Yaobikuni` | あり | `images/monster-thumbs/yaobikuni.png` |
| 2章9話 | 19 | 封じ糸の団員 | `BqBandMember` | なし | `images/monsters/bq-blackband-member.png` |
| 2章10話 | 20 | グジラ | `Zilla` | なし | `images/monsters/zilla.png` |

## 地図に載せるとき

- 開いた話だけ、戦闘と同じ `foe.look || foe.sp` を使う。`data/images/images-ally.js` の `MONSTER_THUMBS` を優先し、該当しない5話は `beatQuestMonImg` に任せる。表のパスは照合用。実装では版付きURLを返す既存の定義を参照する。
- 1章9話と2章3話はライガー、1章8話と2章9話は楽団員の絵が共通。話数は絵の下に残し、選択中は白枠、次の話は「次 3」、クリア済みは「✓ 2」のように示す。未開放と読込失敗時は元の番号を残す。絵にタップを取らせず、読み上げでも話数と状態を伝える。
- 試作は「次」の1体だけ2.8秒周期で2px上下させた。動きの軽減時は静止。画像は縦横比を保ち、足元をそろえる。
- 10話すべて開いた場合、元絵だけと比べて小画像併用で1章は2.61→1.74 MB、2章は2.78→1.92 MB。ファイルサイズの合計で、実際の通信量はキャッシュで変わる。太鼓・楽団員・ハープは1枚約0.61〜0.89 MBなので、読み込み中も番号で出発できるようにする。

## 助手と仲間

第0章は `images/story-guests/bq0_young_mua.webp` と `images/monsters/mocchi.png` などを使った専用演出を残す。第1章以降のみゅあ・あつ・きき・ソラシド・ももすけは、`data/assistants.js` の `assistantFullBodyImage(who, expression)` で衣装・表情に合う既存絵を選ぶ。タクトなど全身絵のない話者は今の顔表示を使う。仲間の姿は選んだ相棒と加入状況に合わせ、既存の `BeatQuestBody` を使う。
