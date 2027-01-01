# 引き継ぎ: キセカエくん5(着せ替えを全部の場面 + センターずれ)

- 枝 `claude/bq-kisekae-all-0102`。説明・測り・写真は [README.md](README.md)
- 見た目の OK は窓口から出た(仕上げ3つ。奥の1体の浮きだけ直した: `10-oku-no-1tai.jpg`)
- **PR は、窓口の合図まで送らない**(点検と順番がある)

## PR の用意(済んだ事)

- 第3章が入った main を取り込んだ。更新履歴2件・ヘルプ3か所
- 手元の検査: 取り込んだ後の b6029292 で、変更に合う507本が OK・NG 0。センターの検査も全部 OK
- 点検(ミハリ82)は b6029292 で読んでいる。その後に足したのは検査の道具だけ(下)
- 窓口から頼まれた道具の直し: `beat-quest-wear-room-check.js`・`beat-quest-bout-room-check.js` の舞台の待ち方を、40秒の時計から「進んでいるか」へ(`beat-quest-bout-wait.js`)。`--stuck` を付けると、わざと組み立てられない形になり赤になる。ページを190分の1の速さにすると、前の版は誤って赤・今の版は OK

## 合図が来たら

順番は 第3章 → 歌詞 → HOME → 7つの技 → これ

1. 最新の main を取り込む → `node tools/build.js`
2. 更新履歴2件の時刻を実時刻へ → `node tools/mode/beat-quest-center-check.js --static`・`node tools/check-syntax.js`
3. PR を1つ送り、CI を見る

## 次の仕事: 待機の動き

見本は送った(枝 `claude/bq-idle-0102`・`docs/progress/beat-quest-idle-0102/`)。**A(息だけ)か B(息と揺れ)かの返事待ち**。決まった後にする事は、その README の「決まったら」。着せ替えの PR が入った後の main へ載せ直して、別の PR にする

## 気をつける事

- 目印 `data-bq-body` は戦いの説明が使っている。姿の絵の目印は `data-bq-stand-art`
- 新しくじっと立つ場面を足したら、枠に `data-bq-room`("one"/"row"/"line"/"each"/"tier")を書き、`beat-quest-center-check.js` の表へ足す
- お話の3体の置き場は2か所で決めている(`39-beat-quest-story-stand.jsx` と、会話の窓がある時の `70-bootstrap.jsx`)。片方だけ直さない
- 検査を全部回している間は、撮影や組み立てを並べない(時間切れになる)
