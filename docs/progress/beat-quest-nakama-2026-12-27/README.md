# 第1〜3話「モンスターが仲間になる流れ」の書き直し(r1226-218・225)

**案だけ。社長が読んで OK を出すまで、データに入れない・PR を出さない。**

- 前と後の全文: [`SCRIPT.md`](SCRIPT.md)(元は `new-lines.js`。`page-gen.js` が、今の台本と並べて `SCRIPT.md` と読む1枚を作る)
- 流れ: 出会う → 力を貸してくれる → いっしょに戦う → 心が通って仲間になる → 名前と色

## 組み込みの時に守る事(ほかの会話との約束)

- 仲間の記録(`starter` の `pick`・`joined`)を書く時は変えない。物語の言葉と、名前・色の窓を出す時だけを話の終わりへ動かす(戦う数・敵の強さが変わらない)
- 名前・色の窓の前に閉じた人が、次に開いた時に続けられる事。前に付けた名前と色は、窓に入ったまま出す
- 最後に戦いへ進む時は `started()` を通る。お話が閉じるのと同時に呼ぶ(切り替えの演出)
- お話の id(`bq_ch1_ep1_pre`・`post`・`start`・`mid`・`gift`・`end`)は変えない。選ぶ行は `pre` の最後
- 第2・3話に `mid` を足すと、`boss` の行はボスの直前へ移る(`beatQuestRunScene` が今も持つ仕組み)。2戦目は宝箱の時があるので、文を2通りにする
- 音の印は `bq0Se`: 第1話 `joinBeat`・第2話 `joinGrass`・第3話 `joinClap`(音はネイロくんが付ける)。鐘・太鼓・もちまるの鈴は鳴らさない
- 横向きのボタンはハジメくんが置く。`beatQuestStoryBegin` を触る前に、ネイロくんとビークエくん137へ一声
- 見る検査: `tools/mode/` の `beat-quest-starter-check.js`・`beat-quest-fresh-start-check.js`・`beat-quest-opening-check.js`
