# 公開中の全曲の点検(読むだけ・譜面は変えていない)

作った道具: `tools/mode/rhythm-chart-audit.js`(中身は `rhythm-chart-review.js` と同じ物差し)。99曲・593譜面。
開催中のイベントの対象曲: なし(いまの本オープン記念キャンペーンは全曲が対象で、対象曲の指定が無い)

## (1) おかしい所

### 決まりに反しているもの(帯の中・モンスター4個でない・太さの飛び): 7譜面

| 曲 | 難易度 | 中身 |
| --- | --- | --- |
| MF × ICHIKA MIX | EXPERT | 帯の中 1 |
| SIX ÉTERNEL(six_eternel_beat) | EXPERT | 帯の中 1 |
| SIX ÉTERNEL(six_eternel_beat) | MASTER | 帯の中 1 |
| 綺季一閃(kiki_issen) | EXPERT | 帯の中 1 |
| 綺季一閃(eiki_boss_remix) | MASTER | 帯の中 1 |
| 戦場の疾風 | MASTER | 帯の中 1 |
| 綺季一閃 short | MASTER | 帯の中 1 |

### 押さえている帯の中のノーツ(決まりより前からある曲。2026-10-13 に「今の件数を上限にそのまま」と決めてある分): 24譜面・137個

検査(`rhythm-chart-hand-rules-check.js`)が上限を見張っている。直すなら位置だけ動かす道具(`rhythm-chart-flow-fix.js --song`)で外へ出せる(遊ぶ譜面が変わるので社長の判断)。

| 曲 | 難易度ごとの数 |
| --- | --- |
| Grievous Lady | HARD 2・EXPERT 6・MASTER 7 |
| Close To Your Heart | EXPERT 4・MASTER 2 |
| デュラハンテーマ | EXPERT 5・MASTER 4 |
| 呪われた騎士の時計仕掛け | EXPERT 6・MASTER 4 |
| 禁断のレジスタンス | EXPERT 1・MASTER 1 |
| Nothing Without You | EXPERT 10・MASTER 8 |
| Rising Hope | EXPERT 10・MASTER 5 |
| Wrath of the Thorn King | EXPERT 9・MASTER 5 |
| Monster short | EXPERT 2・MASTER 3 |
| Journey | EXPERT 15・MASTER 25 |
| only my railgun | MASTER 1 |
| ビッグブリッヂの死闘 | EXPERT 1 |
| Sheriruth | HARD 1 |

### 横持ちの親指2本で「押せない」と出る所がある譜面: 18譜面(合計 35 か所)

両手のシミュレート(公開の関門)は通っている。こちらは横持ちで親指が左右の端から伸びる前提の、より厳しい物差し。3本目の指・持ち替えで押せる所も含む。

| 曲 | 難易度 | 押せない | 時刻(先頭5つ) |
| --- | --- | ---: | --- |
| Sheriruth | HELL | 11 | 1:16.4 1:19.1 1:23.8 1:24.0 1:48.3 |
| Glass Crown | EXPERT | 5 | 1:46.3 3:01.7 3:10.7 3:11.1 3:25.8 |
| Sheriruth | MASTER | 4 | 1:48.4 1:51.0 1:51.2 2:10.7 |
| 呪われた騎士の時計仕掛け | HELL | 1 | 1:25.8 |
| 戦場の疾風 | MASTER | 1 | 2:04.6 |
| Monster | HELL | 1 | 0:11.6 |
| Monster short | HELL | 1 | 0:24.0 |
| ROSE | HELL | 1 | 2:42.4 |
| Altar of the World Tree, Beneath the White Night | HELL | 1 | 0:58.9 |
| LAMIA | MASTER | 1 | 1:25.5 |
| サウダージ | HELL | 1 | 4:07.3 |
| 天翔る翼 | EXPERT | 1 | 0:08.4 |
| Battle #5 | EXPERT | 1 | 2:28.0 |
| Battle #5 short | EXPERT | 1 | 2:23.9 |
| Kissからはじまるミステリー short | EXPERT | 1 | 2:00.2 |
| Dear Santa short | MASTER | 1 | 1:06.1 |
| winter fall short | EXPERT | 1 | 0:10.9 |
| Glass Crown short | EXPERT | 1 | 0:07.9 |

### 交差・届きにくい・跳びが、公開中の同じ難易度の帯(上位5%)より多い譜面: 30譜面

| 曲 | 難易度 | Lv. | 中身 |
| --- | --- | ---: | --- |
| Sparkling Pink Overture | NORMAL | 17 | 交差/100 0.3(帯 〜0)・届きにくい/100 4.8(帯 〜0) |
| Sheriruth | HELL | 50 | 跳びの割合 0.166(帯 〜0.137) |
| Sparkling Pink Overture | EASY | 13 | 交差/100 0.4(帯 〜0)・届きにくい/100 3.9(帯 〜0) |
| LAMIA | NORMAL | 19 | 交差/100 0.2(帯 〜0)・届きにくい/100 2.7(帯 〜0) |
| Sparkling Pink Overture | HARD | 24 | 交差/100 1.5(帯 〜0.425)・届きにくい/100 5.7(帯 〜3.725) |
| 天翔る翼 | HARD | 22 | 交差/100 1.1(帯 〜0.425)・届きにくい/100 5.9(帯 〜3.725) |
| Stay With Me(stay_with_me) | HELL | 48 | 交差/100 10.1(帯 〜9.82)・届きにくい/100 15(帯 〜13.99) |
| departure! short | NORMAL | 7 | 跳びの割合 0.136(帯 〜0.058) |
| LAMIA | EASY | 13 | 届きにくい/100 0.6(帯 〜0) |
| ヒューマノイド | EXPERT | 31 | 交差/100 7.7(帯 〜3.975)・届きにくい/100 8.3(帯 〜7.925)・跳びの割合 0.067(帯 〜0.066) |
| Dr.WILY STAGE 1(dr_wily_stage_1_okkussenman) | NORMAL | 14 | 交差/100 0.2(帯 〜0)・届きにくい/100 0.2(帯 〜0) |
| ヒューマノイド | HELL | 77 | 交差/100 16.1(帯 〜9.82)・届きにくい/100 15.8(帯 〜13.99) |
| Dr.WILY STAGE 1(dr_wily_stage_1) | HARD | 22 | 届きにくい/100 6.3(帯 〜3.725) |
| ヒューマノイド | NORMAL | 19 | 交差/100 0.3(帯 〜0) |
| Dr.WILY STAGE 1(dr_wily_stage_1_okkussenman) | HARD | 21 | 届きにくい/100 5.8(帯 〜3.725) |
| ヒューマノイド | MASTER | 50 | 交差/100 8.7(帯 〜6.825)・届きにくい/100 11.7(帯 〜9.45) |
| Dr.WILY STAGE 1(dr_wily_stage_1) | HELL | 78 | 交差/100 12.5(帯 〜9.82)・届きにくい/100 14.8(帯 〜13.99) |
| Rebellion | HELL | 48 | 跳びの割合 0.234(帯 〜0.137) |
| Rebellion short | HELL | 49 | 跳びの割合 0.234(帯 〜0.137) |
| Altar of the World Tree, Beneath the White Night short | HELL | 53 | 交差/100 11.8(帯 〜9.82) |
| Dear Santa short | HARD | 24 | 届きにくい/100 4.5(帯 〜3.725) |
| Sheriruth | EXPERT | 33 | 跳びの割合 0.141(帯 〜0.066) |
| Sheriruth | HARD | 22 | 跳びの割合 0.121(帯 〜0.074) |
| BRAND NEW SKY | EASY | 7 | 跳びの割合 0.043(帯 〜0) |
| Beyond the Same Sky | EASY | 7 | 跳びの割合 0.018(帯 〜0) |
| Battle #5 short | HELL | 48 | 交差/100 10.2(帯 〜9.82) |
| winter fall short | HARD | 13 | 跳びの割合 0.093(帯 〜0.074) |
| Stay With Me(stay_with_me) | HARD | 12 | 跳びの割合 0.086(帯 〜0.074) |
| The City Beneath the Comets | HELL | 61 | 届きにくい/100 14.2(帯 〜13.99) |
| Dr.WILY STAGE 1(dr_wily_stage_1_okkussenman) | EASY | 10 | 跳びの割合 0.009(帯 〜0) |

## (2) 表示の Lv. と実際の難しさ(体感の数字)

全593譜面の表示 Lv. に、体感の数字(毎秒・最密4秒・速さ(1000/最短ms)・交差/100・届きにくい/100・連打の割合・跳びの割合・長押しの割合・空中の割合・休みなし秒)を当てはめた式との差。ばらつき(標準偏差)は 2.69。
地上の5難易度と HELL は別々に当てはめた。「差」が大きく、数字の近い5譜面の Lv. と比べても同じ向きに4以上ずれているものだけを並べた。差=まちがいではない(社長が決めた Lv. や、数字に出ない難しさ=見分けにくさ・止まる演出などがある)。

### 表示の Lv. が、数字のわりに高い(遊ぶと「思ったより易しい」になりやすい): 17譜面

| 曲 | 難易度 | 表示Lv. | 数字からの見込み | 差 | 近い5譜面のLv.の中央 | ノーツ | 毎秒 | 最密4秒 | 最短ms | 交差 | 届きにくい |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 3y3s | HELL | 77 | 64.7 | +12.3 | 65 | 637 | 5.25 | 39 | 78 | 35 | 63 |
| ワルキューレ | MASTER | 50 | 38 | +12 | 43 | 3460 | 5.06 | 39 | 69 | 1 | 11 |
| 天翔る翼 | MASTER | 48 | 36.8 | +11.2 | 40 | 556 | 5.26 | 34 | 72 | 7 | 12 |
| ワルキューレ short | MASTER | 50 | 38.9 | +11.1 | 43 | 878 | 4.99 | 41 | 69 | 0 | 2 |
| Stay With Me short | HELL | 44 | 34.1 | +9.9 | 38 | 470 | 2.72 | 19 | 88 | 33 | 54 | 表示は社長が決めた値
| FREEDOM DiVE↓ | HELL | 73 | 64.6 | +8.4 | 61 | 782 | 5.51 | 36 | 67 | 25 | 49 |
| Beyond the Same Sky short | HELL | 63 | 55 | +8 | 50 | 712 | 4.76 | 30 | 84 | 0 | 0 |
| ワルキューレ | HELL | 61 | 53.3 | +7.7 | 51 | 2855 | 4.18 | 37 | 69 | 69 | 198 |
| Stay With Me(stay_with_me) | HELL | 48 | 40.4 | +7.6 | 44 | 829 | 3.06 | 24 | 88 | 84 | 124 | 表示は社長が決めた値
| Glass Crown short | HELL | 60 | 52.7 | +7.3 | 43 | 443 | 5.03 | 31 | 108 | 0 | 6 |
| Glass Crown | HELL | 67 | 60 | +7 | 50 | 1136 | 5.41 | 33 | 108 | 17 | 27 |
| 風がそよぐ場所 | MASTER | 18 | 11.8 | +6.2 | 10 | 193 | 2.04 | 16 | 252 | 0 | 2 |
| Sparkling Pink Overture | MASTER | 39 | 32.8 | +6.2 | 32 | 621 | 5.13 | 29 | 47 | 5 | 18 |
| Dear Santa | HELL | 62 | 55.8 | +6.2 | 55 | 963 | 4.5 | 33 | 74 | 56 | 115 |
| 戦場の疾風 | HELL | 46 | 40 | +6 | 38 | 644 | 3.39 | 30 | 107 | 8 | 10 |
| ROSE short | HELL | 49 | 43.1 | +5.9 | 41 | 434 | 3.87 | 30 | 120 | 2 | 7 |
| LAMIA | HELL | 78 | 72.5 | +5.5 | 65 | 728 | 5.3 | 43 | 75 | 54 | 76 |

### 表示の Lv. が、数字のわりに低い(遊ぶと「思ったより難しい」になりやすい): 8譜面

| 曲 | 難易度 | 表示Lv. | 数字からの見込み | 差 | 近い5譜面のLv.の中央 | ノーツ | 毎秒 | 最密4秒 | 最短ms | 交差 | 届きにくい |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 僕たちのページは晴れ模様 | HELL | 44 | 52.7 | -8.7 | 52 | 707 | 4.84 | 30 | 88 | 20 | 62 |
| Hopes and Dreams | HELL | 42 | 50.4 | -8.4 | 49 | 840 | 4.67 | 32 | 87 | 16 | 35 |
| Desert Crown | HELL | 36 | 44 | -8 | 43 | 581 | 3.87 | 33 | 150 | 0 | 3 |
| winter fall short | HELL | 41 | 48.2 | -7.2 | 46 | 398 | 3.89 | 29 | 90 | 21 | 29 |
| BRAND NEW SKY | HELL | 44 | 50.4 | -6.4 | 48 | 567 | 3.88 | 30 | 102 | 44 | 75 |
| Monster Hero -Another- | HELL | 41 | 47.3 | -6.3 | 47 | 586 | 3.88 | 29 | 87 | 33 | 51 |
| もう一つの世界へ | HELL | 43 | 48.4 | -5.4 | 51 | 887 | 4 | 32 | 80 | 30 | 50 |
| Sparkling Pink Overture | HELL | 52 | 57.4 | -5.4 | 61 | 593 | 4.89 | 28 | 47 | 26 | 51 |

### 同じ曲の難易度の段の逆転・差が無い: 4譜面

| 曲 | 中身 |
| --- | --- |
| 綺季一閃 short | EXPERT→MASTER: ノーツ数 ×1.06・最密4秒 ×0.87 |
| SAD SONG short | EXPERT→MASTER: ノーツ数 ×1.11・最密4秒 ×0.96 |
| Altar of the World Tree, Beneath the White Night short | EXPERT→MASTER: ノーツ数 ×1.16・最密4秒 ×0.96 |
| departure! short | EASY→NORMAL: ノーツ数 ×1.14・最密4秒 ×0.9 |

## (3) 曲ごとの要約(問題の大きい順)

点数 = 帯の中(新しい決まりの曲だけ)×6 + モンスター4個でない 8 + 太さの飛び×3 + 押せない×4 + 帯を超えた交差・届きにくい・跳びの超え方×5 + 段の逆転 6 + Lv. の差(並べた譜面だけ)。

| 曲 | 点数 | 中身 |
| --- | ---: | --- |
| Sparkling Pink Overture | 119 | EASY: 交差/100 0.4(帯 〜0)・届きにくい/100 3.9(帯 〜0) / NORMAL: 交差/100 0.3(帯 〜0)・届きにくい/100 4.8(帯 〜0) / HARD: 交差/100 1.5(帯 〜0.425)・届きにくい/100 5.7(帯 〜3.725) / MASTER: 表示が高い(表示 39・見込み 32.8) / HELL: 表示が低い(表示 52・見込み 57.4) |
| Sheriruth | 61.5 | HARD: 跳びの割合 0.121(帯 〜0.074) / EXPERT: 跳びの割合 0.141(帯 〜0.066) / MASTER: 押せない 4 / HELL: 押せない 11・跳びの割合 0.166(帯 〜0.137) |
| LAMIA | 44.5 | EASY: 届きにくい/100 0.6(帯 〜0) / NORMAL: 交差/100 0.2(帯 〜0)・届きにくい/100 2.7(帯 〜0) / MASTER: 押せない 1 / HELL: 表示が高い(表示 78・見込み 72.5) |
| Glass Crown | 27 | EXPERT: 押せない 5 / HELL: 表示が高い(表示 67・見込み 60) |
| 天翔る翼 | 24.9 | HARD: 交差/100 1.1(帯 〜0.425)・届きにくい/100 5.9(帯 〜3.725) / EXPERT: 押せない 1 / MASTER: 表示が高い(表示 48・見込み 36.8) |
| ワルキューレ | 19.7 | MASTER: 表示が高い(表示 50・見込み 38) / HELL: 表示が高い(表示 61・見込み 53.3) |
| 戦場の疾風 | 16 | MASTER: 帯の中 1・押せない 1 / HELL: 表示が高い(表示 46・見込み 40) |
| ヒューマノイド | 14.3 | NORMAL: 交差/100 0.3(帯 〜0) / EXPERT: 交差/100 7.7(帯 〜3.975)・届きにくい/100 8.3(帯 〜7.925)・跳びの割合 0.067(帯 〜0.066) / MASTER: 交差/100 8.7(帯 〜6.825)・届きにくい/100 11.7(帯 〜9.45) / HELL: 交差/100 16.1(帯 〜9.82)・届きにくい/100 15.8(帯 〜13.99) |
| 3y3s | 12.3 | HELL: 表示が高い(表示 77・見込み 64.7) |
| SIX ÉTERNEL(six_eternel_beat) | 12 | EXPERT: 帯の中 1 / MASTER: 帯の中 1 |
| 綺季一閃 short | 12 | MASTER: 帯の中 1・段の逆転(EXPERT→MASTER: ノーツ数 ×1.06・最密4秒 ×0.87) |
| winter fall short | 11.4 | HARD: 跳びの割合 0.093(帯 〜0.074) / EXPERT: 押せない 1 / HELL: 表示が低い(表示 41・見込み 48.2) |
| Glass Crown short | 11.3 | EXPERT: 押せない 1 / HELL: 表示が高い(表示 60・見込み 52.7) |
| ワルキューレ short | 11.1 | MASTER: 表示が高い(表示 50・見込み 38.9) |
| Stay With Me short | 9.9 | HELL: 表示が高い(表示 44・見込み 34.1) |
| 僕たちのページは晴れ模様 | 8.7 | HELL: 表示が低い(表示 44・見込み 52.7) |
| FREEDOM DiVE↓ | 8.4 | HELL: 表示が高い(表示 73・見込み 64.6) |
| Hopes and Dreams | 8.4 | HELL: 表示が低い(表示 42・見込み 50.4) |
| Stay With Me(stay_with_me) | 8.2 | HARD: 跳びの割合 0.086(帯 〜0.074) / HELL: 交差/100 10.1(帯 〜9.82)・届きにくい/100 15(帯 〜13.99)・表示が高い(表示 48・見込み 40.4) |
| Beyond the Same Sky short | 8 | HELL: 表示が高い(表示 63・見込み 55) |
| Desert Crown | 8 | HELL: 表示が低い(表示 36・見込み 44) |
| Altar of the World Tree, Beneath the White Night short | 7 | MASTER: 段の逆転(EXPERT→MASTER: ノーツ数 ×1.16・最密4秒 ×0.96) / HELL: 交差/100 11.8(帯 〜9.82) |
| Dr.WILY STAGE 1(dr_wily_stage_1_okkussenman) | 6.9 | EASY: 跳びの割合 0.009(帯 〜0) / NORMAL: 交差/100 0.2(帯 〜0)・届きにくい/100 0.2(帯 〜0) / HARD: 届きにくい/100 5.8(帯 〜3.725) |
| BRAND NEW SKY | 6.8 | EASY: 跳びの割合 0.043(帯 〜0) / HELL: 表示が低い(表示 44・見込み 50.4) |
| departure! short | 6.8 | NORMAL: 跳びの割合 0.136(帯 〜0.058)・段の逆転(EASY→NORMAL: ノーツ数 ×1.14・最密4秒 ×0.9) |
| Monster Hero -Another- | 6.3 | HELL: 表示が低い(表示 41・見込み 47.3) |
| 風がそよぐ場所 | 6.2 | MASTER: 表示が高い(表示 18・見込み 11.8) |
| Dear Santa | 6.2 | HELL: 表示が高い(表示 62・見込み 55.8) |
| MF × ICHIKA MIX | 6 | EXPERT: 帯の中 1 |
| 綺季一閃(kiki_issen) | 6 | EXPERT: 帯の中 1 |
| 綺季一閃(eiki_boss_remix) | 6 | MASTER: 帯の中 1 |
| SAD SONG short | 6 | MASTER: 段の逆転(EXPERT→MASTER: ノーツ数 ×1.11・最密4秒 ×0.96) |
| ROSE short | 5.9 | HELL: 表示が高い(表示 49・見込み 43.1) |
| もう一つの世界へ | 5.4 | HELL: 表示が低い(表示 43・見込み 48.4) |
| Dr.WILY STAGE 1(dr_wily_stage_1) | 5.2 | HARD: 届きにくい/100 6.3(帯 〜3.725) / HELL: 交差/100 12.5(帯 〜9.82)・届きにくい/100 14.8(帯 〜13.99) |
| Dear Santa short | 5 | HARD: 届きにくい/100 4.5(帯 〜3.725) / MASTER: 押せない 1 |
| Battle #5 short | 4.2 | EXPERT: 押せない 1 / HELL: 交差/100 10.2(帯 〜9.82) |
| 呪われた騎士の時計仕掛け | 4 | HELL: 押せない 1 |
| Monster | 4 | HELL: 押せない 1 |
| Monster short | 4 | HELL: 押せない 1 |
| ROSE | 4 | HELL: 押せない 1 |
| Altar of the World Tree, Beneath the White Night | 4 | HELL: 押せない 1 |
| サウダージ | 4 | HELL: 押せない 1 |
| Battle #5 | 4 | EXPERT: 押せない 1 |
| Kissからはじまるミステリー short | 4 | EXPERT: 押せない 1 |
| Rebellion | 1 | HELL: 跳びの割合 0.234(帯 〜0.137) |
| Rebellion short | 1 | HELL: 跳びの割合 0.234(帯 〜0.137) |
| Beyond the Same Sky | 0.2 | EASY: 跳びの割合 0.018(帯 〜0) |
| The City Beneath the Comets | 0.1 | HELL: 届きにくい/100 14.2(帯 〜13.99) |
| Monster Hero | 0 | 気になる所なし |
| SIX ÉTERNEL(six_eternel_remix) | 0 | 気になる所なし |
| Close To Your Heart | 0 | 気になる所なし |
| Stay With Me(pandora_boss_remix) | 0 | 気になる所なし |
| デュラハンテーマ | 0 | 気になる所なし |
| トリコ | 0 | 気になる所なし |
| 4U ～ひたすら～ | 0 | 気になる所なし |
| 禁断のレジスタンス | 0 | 気になる所なし |
| crossing field | 0 | 気になる所なし |
| Nothing Without You | 0 | 気になる所なし |
| 魔窟の旋律 | 0 | 気になる所なし |
| only my railgun | 0 | 気になる所なし |
| ビッグブリッヂの死闘 | 0 | 気になる所なし |
| Rising Hope | 0 | 気になる所なし |
| ハルカ | 0 | 気になる所なし |
| Crazy Party Night(crazy_party_night) | 0 | 気になる所なし |
| Crazy Party Night(crazy_party_night_full) | 0 | 気になる所なし |
| Emerald Rush | 0 | 気になる所なし |
| Wrath of the Thorn King | 0 | 気になる所なし |
| ANiMA | 0 | 気になる所なし |
| Journey | 0 | 気になる所なし |
| Grievous Lady | 0 | 気になる所なし |
| Against My Own Shadow | 0 | 気になる所なし |
| SAD SONG | 0 | 気になる所なし |
| Toward the Stars, Paradise or Truth short | 0 | 気になる所なし |
| BLACK SHOUT | 0 | 気になる所なし |
| light player | 0 | 気になる所なし |
| light player short | 0 | 気になる所なし |
| 月が満ちる前に | 0 | 気になる所なし |
| 月が満ちる前に short | 0 | 気になる所なし |
| Evans | 0 | 気になる所なし |
| サウダージ short | 0 | 気になる所なし |
| メガロバニア | 0 | 気になる所なし |
| MEGALOVANIA | 0 | 気になる所なし |
| departure! | 0 | 気になる所なし |
| RPG | 0 | 気になる所なし |
| RPG short | 0 | 気になる所なし |
| Midnight Studio | 0 | 気になる所なし |
| Midnight Studio short | 0 | 気になる所なし |
| Hopes and Dreams short | 0 | 気になる所なし |
| 英雄の証(eiyuu_no_akashi) | 0 | 気になる所なし |
| 英雄の証(eiyuu_no_akashi_milktea) | 0 | 気になる所なし |
| グルメレース(gourmet_race_64) | 0 | 気になる所なし |
| グルメレース(gourmet_race_dx) | 0 | 気になる所なし |
| Erfolg(erfolg) | 0 | 気になる所なし |
| Erfolg(erfolg_piano) | 0 | 気になる所なし |
| 全部必殺技でつ( `･ω･) | 0 | 気になる所なし |
| きみ待ち♡ループ | 0 | 気になる所なし |
| Kissからはじまるミステリー | 0 | 気になる所なし |
| winter fall | 0 | 気になる所なし |
