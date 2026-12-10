# MŪ：偽りの凱歌 B案(Sheriruth 寄り)の譜面(2026-12-10・台帳 r1210-069〜080)

社長が2つの会話に同時に作らせて見比べる案のうちの **B案**。芯は Sheriruth(演出の付け方・密度の上げ方・山場の作り方)、
Grievous Lady は笑いの所の補助(「止まって少し戻って降りてくる」)だけに使った。A案の会話とは連絡を取らず、独立して作った。
**公開はしていない**(枝 `claude/mu-gaika-b-1210` にだけある)。

## 見るもの(GIF・3倍ゆっくり・幅320・音なし・ノーツ速度6・見た目「標準」・縦持ち 390×844)

難易度ごとに3本。下の帯に「曲の時刻」と「何の所か」を出している。

| 難易度 | 笑い1〜3(声だけ・ボス登場・第2形態) | 笑い4・5(死に際→死ぬ→とどめ) | 止める・動く(笑い以外) |
| --- | --- | --- | --- |
| EASY | [easy-laugh123](mu-b-easy-laugh123-slow3x.gif) | [easy-laugh45](mu-b-easy-laugh45-slow3x.gif) | [easy-stopgo](mu-b-easy-stopgo-slow3x.gif) |
| NORMAL | [normal-laugh123](mu-b-normal-laugh123-slow3x.gif) | [normal-laugh45](mu-b-normal-laugh45-slow3x.gif) | [normal-stopgo](mu-b-normal-stopgo-slow3x.gif) |
| HARD | [hard-laugh123](mu-b-hard-laugh123-slow3x.gif) | [hard-laugh45](mu-b-hard-laugh45-slow3x.gif) | [hard-stopgo](mu-b-hard-stopgo-slow3x.gif) |
| EXPERT | [expert-laugh123](mu-b-expert-laugh123-slow3x.gif) | [expert-laugh45](mu-b-expert-laugh45-slow3x.gif) | [expert-stopgo](mu-b-expert-stopgo-slow3x.gif) |
| MASTER | [master-laugh123](mu-b-master-laugh123-slow3x.gif) | [master-laugh45](mu-b-master-laugh45-slow3x.gif) | [master-stopgo](mu-b-master-stopgo-slow3x.gif) |
| HELL | [hell-laugh123](mu-b-hell-laugh123-slow3x.gif) | [hell-laugh45](mu-b-hell-laugh45-slow3x.gif) | [hell-stopgo](mu-b-hell-stopgo-slow3x.gif) |

撮り方: 演奏画面を仮想の時間で0.05秒おきに撮り(`tools/mode/rhythm-slowmo-shot.js` と同じ仕組み・自動で叩く)、1コマ0.15秒でつないだ。
区間から区間へ飛ぶので、飛んだ直後に「MISS」の字が一瞬出ることがある(撮り方のせいで、譜面とは関係ない)。

## 笑い声の場所(音源の声の山を見て決めた)

| | 笑い | 秒 | 演出(全難易度・HELL も同じ表) |
| --- | --- | --- | --- |
| 1 | 声だけ(ボスはまだ姿を見せない) | 0:00.0〜0:01.1 | **止めない**。笑いの間はノーツを置かず、2.2秒から始める |
| 2 | ボス登場 | 0:14.4〜0:17.0(続けて 0:17.6〜0:18.1 の刻み) | 止める → 笑いの「ハッ」1拍ごとにノーツがフラフラ前後に揺れる(大・小をくり返す) → 止まる → 少し奥へ戻る → 止まる → 0:17.6 の刻みに乗って降りてきて 0:18.1 の B の頭へ(Grievous Lady の「止まって少し戻って降りてくる」)。笑いの間、次のノーツは道の半ば(約48%)で待つ |
| 3 | 第2形態 | 1:16.5〜1:18.9(続けて 1:19.6〜1:20.2 の連打) | 止める → 揺れが1拍ごとにだんだん大きくなる(姿が変わる) → 1:18.9 から動き出して加速し、F の頭(1:20.2)で1.4倍。待つ位置は約50% |
| 4 | 死に際 | 1:47.1〜1:50.6 | 止める → 揺れがだんだん弱くなる → 少し奥へ沈む → 降りてきて 1:50.6 の大きな一打(ボスの最後の一撃)。待つ位置は約35% |
| 5 | 死ぬ | 1:51.7〜1:54.4(1:51.4〜1:52.0 の音の切れ目を挟んで4とほぼ連続) | 4から続けて止める。笑いの「ハッ」ごとに、止まったノーツがカクッと少しだけ前へ出る(断末魔・44%→5%)。1:54.0 からふつうの速さで 1:54.4 のとどめへ |

止めている間(笑い2〜5)はノーツを置かない(`quiet`)。笑いの間に叩くノーツは全難易度で0。

## 笑い以外の「止める・動く」(同じ形をくり返さない)

| 秒 | 何をする | 形 |
| --- | --- | --- |
| 0:28.6 | 刻みの切れ目で1回止まって動く | Sheriruth の止まり方(短く止まり、取り戻しはしない) |
| 0:50.7〜0:51.0 | 「打つ・切れる・打つ・切れる」の刻みに合わせて2回止まって動く | 同じ止まり方を2回 |
| 1:02.4〜1:03.7 | 低音が抜ける1小節でゆっくり(0.6倍)、戻る所で後半の速さ(1.1倍)へ | 止めずに遅くする |
| 1:35.7〜1:37.0 | **社長が用意した「止まって動いて止まって動いて」**。4つの打ちごとに動き、音が切れる間は止まる | 同じ止まり方を4回(0:28 は1回・0:50 は2回と、後ろほど増える) |
| 1:03 / 1:20 / 1:21 / 1:43 | ふだんの速さを 1.1 → 1.4(F の頭)→ 1.15 → 1.3 倍 | 後半ほど苦しく |
| 1:57.5 | 最後の音が消えたら、だんだん遅く(0.1倍) | — |

演出は6-3の3行(止まってから来るまで2.5拍以上・山15倍まで・叩くノーツは目で追える速さ)を守る。
一気に来る所の山は ボス登場 4.5倍・第2形態 3.4倍・死に際 2.6倍(Sheriruth・Grievous Lady の 4〜15倍の範囲の下の方)。
`rhythm-scroll-fx-check.js` は ①(早触れ0・ノーツ速度1〜12)②⑤⑧⑨ とも OK。

### 社長案「笑いがわかるようにノーツがフラフラ揺れる」

今ある演出(`back` = 少し奥へ戻ってまた来る)を1拍ずつ続けて作った。ゲーム本体に新しい仕組みは足していない。
揺れは前後(奥・手前)の揺れで、左右には揺れない(左右に揺らすには新しい仕組みが要る)。

## 難易度の案(B案のいま)

| | EASY | NORMAL | HARD | EXPERT | MASTER | HELL |
| --- | --- | --- | --- | --- | --- | --- |
| **MŪ B案** Lv. | 9 | 12 | 20 | 28 | 41 | 52 |
| ノーツ数(笑いの所を抜いたあと) | 222 | 285 | 391 | 461 | 517 | 468 |
| 毎秒(笑いの時間を除く) | 2.17 | 2.78 | 3.81 | 4.50 | 5.03 | 4.55 |
| Sheriruth Lv. | 9 | 14 | 22 | 33 | **39** | 50 |
| Sheriruth 毎秒 | 2.00 | 2.41 | 3.07 | 4.12 | 4.95 | 4.81 |
| Grievous Lady Lv. | 12 | 16 | 22 | 35 | **43** | 64 |
| Grievous Lady 毎秒 | 2.15 | 2.60 | 3.09 | 3.92 | 4.65 | 4.63 |

- MASTER は Sheriruth(39)と Grievous Lady(43)のあいだの **41**。HELL は Sheriruth の HELL(50)に近い **52**
- CHAIN SLIDE: HARD 1本(線)・EXPERT 2本(深いくの字・階段)・MASTER 4本(階段・押さえ+鎖・狭まるジグザグ・ジグザグ)・HELL 5本。どれも F(1:20〜)と最後の強い4小節(1:44)
- 比べた候補(曲の一覧の `chartIntensityByDifficulty`): EXPERT も強めにすると 9/12/20/**31**/41(EXPERT→MASTER の差が小さい・ノーツ比1.06)/ MASTER を extreme にすると 9/12/20/28/**45**(Grievous Lady を超える)

## Sheriruth から取り入れたこと(数字で確かめた)

| 見る所 | Sheriruth MASTER | Grievous Lady MASTER | MŪ B案 MASTER |
| --- | --- | --- | --- |
| 区間ごとの密度(曲の平均を1) | 前奏0.78 → 中盤0.95〜1.04 → **山1.26**(曲の72〜80%) → 息つぎ0.62 → 最後1.16 | 前奏が重い(1.31)・後ろが重い(3分割 0.92/0.83/1.25) | 前奏0.76 → 中盤0.94〜1.03 → 息つぎ0.55(笑い3) → **山1.18**(F・曲の67〜86%) |
| 4秒の最多÷平均 | 1.82 | 2.15 | 1.90 |
| 1秒以上の休み/分 | 2.8(ずっと押し続ける) | 7.5(休みが多い) | 3.1 |
| 流れの演出 | 1か所(1:22)に0.13/0.30/0.13秒の止まり3回・**取り戻しなし**・ほぼ全部が等速 | 大きな演出3か所(止まって戻って降りてくる・弾む・待つ組) | 笑いの4か所のほかは **Sheriruth の短い止まり(取り戻しなし)** を1回→2回→4回と増やし、等速が中心 |
| HELL | Lv.50・山1.87・休み3.2/分 | Lv.64・山2.16・休み7.9/分 | Lv.52・山1.91・休み3.1/分 |

- **作り**: 密度は Sheriruth のように「ずっと押し続ける中盤 → 1つの山 → 締め」。量を盛り上がりに合わせて配る(`energySpread:'strong'`)で、前奏と静かな所を軽くし、F を山にした
- **演出**: 止まるのは音が切れる所だけ・止まったあと取り戻さない(Sheriruth の決め「音楽も止まってるような所なんだから、同じスピードで落ちてくれば音楽に合う」)
- **Grievous Lady から**: ボス登場の「止まって少し戻って降りてくる」と、演出の最中にノーツを置かない(`quiet`)だけ

## 譜面の作り方(作り直すとき)

- 曲の一覧(`tools/mode/authoring/rhythm-song-registry.json`): `flowPlacement`・`chainSlide`・`chainShapes`・`chartIntensity:'mild'`・`chartIntensityByDifficulty:{NORMAL:'strong',HARD:'strong',MASTER:'strong'}`・`energySpread:'strong'`
- `node tools/mode/rhythm-chart-v3-pipeline.js --track mu_itsuwari_no_gaika --release` → `node tools/mode/rhythm-chart-level.js --write`
- HELL: `node tools/mode/rhythm-hell-mix.js --song mu_itsuwari_no_gaika --write`(variant 0 = 4候補で交差・届きにくいがいちばん少ない)。
  書いたあと「ゲームの形で数え直すと見分けにくい所1件」で止まったので、1:14.42 と 1:14.90 の空中タップ2個を地上へ下ろした(ノーツ数は同じ・見分けにくい0・押せない0)
- 生成の途中の譜面(`authoring/…-v3-fixed-expert/master.json`)に、手の仕上げで交差しない側へ移ったあとも「交差」の印が残ったタップが5個あった
  (EXPERT 0:31.4・0:57.7 / MASTER 0:35.5・0:57.7・1:48.0)。ゲームの譜面では交差していないので、印だけ外した(`rhythm-chart-v3-check.js` が OK に)
- 演出の表は `monster-hero/data/rhythm-mode.js` の `MU_ITSUWARI_NO_GAIKA_SCROLL_FX`(拍の頭 311.2ms・1拍 317.0ms から時刻を出した)

## 公開の前に残っていること(B案が選ばれたら)

- 更新履歴・助手の聞きどころ(8行)・値段(ビートP)を決めて書く
- `rhythm-chart-hand-rules-check.js` の控えへ新曲を入れる(公開のときだけ。いまはこの1件だけ NG)
- 難易度(上の表)を社長に聞いて `challengeFactor` 等を決める
