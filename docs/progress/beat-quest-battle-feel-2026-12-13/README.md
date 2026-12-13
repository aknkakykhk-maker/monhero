# ビートクエストの戦いの画面・#9904 の続き(2026-12-13・ビート部 テンポくん)

公開の印は切ったまま。保存データ(mh_*)・ランキング・Supabase には触れていない。

## ① 叩くたびの玉と数字: JUST MARVELOUS をいちばん大きく

- 演奏の部品の判定の場所(30-rhythm-play.jsx)から `preciseHit`(JUST MARVELOUS か)を `beatQuestTurnOnJudge(q, judgment, preciseHit)` へ渡す
- 39-beat-quest-battle.jsx の `BEAT_QUEST_TURN_LIVE.on`:
  - 玉の大きさ GOOD 0.7 / GREAT 0.9 / EXCELLENT 1.1 / MARVELOUS 1.3 / **JUST 1.7**(色は MARVELOUS の金より白い `#fffbe6`)
  - 数字の大きさ GOOD・GREAT 0.85 / EXCELLENT 1 / MARVELOUS 1.15 / **JUST 1.5**(JUST は字も金色にして白く縁取る)
  - 前へ出る動き・ひるむ動きの幅も JUST は 1.25(MARVELOUS は 1)
- 層は増やしていない(玉6・数字4を使い回すまま。大きさは transform の scale だけ)

止め絵: `judge-390x844.jpg`・`judge-844x390.jpg`(上の段が玉・下の段が数字。左から GOOD → JUST MARVELOUS)

## ② 技を押してから約0.25秒止まる所

原因(手元の CPU プロファイル・初めての技を押した瞬間の1つの長い仕事):

| 中身 | 時間 | 場所 |
| --- | --- | --- |
| 叩く音の作り置き `RHYTHM_NOTE_SE_RUNTIME.prepare → renderBank → renderOne` | 約85ms | 演奏の部品の useEffect(D/rhythm-mode.js 3280行) |
| フリックの炎の絵 `rhythmFlickImage → toDataURL`(`enableHits → readHitFilters` の中) | 約42〜48ms | D/rhythm-mode.js 101637行 |
| 判定の文字の焼き付け・レーンの寸法取り・React の描き出し | 残り | レーンの要素が要るので先回りできない |

押した操作の更新は React がその場でまとめて流すので、useEffect の仕事も押した瞬間の1つの長い仕事に入っていた。
音と絵はどちらも全体に残る作り置き(`banks`・`rhythmFlickPlumeImages`)なので、**戦いの画面で手が空いた時に1つずつ先に作る**
(`beatQuestWarmPlay`・入りの動きのあと 0.9秒から・requestIdleCallback で1つずつ)。演奏を始めれば必ず作る物なので、メモリは増えない。
演奏の始まりは遅らせていない(押した操作の中で onPlay を呼ぶのはそのまま)。

| 押した瞬間の長い仕事(初めての技・390×844・手元) | main | この枝 |
| --- | --- | --- |
| 1回目〜 | 261 / 294 / 327 / 401 / 298 / 501 ms(平均 約350) | 195 / 155 / 232 / 205 ms(平均 約200) |
| 直後の2つ目の空き | 117〜192 ms | 41〜68 ms |

2回目以降の技は main でも 80〜110ms(作り置きが残るため)。

止め絵: `seq-390x844.jpg`・`seq-844x390.jpg`(押した直後を続けて撮った物。撮影は画面が止まっている間は撮れないので、+0ms の次の絵までの間が止まっていた長さ)

## ③ 曲が技の区間へ飛ぶ所

原因: 演奏の部品は曲を `autoStart:false` で用意し、`audio.start()` で**頭(0秒)から**鳴らしたあと `await audio.seek(atMs)` で区間へ移していた。
区切って鳴らす曲は seek の中で区間の区切りを広げるのを待つので、その間は無音になる(預かっていた前の番の曲はその瞬間にいきなり止めていた)。

直し方:
- 14-audio.jsx `startRhythmTrack`: `autoStart:false` でも `atMs` があれば、用意のときにその位置の区切りを先に広げ、`start()` でそこから鳴らす(呼び手は演奏の部品だけ)
- 30-rhythm-play.jsx: 用意のときに `quest.atMs` を渡し、鳴らしたあとの seek を外す
- 預かっていた曲は `beatQuestCarryFade(220ms)` で消してから止める(新しい区間の頭と重ねてつなぐ)

| 鳴らし始めに曲の時計が区間の頭で止まっていた長さ(25ms ごとに読む) | main | この枝 |
| --- | --- | --- |
| 390×844 | 約121ms | 約25ms(読む刻み以内) |
| 844×390 | 約137ms | 約27ms(読む刻み以内) |

## メモリ(描画 − buf・iPhone の形・`quest-route-measure.js --cycles 1 --max-turns 30`)

| | main | この枝 |
| --- | --- | --- |
| いちばん高い所 | 270MB | 270MB |
| 中央 | 224MB | 220MB |
| 終わり | 177MB | 177MB |
| ページのエラー | 0 | 0 |

## 検査

- `tools/mode/beat-quest-turn-check.js` の「ボスの曲の区間から鳴らす」を新しい形(用意のときに atMs を渡す・seek しない)に合わせ、2行足した(start() が区間から鳴らす・預かった曲を消してから止める)
