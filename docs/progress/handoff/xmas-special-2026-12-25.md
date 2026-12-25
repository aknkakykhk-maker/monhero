# 引き継ぎメモ: クリスマス特別編の演出の直し(2026-12-25・セイヤくん3 → 次の担当)

次の会話は CLAUDE.md → AGENTS.md → `ui-rules` スキル → このメモ、の順に読む。前の会話の中身は読みに行かない。

## 目的

公開中の特別編『光の輪に花が咲くまで』(全14編)の、大きさ・配置・音の粗を直す。

## 社長の言葉・決まった事

- r1223-578「クリスマス特別編もだいぶ粗が目立つね/キャラのサイズ感とか配置とか音楽のたいみんぐとか曲とか環境音とか」
- r1223-580 見た目「この形で公開する」/ r1223-581 音の土台「この音で進める」/ r1223-592 専用の音量「付ける・始めは50」/ r1223-626 第3話の練習試合の4か所「一枚絵を出す」
- 窓口の決め: 文章・筋・選択肢・報酬・しおりは変えない。いちかさん・社長・ぽっけの絵は描き直さず縮めない。結末を更新履歴・PR の題に書かない。社長に見せる・聞くのは窓口

## 済んだ事

**① 見た目・② 音の土台・専用の音量は main に入った**(#10799・まとめの #10807・main 4f45d609b)。くわしくは
[`xmas-special-stage-2026-12-25`](../xmas-special-stage-2026-12-25/README.md)・[`xmas-special-sound-2026-12-25`](../xmas-special-sound-2026-12-25/README.md)。

## 残り

| 仕事 | だれ | いま |
| --- | --- | --- |
| ③ 5場面の曲(1・2・8・9・12話) | オトアワセくん | 枝 `claude/xmas-special-songs-1225`。#10799 が入った知らせは、会話が止まっていて届かなかった。main を取り込んで PR に |
| 第7話の歌(歌入りを使うか) | 窓口 → 社長 | 返事待ち |
| 遠征の3倍を特別編にも | エンセイくん4 | 枝 `claude/expedition-reading-boost-1225`。`79-xmas-special.jsx` の頭に数行 |
| **届いた絵を入れる**(博士の表情4枚・第5話の街の背景・研究所の廊下2枚。r1223-593) | 次の担当 | 絵は main の `tools/art-sources/xmas-special-2026/received/extra-2026-12-25/`(引き継ぎ `HIKITSUGI-1・4・5.md`)。使う段落は枝 `claude/xmas-art-prompts-1225` の `docs/progress/xmas-special-art-requests-2026-12-25/PROMPTS.md`。変身したイブリースとアーク(2番・3番)は中止 |
| 実機・WebKit の確かめ | まだ | とくに夜の色替え(SVG)、横画面、音 |
| 見せ方と音のお知らせ | 窓口 | `fxBundle` で書きため中(画面に出ていない)。すぐ見せるなら印を外す |

## 触るファイル(`monster-hero/src/parts/79-xmas-special.jsx`)

- 見た目の表: `xmasStandFit`・`xmasGuestFit`・`xmasLanes`・`xmasSpots`・`xmasStagePlan`・`xmasBackdrop`(一枚絵は `xmasIchikaCgCuts`)
- 音の表: `xmasSpecialScore`(曲)・`xmasSpecialAmbient`(場所の音)・`xmasSpecialBgmTune`(曲の大きさと頭の無音。曲を足したら必ず足す)・`xmasSpecialFx`(効果音)
- 音量: `useXmasSpecialVolume`・保存 `mh_xmas_special_volume_v1`
- 鳴らす口: `14-audio.jsx` の `setBgmScene`・`setAmbientUnder`、`60-app.jsx` の `selectXmasSpecialBgm`
- 検査: `tools/xmas-special-check.js`・`tools/audio/xmas-special-sound-check.js`

## 試して駄目だった事・はまった所

- `14-audio.jsx` の音量の式を別の関数に分けると、式の文の形を見る `novel/xmas-novel-sound-map-check.js`・`assistant/event-line-bgm-check.js` が落ちる。**この2本は手元の `run-checks.js --changed` では選ばれず、CI で初めて落ちた**。`14-audio.jsx` を触ったら手で回す
- 更新履歴やヘルプを直した後もビルドし直す(忘れると `build.js --check` と `data-cache-key-check` が落ちる)
- `node tools/merge-main.js --help` は説明を出さず、そのまま取り込みを始める
- 音量の窓に絵文字を付けない(`ui-emoji-label-check.js`)
- 音量 30(初期値)では、曲と環境音のカーブが違い、そのまま重ねると環境音のほうが大きくなる。だから曲の下では `xmasSpecialUnderDb` で抑えている
- 社長に見せる物には、変えた所が全部入っているかを先に数える(第3話の一枚絵が、動画にも写真にも入っていなかった)

## 次の1手

1. 届いた絵7枚を入れる。背景は `xmasBackdrop`(第5話 81〜144・第14話の廊下は clean・第9話 211〜318 は broken)、博士は `xmasStandHakase` と出し方(今は1枚だけの前提で、声だけにした段落が `xmasOffscreenSpeaker` にある。表情が増えたら姿を出せる所を見直す)。
   絵の軽い形式への替え方は [`monster-hero/images/CLAUDE.md`](../../../monster-hero/images/CLAUDE.md)。見た目が変わるので、前後の写真を窓口へ
2. ③の曲をだれが PR にするかを窓口に聞く

前の枝 `claude/xmas-special-stage-1225`・`-sound-1225`・`-show-1225`・`-ep03-photo-1225` は中身が全部 main かこの枝に入ったので、消してよい。
