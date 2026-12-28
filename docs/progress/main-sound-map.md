# ゲーム本編の音 → 音量のつまみの対応表

<!-- tools/audio/main-sound-map-check.js --write で作る。手で直さない -->

2026-11-30 社長「音量システムベースは本編採用して」(台帳 r1130)。事件簿の音量の仕組み(1刻み・聞こえ方の曲線・音→つまみの対応表・つまみに属さない音を止める検査)を本編にも入れた。

## 目盛りと聞こえ方

| つまみ | 保存 | 目盛り | 大きさ | 1 | 30(既定) | 50 | 100 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 効果音 | mh_se_volume | 0〜100 の1刻み | (目盛り/100)^3 | -120.0dB | -31.4dB | -18.1dB | 0.0dB |
| BGM | mh_bgm_volume | 0〜100 の1刻み | (目盛り/100)^4 × 0.55 | -160.0dB | -41.8dB | -24.1dB | 0.0dB(×0.55) |

- 保存のキーの名前も 0〜100 の意味も変えない。小数・文字の数字は 0〜100 の整数へ丸めて読む。読めない値は最初の値(効果音 34・曲 38)
- 更新のあと最初に開いたときに一度だけ、前の曲線で合わせた値を新しい曲線で同じ大きさの目盛りへ置き換える(例: 30 → 効果音 34・BGM 33)。印 mh_volume_curve_migrated_v1・前の値の控え mh_volume_curve_prev_v1
- 事件簿の音量(mh_xmas_novel_volume_v1)は置き換えない(前の目盛りで合わせた値と見分けられない。既定 100 はどちらも同じ大きさ)
- モンヒロビートの曲(0〜200)とタップ音は、本編の音量と独立の決まり(docs/spec/RHYTHM_MODE.md「音量の独立性」)なので曲線は前のまま。判定のずれ(音の遅れの補正)にも触らない
- 事件簿の中は事件簿の音量の別枠(土台はゲームの 100 の大きさ)。100 の大きさは変わらないので事件簿の聞こえ方はそのまま

## 音 → つまみ

| つまみ | 口 | 音 | 何の音 |
| --- | --- | --- | --- |
| 効果音 | ボタンの口 uiBus | uiTap | ボタンと画面の音 11種類(モンヒロビート中も効果音の目盛りに従う) |
| 効果音 | 効果音の口 seBus | playSeFile | 音のファイルの効果音 |
| 効果音 | ボタンの口 uiBus | playSeFile(表 UI_BUS_SE の音だけ) | お知らせの音 27本。裏のバトルの音を消す画面でも鳴る・演奏中は鳴らない |
| 効果音 | 効果音の口 seBus | se.trainingDice |  |
| 効果音 | 効果音の口 seBus | se.trainingDecide |  |
| 効果音 | 効果音の口 seBus(響き reverb 経由を含む) | se.trainingGood |  |
| 効果音 | 効果音の口 seBus | se.trainingMove |  |
| 効果音 | 効果音の口 seBus(響き reverb 経由を含む) | se.trainingReward |  |
| 効果音 | 効果音の口 seBus | se.trainingBad |  |
| 効果音 | 効果音の口 seBus(響き reverb 経由を含む) | se.trainingTool |  |
| 効果音 | 効果音の口 seBus(響き reverb 経由を含む) | se.trainingGoal |  |
| 効果音 | 効果音の口 seBus(響き reverb 経由を含む) | se.trainingFail |  |
| 効果音 | 効果音の口 seBus | se.attack |  |
| 効果音 | 効果音の口 seBus(響き reverb 経由を含む) | se.special |  |
| 効果音 | 効果音の口 seBus | se.guard |  |
| 効果音 | 効果音の口 seBus | se.card |  |
| 効果音 | 効果音の口 seBus(響き reverb 経由を含む) | se.crit |  |
| 効果音 | 効果音の口 seBus(響き reverb 経由を含む) | se.zanSlash |  |
| 効果音 | 効果音の口 seBus(響き reverb 経由を含む) | se.heal |  |
| 効果音 | 効果音の口 seBus | se.xpTick |  |
| 効果音 | 効果音の口 seBus | se.tap |  |
| 効果音 | 効果音の口 seBus | se.enemyAttack |  |
| 効果音 | 効果音の口 seBus(響き reverb 経由を含む) | se.enemySpecial |  |
| 効果音 | 効果音の口 seBus(響き reverb 経由を含む) | se.enemyCharge |  |
| 効果音 | 効果音の口 seBus | se.enemyMove |  |
| 効果音 | 効果音の口 seBus(響き reverb 経由を含む) | se.join |  |
| 効果音 | 効果音の口 seBus(響き reverb 経由を含む) | se.victory |  |
| 効果音 | 効果音の口 seBus(響き reverb 経由を含む) | se.levelUp |  |
| 効果音 | 効果音の口 seBus(響き reverb 経由を含む) | se.rankFanfare |  |
| 効果音 | 効果音の口 seBus(響き reverb 経由を含む) | se.rankFanfareGrand |  |
| 効果音 | 効果音の口 seBus(響き reverb 経由を含む) | se.friendTag |  |
| 効果音 | 効果音の口 seBus(響き reverb 経由を含む) | se.fusion |  |
| BGM | 曲の口 bgmGain | playBGM・fadeToBGM・fadeOutBGM・stopBGM・previewBGM | HOME・バトルなど本編の曲・設定の試し聞き |
| BGM | 曲の口 bgmGain | playJingle | 勝利のジングル(曲の代わりに鳴る) |
| BGM | 動画の音量の節(useVideoVolume) | videoGain | お知らせ・ヘルプ・モンヒロビートの紹介の動画の音(曲線は効果音と同じ 3乗・上限 1) |
| BGM | 事件簿のEDの曲の口 filmGain | openFilmSong | 事件簿の歌つきのED(大きさは曲の口と同じ決まり。前の曲を下げる動きと混ざらないよう、口だけ分ける) |
| モンヒロビートの曲(独立) | 曲の口 rhythmGain | startRhythmTrack | モンヒロビートの演奏の曲(本編の BGM の目盛りを掛けない・0〜200) |
| モンヒロビートのタップ音(独立) | data/rhythm-mode.js の専用の出口 | タップ音 | モンヒロビートの判定のタップ音(本編の効果音の目盛りを掛けない) |
| (事件簿の表を見る) | 事件簿の口 | fgSe.nv*・nvAmbient・素材庫の音 | 事件簿の中の音は事件簿の音量(docs/progress/xmas-novel-sound-map.md)。合成の音 17 個 |
| (つまみに属さない・診断) | masterOut | playTestTone | 設定の「音が出ないとき」の確かめ音(出口が生きているかを見るため、わざとつまみを通さない) |
