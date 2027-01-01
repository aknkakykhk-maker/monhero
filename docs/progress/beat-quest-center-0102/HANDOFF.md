# 引き継ぎ: キセカエくん5(着せ替えを全部の場面 + センターずれ)

- 枝 `claude/bq-kisekae-all-0102`。説明・測り・写真は [README.md](README.md)
- **見た目の OK 待ち(窓口)**: 仕上げ3つ(写真 `6-yoko-ookisa.jpg`〜`9-haba320.jpg`)
- **PR は、窓口の合図まで送らない**(点検と順番がある)

## PR の用意(済んだ事)

- 第3章が入った main を取り込んだ(ぶつかったのは4つのファイル。どちらの直しも残した)
- 更新履歴2件(大きい1件と「細かい直し」1件)・ヘルプ3か所
- 手元の検査: 取り込む前に、変更に合う476本が OK・NG 0。取り込んだ後は、更新履歴・文法・未定義参照・主な場面のセンターの測り

## 合図が来たら

1. 最新の main(歌詞の枝が先に入る)を取り込む → `node tools/build.js`
2. 更新履歴2件の時刻を実時刻へ → `node tools/mode/beat-quest-center-check.js --static`・`node tools/check-syntax.js`
3. PR を1つ送り、CI を見る

## 次の仕事: 待機の動き

枝 `claude/bq-idle-0102`。決まりと部品は `39-beat-quest-idle.jsx` の先頭

## 気をつける事

- 目印 `data-bq-body` は戦いの説明が使っている。姿の絵の目印は `data-bq-stand-art`
- 新しくじっと立つ場面を足したら、枠に `data-bq-room`("one"/"row"/"line"/"each"/"tier")を書き、`beat-quest-center-check.js` の表へ足す
- お話の3体の置き場は2か所で決めている(`39-beat-quest-story-stand.jsx` と、会話の窓がある時の `70-bootstrap.jsx`)。片方だけ直さない
- 検査を全部回している間は、撮影や組み立てを並べない(時間切れになる)
