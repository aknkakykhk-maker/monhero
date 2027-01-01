# 引き継ぎ: ビートクエストの技の名前(3体・28体)と、第3章(ニショウくん10 → 次の担当)

替わるわけ: 文脈が約57万トークン(目安50万)。

| 枝 | 中身 | いま |
| --- | --- | --- |
| `claude/bq-names3-0101` | 公開中の3体の武器の技の名前69か所・更新履歴つき。社長 OK(r1226-801) | PR を送った(番号は窓口とミハリ79 へ知らせた)。**CI の赤の直しは次の担当**。マージは窓口 |
| `claude/bq-names28-0101` | 28体の名前の案(社長 OK 済み r1226-787)。本体は未変更 | ゼンモンくん8 の動きの直しが main に入ってから、名前と動きの行を一緒に入れる。印は切 |
| `claude/bq-ch3-0101` | 第3章 | 第2章 #11359 が main に入ってから取り込む |

## 3体

- [まとめと写真](../beat-quest-names3-2027-01-01/README.md)。変えたのは名前だけ。更新履歴の文は窓口 OK
- 「炎撃」が雷の動きなのは、ゼンモンくん8 の次の仕事。触らない

## 28体を本体へ入れる時

- 名前28の枝の README と `beat-bq-names28-2027-01-01.md` を読む。案は `names.txt`。`beat-quest-tech-rank.js` は両方の枝にある(3体の枝のほうが新しい)
- `BEAT_QUEST_ARM_ALL` の名前だけを替える → 動きの表は `beat-quest-arm-names.js --motion --only <種族>` の行
- `beat-quest-arm-all-check.js`: 「頭3文字が重ならない」を「同じランクに似た言葉が続かない」へ替える(窓口 OK)・「9文字まで」はもとの最長まで。`beat-quest-tech-rank-check.js` は、いま3体だけ。28体も見る形へ広げる

## 第3章

- 手順は第3章の枝の `beat-bq-ch3-stack-2027-01-01.md`。第2章の先端 `1628a700` と重ねる試算では、ぶつかるのは5ファイル(更新履歴・`arm-ui`・`arm`・`battle`・`beat-quest-measure.js`)で、どれも両方の中身を残す
- `beatQuestPortStampOf`: 島の知らせ2行は残し、最後の `log.drain` は第2章の `log.drain.guts > 0` の形にする
- `beatQuestArmTech`: 第2章の「`rank` が無ければ下へ戻る」形に、島の `island` の変数を足す

- 見比べの道具(ミハリ79 作)を、第3章の枝の `tools/mode/` に置いた(照合済み・まだ回していない)。印が全部切の第1章を main と見比べる。第3章の PR の前に回す
  1. main と枝を組み立てた `monster-hero` の控えを2つ作る(浅い枝は `MH_SITE_SOURCE_DATE_EPOCH=$(git log -1 --format=%ct HEAD)` を付けてビルド。images・audio はつなぐだけでよい)
  2. `beat-quest-ch1-same.js <控え> a.json --jobs 2` を両方で → `beat-quest-ch1-same-diff.js a.json b.json`。`beat-quest-ch1-walk.js` も同じ
  3. 「違う手」が0・「枝だけに出る字」が無ければよい。`data-wield`・途中の字の少しの違いは、main をもう1回流して main でも揺れるなら無視。CSS は見ていない

## 気をつける事

- 枝を移したら先に `node tools/build.js`。更新履歴を書いた後もビルドする(忘れると検査が赤)
- `run-checks.js --changed` は約10〜30分。裏で、上限を長くして回す。回している間に中身を変えない
