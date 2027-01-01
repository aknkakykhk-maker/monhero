# 引き継ぎ: ビートクエスト第2章を本番へ出す(ニショウくん8)

前のメモ: [`beat-bq-ch2-ch3-2027-01-01.md`](beat-bq-ch2-ch3-2027-01-01.md)(公開の印を入れる順番・続けて押した時の音)。枝 `claude/bq-ch2-handoff-1231` → PR #11359 の枝は `claude/bq-ch2-finish-1231`

## 済んだ事

- main(45092997)を取り込んだ。両方を残した所: 武器の読み方(+20まで読む+刻印の枠 `lb`)・お話の武器の受け取り(港の受け取り+データ切り替え中は書かない)・作る画面・戦いの画面
- 立ち絵の顔と、おすすめの総合力: [`beat-quest-ch2-mood-2027-01-01`](../beat-quest-ch2-mood-2027-01-01/README.md)
- 道具は第3章の枝から、第20話までの形で持ってきた(`beat-quest-force-line*.js`・`-port-parity-check.js` など)

## 次の1手

1. 窓口: 写真を社長へ・取り込みで武器の読み方が変わったのでミハリの差分の確認・お知らせの文
2. 合図のあと、`node tools/merge-main.js` → `node tools/ctx.js ci-turn push` で #11359 へ1回だけ。**公開の印は切のまま**
3. 印は、#11359 が本番に出て、みんなの端末が新しくなった後の、別の版で入れる

## 28体の技(#11356)と重ねて足した物(ニショウくん9)

- 港でもらう武器の行 93・技372個: [`beat-quest-arm-port93-2027-01-01`](../beat-quest-arm-port93-2027-01-01/README.md)
- 表に行が無い武器は、武器の種類ごとの技へ戻る(`beatQuestArmTech`)。見張りは `beat-quest-arm-missing-row-check.js`
- 第3章で配る武器・島の専用武器・伝説の槍は、持てる組578の全部に行がある(抜け0)。第3章の枝では、島の伝説も `beatQuestArmRankTech` へ入らないように合わせる

## 第3章の枝に第2章を取り込む時

- ぶつかるのは `39-beat-quest-story-stand.jsx` と `39-beat-quest-force.jsx`。第2章の形に、第3章の分を足す
  - 顔の決め方は `beatQuestStandSaid` に1つにまとめた(第3章の `mood` の中身と同じ。`island` の条件はいらない)
  - おすすめの表 `BEAT_QUEST_FORCE_LINE` に第21〜30話を足す。譜面の段は `beatQuestDanForce`(第21話からは何も掛けない数で、そのまま動く)
  - `beat-quest-port-parity-check.js` の範囲(第30話・3つ目の章・`island: true`)は第3章の側を採る
- 台本の道具 `beat-quest-story-build.js` は `mood`・`pose` を読み書きできる。第3章もこれで書き出せる
- **あつは8つの顔の絵がある**(第3章のメモの「1種類」は誤り)。第3章のあつも表で見直す
