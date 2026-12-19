# モンヒロビート 演奏画面「星渡りの夜」の取り込み(2026-12-20)

社長 12/20 2時台「正式採用します」。コーデックス2の差分 1本(引き継ぎの枝 `chappy/beat-quest-handoff` の
`requests/monbeat-night-20261220-0201-codex2/source.patch`・コミット d2172f5a42)だけを、今の main にそのまま当てた
(対象の `data/rhythm-mode.js`・`data/rhythm-lane-svg.js` は差分の基準 c04798663f から main まで変わっておらず、手直しなし)。
過去の試作差分(stage / notes / sky / colors / facet)は重ねていない。

## 前後の写真(左 = 今・右 = 新)

Chromium・DPR 2・HELL・同じ譜面の同じ時刻で止めて撮影(コーデックス2の撮影の道具をそのまま使用)。

| 写真 | 中身 |
| --- | --- |
| [portrait.jpg](portrait.jpg) | 縦 390 |
| [landscape.jpg](landscape.jpg) | 横 844 |
| [small.jpg](small.jpg) | 幅 320 |
| [dense.jpg](dense.jpg) | 密集(MŪ：偽りの凱歌 HELL) |
| [lite.jpg](lite.jpg) | 低負荷(軽量モード ON・画質 LOW)の密集区間 |
| [transition.jpg](transition.jpg) | 地上と空中をまたぐスライド |
| [slide.jpg](slide.jpg) | 長押しとスライド |
| [chord.jpg](chord.jpg) | 地上と空中の同時押し |
| [near.jpg](near.jpg) | 空中タップ |
| [flick.jpg](flick.jpg) | スカイフリック(左右) |
| [end.jpg](end.jpg) | 上フリック |
| [hit.jpg](hit.jpg) | ヒットエフェクト |

## 判定・点が変わらないこと

- 同じ自動入力(playbot・乱数固定)で前後を流し、8場面 28時点で、判定したノーツの番号・判定・得点・コンボ・体力・
  判定の文字とコンボの表示の矩形・判定線の位置がすべて一致。判定時差の差は 0 ms。
  (天翔る翼 390/320/844・black shout・Beyond the Same Sky・同 short・Sweet trap or spicy bullet・MŪ：偽りの凱歌)
- 低負荷(軽量モード・画質 LOW)の密集区間も 4時点で一致(得点 245,567 で同じ)
- 既存の検査: `run-checks.js --changed` 459本 OK(判定規則の錠・公開譜面の錠・演奏ノーツの錠・空中フリック・座標ほか)
- マルチ: `rhythm-multi-check`・`rhythm-multi-spectate-check`・`rhythm-multi-small-frame-check`・
  `rhythm-mode-multitouch-check`・`rhythm-multi-live-board-check` OK。
  `rhythm-multi-layout-check`(モード選びの画面 26件)と `rhythm-multi-spectate-start-check`(助手を呼ぶ 2件)は
  変更前の2ファイルに戻しても同じ NG で、今回とは関係のない既存の問題

## 描画命令とコマ間隔(HELL「天翔る翼」11〜17秒・360コマ・390×844・DPR 2)

前 → 後 → 後 → 前 の順。各回ヒット 41回・得点 135,893 で一致。

| 順 | Canvas 2D 命令 | コマ間隔 中央値 | 95% | 25ms超 | 処理時間 中央値 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 前1 | 124,199 | 16.7 ms | 33.4 ms | 46 | 2.0 ms |
| 後1 | 91,213 | 16.7 ms | 33.4 ms | 59 | 1.8 ms |
| 後2 | 91,213 | 16.7 ms | 33.3 ms | 41 | 1.9 ms |
| 前2 | 124,195 | 16.7 ms | 33.3 ms | 25 | 1.9 ms |

描画命令は約 26.6% 減。コマ間隔はこの箱(仮想の画面・他の検査と同時実行)ではぶれが大きく、差は読み取れない。
iPhone 実機の速さ・タップ抜けは未確認。

## 取り込みで1か所だけ変えたこと

差分は判定の帯(`[data-rhythm-judgment-band]`・芯・端)の色を消していた。この帯は「どこからどこまでなら取れるか」を見せる表示
(2026-09-06 社長の指示)で、CI の `rhythm-judgment-band-check` が落ちたため、帯を消す CSS の2行だけを外して帯を残した。
ほかの見た目は差分のまま。直したあとの密集区間: [dense-band.jpg](dense-band.jpg)(左 = 今・右 = 新)。点と表示位置は同じ。
