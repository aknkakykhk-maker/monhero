# 引き継ぎメモ: バトル部 音量の仕組み(2026-11-30)

次の会話は、CLAUDE.md → `docs/depts/battle.md` → このメモ、の順に読んで始める。前の会話の中身は読みに行かない。

## 終わったこと(事件簿・台帳 r1126-116 追記1〜3・すべて main に入って公開済み)

| PR | 中身 |
| --- | --- |
| #8330 | 事件簿の中はゲーム全体の音量を掛けない別枠(`14-audio.jsx` の `nvBgmBase` / `nvSeBase`)。ゲーム側 0・音を切っているときは鳴らない |
| #8381 | 事件簿の音量の窓をゲームの音量設定と同じ `VolumeSlider`(つまみ・−／＋・1刻み)に |
| #8408 | 環境音の柱時計の層を「時計」の口へ(社長「ちっちっちの音量が変わらない」) |
| #8410 | 音→つまみの対応表 `docs/progress/xmas-novel-sound-map.md` と見張り `tools/novel/xmas-novel-sound-map-check.js` |
| #8418 | 目盛りの曲線(効果音・環境音・時計 = (目盛り/100)^3、曲 = ^4)・素材ごとの大きさそろえ・見張り `tools/novel/xmas-novel-se-level-check.js` |

検査を回すとき、Tone.js は cdnjs に届かない環境がある。`npm pack tone@14.8.49` で取った `package/build/Tone.js` を `TONE_JS=<パス>` で渡すと、口の実際の値まで見られる。

## 残り: 台帳 r1126-116 追記4「音量システムベースは本編採用して」(未着手)

事件簿の音量の仕組み(1刻み・聞こえ方の曲線・音→つまみの対応表・つまみに属さない音を止める検査)を、ゲーム本編の音量設定にも入れる。

- 本編の SE・BGM は、もう1刻みの `VolumeSlider` で設定している(`60-app.jsx` の音量設定・`changeSeVolume` / `changeBgmVolume`)。モンヒロビートの BGM・タップ音も1刻み(`29-rhythm-screens.jsx` の stepper)。見た目と操作はそろっている
- 違うのは曲線。本編はいま dB で直線:
  - 効果音 `_gainFromPct` = -40〜0dB(1 で -39.6dB)
  - BGM `_bgmGain` = -55〜0dB ×0.55
  - 事件簿は 3乗・4乗(1 で -120dB)。どちらも 50 はほぼ同じ大きさになるので、移しても真ん中の聞こえ方はあまり変わらない。小さい側が大きく静かになる
- 気をつける所
  - 保存キー(`mh_se_volume`・`mh_bgm_volume` など)は名前も 0〜100 の意味も変えない。曲線だけ変える(移す処理は要らない)
  - `_gainFromPct` を使う所: 効果音の口・ボタンの口(uiBus)・`videoGain`(お知らせの動画の音)。`_bgmGain`: 曲の口。どれを新しい曲線にするかを決める
  - モンヒロビートは別の決まり(BGM 音量の上限 `RHYTHM_VOLUME_MAX`・タップ音・判定のずれ)がある。触る前に `docs/spec/RHYTHM_MODE.md` の音量の節を `node tools/ctx.js doc 音量` で引き、分からなければ窓口へ
  - 事件簿の別枠(`nvBgmBase` / `nvSeBase`)は「ゲームの 100 の大きさ」を土台にしている。本編の曲線を変えても 100 は変わらないので、事件簿はそのまま
  - 検査 `tools/novel/xmas-novel-volume-check.js` の①「ゲームの効果音・BGM の目盛りが変わっていない」は、本編の曲線を変えたら新しい式に合わせて直す
  - 本編で鳴る音の対応表と見張りは、事件簿の `xmas-novel-sound-map-check.js` を手本に作る(本編の口は seBus・uiBus・bgmGain・ジングル・動画・モンヒロビートの演奏の口)
- 保存の値の聞こえ方が変わるので、gate は「要る」の見込み。ヘルプと更新履歴も直す。PR の直前に `node tools/merge-main.js`
