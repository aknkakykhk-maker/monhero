# HANDOFF: 武器の熟練の組み込み(ジュクレンくん6 → 次の会話・区切り5から)

読む順: `CLAUDE.md` → この1枚。前のメモ([1](beat-quest-jukuren-kumi-2027-01-02.md)・[2](beat-quest-jukuren-kumikomi-2027-01-01.md))は、要る所だけ。

## 目的と枝

ビートクエストの武器の熟練(24種類 × 30個)を本体へ入れる。公開の印 `BEAT_QUEST_JUKUREN_ON` は切のまま。PR は全部そろってから1回・**窓口の合図まで作らない**。枝 `claude/bq-jukuren-kumi-0102`(push 済み・PR なし)。土台の第3章は #11407。main に入ったら main を取り込む(2027-01-02 の夜は、まだ入っていなかった)。

## 決まった事

- 社長 r1226-853「敵は強くしなくていいよ」→ 敵には足さない。第1章でも味方の分は効く
- 上がる早さは Lv.30 まで約117周(r1226-833。窓口が確かめた)。今の式のまま
- 4枠に別々の種類 → 全部の枠で効かせる。同じ種類が2体 → 敵に付く物のダメージと、受けるダメージの軽さは大きい方1つだけ(自分や仲間に付く物は、それぞれ効く)
- 窓口が画面の形を見て OK(2027-01-02)。結果の画面の足もとと尻尾は直した(写真 8・9)。体の芯を真ん中に置く共通の仕組み(枝 `claude/bq-kisekae-all-0102`)が main に入ったら、`BeatQuestJukurenResult` の `.field .bd` をそれに替える
- 技の名前117(体験版39組 × ランク1〜3)は案を全部作り、一覧で窓口へ。社長が見るまで仮
- 覚える技の動きを新しくするのはランク5だけ・でかい物はランク4と5だけ / たまる物の印は、戦いの画面を狭くしない形を2案、写真で / 画面の字は短く。「札」「アビリティ」「免許」は使わない

## できた物

| 区切り | 中身 | 確かめ |
| --- | --- | --- |
| 1・2 | 保存・熟練値・表・見る画面(前のメモ) | `beat-quest-jukuren-check.js` |
| 3 戦い | `39-beat-quest-jukuren-fight.jsx`。働き24種類 `BEAT_QUEST_JUKUREN_HOOKS`・状態 `st.jk`・いつも効く分・熟練の技 `jk:<種類>:<ランク>`・育ちの条件。次の戦いへ残る物は、途中の続きと無限回廊の `team[].jc` にも持つ | 下の3つ |
| 4 試練 | `39-beat-quest-jukuren-trial.jsx`(計算)・`-trial-ui.jsx`(入口・戦いの間の数・終わり)。24種類 × Lv.30・50・100。敵の強さは隊の能力から毎回決める。書くのは `jukuren.won` だけ | 写真 [6](../beat-quest-jukuren-kumi-2027-01-02/6-shiren-tate-320.jpg)・[7](../beat-quest-jukuren-kumi-2027-01-02/7-shiren-yoko.jpg) |

道具(`tools/mode/`):

- `beat-quest-jukuren-same.js --base 9d54442db --seeds 18` … 印が切の時、前の版と1手ずつ比べる。1,368回・29,682手で違い0
- `beat-quest-jukuren-fight-check.js` … 働きと試練の検査16件
- `beat-quest-jukuren-power.js` … 強さ。`--kinds` は1体だけ、`--team` は隊ぜんぶ
- `beat-quest-jukuren-shiren.js` … 試練に勝てる割合
- `beat-quest-jukuren-shots.js --only shiren30,shirenB30,shirenF30,shirenW30,shirenL30` … 試練の写真(後ろの数は Lv.)

強さ(計算の遊び手。人が遊んだ数ではない): 3体とも4種類を全部育てた隊は Lv.25 で約1.2倍・35 で1.34倍・50 で1.6倍・100 で2.1倍。1枠目だけ働かせると 1.12・1.2・1.26倍。**窓口の返事待ち**(全部の枠のままでよいか)。返事が無ければ全部の枠のまま。

試練で自分が決めた事(窓口へ知らせた): 数に入るのは成績60・70・75%以上の番だけ / 試練の間だけ、その節目の特性を使える(大槌の「一回休み」などが無いと数えられないため) / 鈴の「灯」は、仲間の1体が持つ / 1人で挑める種類と、仲間が要る種類がある

## 次の1手: 区切り5(技と名前)

1. 名前の案117。`BEAT_QUEST_JUKUREN_NAMES`(`39-beat-quest-jukuren.jsx`)に `{ 種族: { 種類: [ランク1〜5] } }`。39組は `BEAT_QUEST_ARM_CAN` の Mocchi・Tiger・Suezo。いまある技(`BEAT_QUEST_ARM_TRIAL`・`BEAT_QUEST_ARM_OWN`・EX・合体技)とかぶらない事を機械で見る。一覧は窓口へ
2. 技セットの画面 `BeatQuestArmTechSheet`(`39-beat-quest-battle.jsx` の `beatQuestArmTechSet` の近く)に、熟練の技を足す。今は戦いの計算だけが読む(`party.techs` に id があれば使える)。見本は `docs/progress/beat-quest-jukuren-2027-01-01/3-waza-set-*.jpg`。選べる技は `beatQuestJukurenMoves(j, key, sp, forms)`
3. 覚えた時に、その場で技セットへ入れるボタン(`BeatQuestJukurenUp`)
4. `/^wa:/` で武器の技を見分けている絵と音の所に `jk:` を足す: `-wield-strike.jsx:9`・`-fx-burst.jsx:19`・`-bout.jsx` の `aura`・`-battle.jsx` の技セット・`BEAT_QUEST_WIELD.of`(その種類の武器を持たせる)
5. 追い打ちの数は `log[].jk = [{ k, v }]` に入っているが、**まだ画面に出していない**

区切り6: たまる物の印を2案、写真で。数は `st.jk[].S`(刀 `ki`・大砲 `za` など。名前は各働きの頭の注)。

## 罠

- 戦いの働きの中で、渡した状態を書き換えてよいのは `beatQuestTurnApply` の中だけ(先頭で複製している)
- 体験版の印は `BEAT_QUEST_TRIAL`。試練は `BEAT_QUEST_SHIREN`・`beatQuestShiren*`
- 敵には足さない決まりの検査が `JUKUREN_FOE` という字を見ている。名前に使わない
- `BEAT_QUEST_STORE.update` を呼ぶ所を増やしたら、`beat-quest-commit-check.js` の `CALLS` に足す
- ビルドは約1分、`run-checks.js --changed` は15分で終わり切らない。**検査を回している間にビルドすると、関係のない赤が出る**(今夜の赤5本は、回し直して全部通った)
- 印が切なので、更新履歴とヘルプは書かない
