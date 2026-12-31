# 新曲「YOU SHALL RISE」(2026-12-31・ソング)

台帳 r1226-625・626。公開は 2027-01-01 0:00(日本時間)・ビートP500・作者欄はオリジナル。

## 音

- 109.97 BPM・4拍子(8分の格子への集まり 4.38倍。165・146.7・82.5 は 1.4〜1.6倍)。速さは最後まで一定
- 頭に無音を2秒足した(最初のノーツは2秒より後、の決まり)。長さ 2分28秒。元の音源は `tools/art-sources/song-audio/you_shall_rise/` にそのまま
- 音量は -14.64 LUFS・真のピーク -1.04 dBTP(ピークの上限で止めた。圧縮はしない)

## 譜面

- 新しい作り方(`chart-make-v2.js`)。曲調は `--style rock`(自動の見立ては速さだけでバラードと出たので使わない)
- 場面は手で決めた(`scenesByHand`)。歌詞カードの行の数と、分けた歌・太鼓の大きさ、サビ2回の歌い回しが30小節差でそろう事から
- `challengeFactor` 1.15・`masterDensity` 1.2・EASY〜HARD と MASTER は `extreme`・EXPERT は `strong`
- `sustainScale` の EXPERT 0.7 は、MASTER の帯の割合を EXPERT 以上にする決まりのため
- HELL は `variant` 1。山場(1:05〜1:12・2:00〜2:09)だけ片手を空中にした(`peakSky`)。縦持ち・横持ちとも押せない所は0
- SINGULARITY の型は 行進+激しい(「RISE」に足ぶみと、のぼる動き。勢いのあるラップに大きい振れ)

## 時刻で開く所

`RHYTHM_SONG_RELEASE_AT`(曲えらび・交換所・ヘルプ)・`BGM_TRACK_LISTED_FROM`(BGM の一覧)・更新履歴の `visibleFrom`。どれも 2027-01-01 0:00

## 見本

`song-select.png`(曲えらび)・`master-full.mp4`(MASTER 通し)・`hell-climax.mp4`(HELL の 1:54〜2:24)。撮るブラウザの時計だけを進めた(`rhythm-chart-sample-video.js --now`)

途中から撮った区間は、点の表示が0のままになる。撮り始めより前のノーツを全部逃した扱いでライフが0になり、そのあと点が入らないため(曲の頭からの区間では普通に増える)。
