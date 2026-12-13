# 検査の一覧(棚卸し)

作り方: `node tools/checks-inventory.js`(2026-12-13)。1本ごとの表は [inventory.tsv](inventory.tsv)。

- 検査 1226本(ブラウザを使う 429本・いつも回す 396本・CI 50本)
- 1本ずつ回したときの合計 388分(秒数が分かる 970本)

## 領域ごと

| 領域 | 本数 | ブラウザ | 合計(分) | 30日で直された回数 |
| --- | ---: | ---: | ---: | ---: |
| mode | 345 | 106 | 100.7 | 358 |
| card | 126 | 64 | 90.2 | 126 |
| assistant | 105 | 50 | 38.8 | 105 |
| boot | 87 | 35 | 38.5 | 87 |
| battle | 101 | 43 | 22.6 | 102 |
| ui | 23 | 14 | 14.3 | 23 |
| monster | 29 | 8 | 13.8 | 29 |
| browser | 6 | 5 | 12.4 | 6 |
| masu | 60 | 12 | 11.5 | 60 |
| audio | 34 | 13 | 9.9 | 35 |
| root | 34 | 7 | 8.2 | 35 |
| ranking | 43 | 12 | 6.1 | 43 |
| market | 16 | 7 | 5.2 | 16 |
| image | 23 | 4 | 4.2 | 23 |
| newsong | 28 | 3 | 3.5 | 28 |
| run | 28 | 3 | 2.5 | 28 |
| friends | 9 | 3 | 1.8 | 9 |
| text | 1 | 1 | 1.8 | 1 |
| changelog | 16 | 5 | 1.6 | 16 |
| profile | 1 | 1 | 0.3 | 1 |
| playbot | 6 | 1 | 0.1 | 6 |
| team | 4 | 1 | 0.0 | 4 |
| analysis | 1 | 0 | 0.0 | 1 |
| art | 1 | 0 | 0.0 | 1 |
| hooks | 2 | 0 | 0.0 | 2 |
| masmon-battle | 8 | 0 | 0.0 | 8 |
| novel | 40 | 16 | 0.0 | 40 |
| repo | 1 | 0 | 0.0 | 1 |
| success | 48 | 15 | 0.0 | 48 |

## 重い検査(上位20本)

| 検査 | 秒 | 何を見るか |
| --- | ---: | --- |
| card/card-pvp-browser-check.js | 943.8 | MFバトルカードのマルチ対戦(91-card-battle-multi.jsx)を、実際のブラウザの2つのページで最後ま |
| browser/visual-compare-check.js | 720.7 | 撮り比べ: 公開の前に、主な画面を main と直した枝の両方で撮り、違いが出た画面を止めて見せる(r1119-093・ |
| card/card-ai-grow-style-check.js | 471.6 | MFバトルカード: 育つ助手の型(2026-11-08 社長「助手の相談の答えで、助手と対戦のデッキの中身が変わる。強さ |
| mode/rhythm-gpu-band-check.js | 432.4 | スライドの帯を GPU に一度だけ置いて描く描き方(作り替え B・rhythmCreateGpuSlideBand)が、 |
| mode/rhythm-multi-spectate-start-check.js | 374.4 | モンヒロビートのマルチの観戦で、ノーツが出ない・進みの棒が 0:00・判定の数が「-」・曲が待機のまま(2026-11- |
| boot/ja-wrap-beat-extra-check.js | 362.5 | モンヒロビートの画面のうち、全国ランキング・マスモンランキングの窓・HELL の鍵・ノーツ図鑑・これまでの記録の文が、言 |
| mode/rhythm-phrase-copy-check.js | 329.3 | 譜面の作り方のリビジョン(chartRevision)と、Rev.2の「フレーズの写し」を見張る。 |
| audio/rhythm-loudness-check.js | 326.6 | モンヒロビートの曲が、どれも同じ大きさで鳴るか。 |
| card/card-drag-tap-browser-check.js | 323.9 | MFバトルカード: 手札を運ぶ(ドラッグ)と、タップ・ボタンで出したときの手が食い違わないか(2026-10-27 総点 |
| mode/tactics-ex-skills-browser-check.js | 318.8 | タクティクス専用 EXスキル(STEP1: 共通基盤)を、実際のブラウザで操作して確かめる。 |
| assistant/callname-check.js | 283.7 | 会話で決まる呼び方・助手へのあだ名(2026-11-08 社長・docs/progress/assistant-peer |
| assistant/assistant-life-browser-check.js | 271 | run-checks-timeout: 900  (画面を何度も開くので、ふつうの上限では足りない。2026-11-11 |
| assistant/assistant-life-furn-browser-check.js | 245 | 助手ライフの家具(段階B・2026-11-08 社長 GIFT-PLAN.md)を、実際に開いて確かめる。公開の印 as |
| card/card-rules-check.js | 236.6 | MFバトルカードのルールの本体(src/parts/82-card-battle-core.jsx)を、ブラウザなしで動 |
| card/card-ai-deck-browser-check.js | 236 | MFバトルカード: 助手の推し・好き・素顔のデッキを AI で組む(83-card-ai-deck.jsx・2026-1 |
| card/card-qa-board-browser-check.js | 233 | MFバトルカードの通しの見回り(docs/progress/card-battle/qa/README.md)のうち、対 |
| boot/ja-wrap-beat-multi-check.js | 231.6 | モンヒロビートのマルチの画面(フリーマッチの待ち・プライベートの部屋・選曲・マスモンを呼ぶ・結果)の文が、言葉の途中で折 |
| mode/rhythm-sky-judgment-text-check.js | 224.2 | 空中の判定の文字(HELL の SKY TAP・SKY SLIDE の MARVELOUS など)が、地上の判定と同じ時 |
| monster/kyubi-orihime-browser-check.js | 210.4 | キュービ・オリヒメを、デバッグのバトルモードで勇者モンにして、実際のタクティクスプロで戦わせて確かめる。 |
| boot/ja-wrap-beat-screen-check.js | 210 | モンヒロビートの画面の文(説明・助手の吹き出し・札)が、言葉の途中で折れていないかを数える(2026-10-26)。 |

## よく直される検査(30日で5回以上)

書き方が本体の小さな変化に弱い(文字の並びをそのまま探している等)ものが多い。直すときは docs/rules/BUILD_CHECKS.md「検査を書くとき・直すときの決めごと」へ。

| 検査 | 回数 |
| --- | ---: |
| mode/beat-quest-turn-check.js | 6 |

## ソースがよく似ている組(0.75以上)

似ているだけで、見ている中身(縦画面と横画面・相手の顔ぶれ・モンスターごと)は別のことが多い。**消すのは、同じことを別の検査が確実に見ているときだけ。**

| 検査 | 似ている検査(重なり) |
| --- | --- |
| battle/auto-run-browser-check.js | mode/rhythm-background-run-check.js(0.83) |
| battle/stack-marks-overlap-browser-check.js | battle/unit-detail-browser-check.js(0.79) |
| boot/boot-art-thumbs-check.js | game-chunks-check.js(0.81) |
| boot/ja-wrap-beat-extra-check.js | boot/ja-wrap-beat-multi-check.js(0.92) |
| boot/ja-wrap-beat-result-check.js | ui/rhythm-result-landscape-check.js(0.76) |
| boot/ja-wrap-beat-tutorial-check.js | boot/ja-wrap-beat-extra-check.js(0.92) |
| card/card-big-guts-browser-check.js | card/card-choose-browser-check.js(0.79) |
| card/card-choose-browser-check.js | card/card-field-browser-check.js(0.81) |
| card/card-foe-style-browser-check.js | card/card-top-landscape-browser-check.js(0.82) |
| card/card-head-browser-check.js | card/card-choose-browser-check.js(0.78) |
| card/card-mia-spooky-check.js | card/card-pink-gujira-check.js(0.82) |
| card/card-oborogesou-check.js | card/card-pink-gujira-check.js(0.86) |
| card/card-pvp-all-decks-check.js | card/card-pvp-check.js(0.99) |
| card/card-qa-board-browser-check.js | card/card-choose-browser-check.js(0.76) |
| card/card-quick-autostart-browser-check.js | card/card-top-landscape-browser-check.js(0.79) |
| card/card-raid-browser-check.js | card/card-raid-xmas-browser-check.js(0.81) |
| card/card-raid-xmas-browser-check.js | card/card-raid-xmas-starter-browser-check.js(0.84) |
| image/art-body-center-check.js | image/art-content-box-check.js(0.84) |
| image/mia-dye-mask-check.js | image/undine-dye-mask-check.js(0.92) |
| image/mocchi-dye-mask-check.js | image/plant-dye-mask-check.js(0.81) |
| image/yaobikuni-dye-mask-check.js | image/undine-dye-mask-check.js(0.83) |
| mode/rhythm-hud-wedge-check.js | mode/rhythm-landscape-hud-check.js(0.87) |
| mode/rhythm-run-loop-check.js | mode/rhythm-run-progress-check.js(0.82) |
| mode/tactics-ex-skills-browser-check.js | mode/tactics-ex-turn-smoke-check.js(0.78) |
| monster/ghost-browser-check.js | mode/tactics-ex-turn-smoke-check.js(0.76) |
| monster/illumine-dreamy-browser-check.js | monster/kyubi-orihime-browser-check.js(0.82) |
| monster/melody-kuromy-browser-check.js | mode/tactics-ex-turn-smoke-check.js(0.77) |
| playbot/ledger-check.js | playbot/scoreboard-check.js(0.90) |
| run/quick-run-battle-band-browser-check.js | battle/auto-run-browser-check.js(0.76) |
| ui/rhythm-multi-play-guard-check.js | ui/rhythm-multi-select-fit-check.js(0.82) |
