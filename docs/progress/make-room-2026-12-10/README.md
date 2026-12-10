# 新曲「MAKE ROOM」(メロソ)の作業メモ(2026-12-10・台帳 r1210-035)

## 素材

- 音源: 社長から届いた mp3(2分00秒・48kHz・約190kbps)。元のまま `tools/art-sources/song-audio/make_room/` に置いた
- 歌詞カード: 1600×1600。そのまま JPEG にして `monster-hero/images/song-lyrics/make_room-1.jpg`
- 音源の中の作者名の札(タグ)は使っていない(画面・資料とも)

## 音源

- 頭に2秒の無音を足した(最初のノーツを2秒より後にする決まり。音は0.02秒から鳴っていた)
- 元の音質のまま(48kHz・192kbps)。音量 -16.40 → **-15.07 LUFS / -1.00 dBTP**(真のピークの上限で止めた・圧縮なし)

## テンポ

- 道具の自動判定 **154.91 BPM・3拍子**(拍の頭 2147.7ms)をそのまま使った
- 音の並びは 103.27 BPM の3連(16分の3連)の刻み。154.91 の16分(96.8ms)= 103.27 の16分の3連なので、格子は同じ
- 比べた数字(打点が ±15ms に乗る割合と、でたらめに置いたときとの比): 154.91(16分) 0.488 / 1.57倍、103.27(16分) 0.295 / 1.43倍、206.55(8分) 0.304 / 1.47倍

## ジャケット

- 社長から届いた絵(`jacket.png`・1254×1254)を、大きさそのまま JPEG(quality 95)にした。元は `tools/art-sources/song-audio/make_room/jacket.png`
- 歌詞カードの背景を切り出す件は取りやめ(窓口の訂正・社長「ジャケットこれだよ」)

## 譜面と CHAIN SLIDE

- 曲の一覧に `flowPlacement:true` と `refShapes:true`(参考の型。CHAIN SLIDE の型4つを含む)を書いて作った
- 譜面を作る道具の書き出し(`rhythm-chart-v3-pipeline.js`)に、型が作った CHAIN SLIDE の節(`nodeMs`)を書く1歩を足した
  (それまでは型の CHAIN SLIDE が普通のなぞる帯として書き出されていた。refShapes を書いた曲にしか効かない)
- 型の道具(`rhythm-chart-ref-shapes.js`)が幅3の CHAIN SLIDE の点を 2.75 のような半端なレーンで作っていた。ゲームは帯の始まりが
  半レーン刻みでないと押す範囲を作れず、帯の頭が取れない(見本の撮影で自動の手が3本落とした)。半レーンへそろえるよう直した(ほかの曲には無かった)
- 共通の書き戻し(`rhythm-runtime-notes.js` の runtimeRow)が節(nodeMs)を落としていたのも直した(重なりを寄せる道具を通すと CHAIN SLIDE が普通のなぞる帯に戻っていた)
- そのあと `rhythm-chain-slide-add.js` で、残った短いなぞる帯を急な CHAIN SLIDE にした(HARD は7本すべてが対象になり多すぎるので入れない)

| 難易度 | CHAIN SLIDE | 置いた所 |
|---|---|---|
| HARD 以下 | 0 | — |
| EXPERT | 7 | 0:33〜1:04 のラップ・1:36〜1:46 のサビ |
| MASTER | 17 | 0:33〜1:09 のラップ・1:20〜1:22・1:32〜1:55 のサビ(型のくの字・端までの斜め・梯子+横フリックを含む) |
| HELL | 5 | 0:05〜1:47 |

- HELL: `rhythm-hell-mix.js` の variant 1(同じ側で高さが速く変わる0件)。休みの決まり(1秒以上の休みが1分に3回以上)を満たすため量を 0.85倍
- 見本: `chain-master-sabi.gif`(MASTER 1:31.5〜1:41.5・3倍ゆっくり・幅320・音なし)/`chain-master-stills.jpg`(1:32・1:36・1:40 の止め絵)
- 点検の止め絵: `review/`

## 難易度(社長に聞く)

いま(自動): EASY 7 / NORMAL 8 / HARD 12 / EXPERT 17 / MASTER 25 / HELL 30。ノーツ 159 / 187 / 256 / 293 / 335 / 329。
公開中113曲の中央は EASY 8 / NORMAL 9 / HARD 15 / EXPERT 23 / MASTER 30 で、いまは EXPERT・MASTER が下の4分の1に入る。

| 案 | つまみ | Lv.(E/N/H/EX/M) | ノーツ |
|---|---|---|---|
| いまのまま | 自動 | 7 / 8 / 12 / 17 / 25 | 159 / 187 / 256 / 293 / 335 |
| 中くらい | `chartIntensity:'mild'`・`challengeFactor:1.08` | 8 / 10 / 15 / 23 / 28 | 195 / 232 / 319 / 418 / 478 |
| 重め | `chartIntensity:'mild'`・`challengeFactor:1.18` | 8 / 10 / 17 / 25 / 31 | 210 / 253 / 345 / 459 / 507 |

(案の数字は `rhythm-chart-tune.js` の自動修正の前の値。Lv. は仕上げで±1ほど動く。HELL は作り直して測り直す)
