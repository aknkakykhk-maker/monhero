# 引き継ぎメモ: ビート部 マトメくん(大型アップデートのまとめ・束4)(2026-12-23 夕方)

次の会話は、CLAUDE.md → `docs/depts/beat.md` → このメモ、の順に読んで始める。前の会話の中身は読みに行かない。

相手(12/23 17時台): 窓口 session_0113GBaCCe57vnmvsZ6f3TFr / まとめ役 イッシンくん6 session_0113GBaCcehD9b18mrszKdoP /
マージ係10 session_0113GBaEwybPkRa48YMz4oZm / 検査部 ミハリくん7 session_0113GBaD58A6Q2voDbKYksJ4 / お知らせ シラセくん2・3。
**どの担当もよく替わる。届かなかったら窓口に聞く。**

## いまの状態

- **ビートの大型アップデートの残りは main に入った**(#10647・9e7ce886・12/23 17:38)。#10641・#10587・#10568・#10566・#10574 は全部マージ済み。公開の印は全部切
- **今夜〜12/24 昼の公開に入れる枝: `claude/beat-ring-20261223`**(土台は #10633 の e64ed168)。曲が始まる前の画面を円盤石の輪にする直しと、押せない・重なる・切り欠きに入る不具合の直し。PR は作らず、先端をイッシンくん6へ渡して束6に取り込んでもらう
- **12/24 20:00(リセット)の後に入れる枝: `claude/beat-flagon-fix-1223`**(14b05fd8)。社長が「明日のリセット後に」と決めた3つ(HELL の Lv. を大きく・横画面に助手のひとこと・イベントランキングの帯1行)が入っている。**明日の昼の公開には入れない。** 上の枝が main に入ったら、main を取り込むと差は3つと写真1〜3だけになる

## 目的

モンヒロビートの大型アップデート(刃・光・サビと終わり・SINGULARITY・見やすい視点と坂・初めの設定)を、大型アップデートと同じ日(12/24 昼へ早まった)に公開できる状態にする。

## 社長の言葉・決め

- r1223-042「やっぱシンギュラリティ出ても傾きと固定の設定は残しとこう」→ 見やすい視点が入でも、傾きと視点演出は設定どおり(設定を隠す作りは外した)
- r1223-043「デフォルトはかえてね 演奏の」→ 初めての人だけ「月蝕（固定）」。専用の印は無く、`RHYTHM_SINGULARITY_RELEASE` と一緒に替わる
- r1223-018 SINGULARITY の「刃」のマスモンは「B 道の奥へ置く」/ 曲名あり・黒と金の札は 12/23 に「この形で入れる」(窓口経由)
- r1223-119 曲が始まる前の画面は「円盤石の輪」(左 = r1223-053 の形)。演奏の表示「刃」の時も輪。鍵は `30-rhythm-play.jsx` の `introRing`。「刃」専用の幕は、新しいホームの印が切で「刃」だけを試す端末に残る
- 3つの直し(写真1〜3)は「明日のリセット後に」= 12/24 20:00 より後

## 公開の印(5つ・全部切)

| 印 | 場所 |
| --- | --- |
| `RHYTHM_HUD_LOOK_RELEASE`・`RHYTHM_LIGHT_RELEASE`・`RHYTHM_SCENE_LIGHT_RELEASE` | `17-release-changelog-login-missions.jsx` |
| `RHYTHM_CLEAR_VIEW_RELEASE`・`RHYTHM_SINGULARITY_RELEASE` | `tools/mode/song-files/common.txt` |

`RHYTHM_HUD_LOOK_RELEASE` を入れると、「刃」のヘルプ・設定の説明・タップ音「スパーク」「ポップ」も一緒に替わる(help.js に両方の文がある)。SINGULARITY は、先に SQL(`docs/sql/rankings/RHYTHM_SINGULARITY_DIFFICULTY_APPLY.sql`)を流す。

## 重さ(作業環境・縦・本番と交互に6回・塗りも含めた1コマの合計)

Almagest HELL 印は切 17.5→12.9ms / 印は入 17.9→17.1ms(CPU だけなら 4.8→5.1ms に増える)/ Evans HELL 印は入 22.0→17.5ms。
**iPhone は誰も測っていない。印を入れる前に、Almagest HELL を必ず見る。** 表は `docs/progress/beat/big-update-2026-12-23/README.md`(main にあるのは不具合のある版の古い数字。直した表は枝 `claude/beat-flagon-fix-1223` に入れた)。

## 試して駄目だった事・つまずいた所

- **枝を重ねて文字のぶつかりが無くても、シェーダーは壊れることがある。** `vEnd` が数1つ→3つに変わったのに、坂の枝の1行が古いまま残り、スライドの帯を GPU で描く部品が作れず、黙って重い予備の描き方に落ちた。絵はほぼ同じなので、手元の518本と撮り比べを通った。重ねた後は `rhythm-gpu-band-check.js` か、足した見張り(`rhythm-sky-over-line-check.js` の「部品が使えている」)を必ず見る
- 検査の最中にビルドしない・印を切り替えない(落ちたり、別の物を測ったりする)
- `--changed` は、帯の検査と撮り比べを CI に回す。手元の全部 OK は、全部を見た意味ではない
- 練習中の助手のように、時刻で出たり消えたりする物は、検査が通る時と落ちる時がある。場面を作って見る
- 印を入れた形を手元で見る時は、印の行を書き換えてビルドする。**終わったら必ず切に戻し、コミットに入れない**
- 結果の画面の経験値の棒は、見える所まで送ってから伸び始める(撮る道具は、棒まで送ってから待つ)

## 次の1手

1. 12/24 20:00 の後: `claude/beat-flagon-fix-1223` に main を取り込み、差が3つの直しと写真だけなのを確かめ、印は入・切の両方で検査して PR。検査は `rhythm-hell-entry-check`・`rhythm-beat-presence-check`・`rhythm-song-notice-landscape-check`・`rhythm-event-ranking-landscape-check` を必ず見る
2. 公開の後: デバッグ設定の「見やすい視点」の行(`81-debug-trials.jsx`)を消す。キー `mh_rhythm_easy_view_proto_v1` は残す。help.js の `unreleasedFlag:'rhythmHudLook'` の古い文を片付ける
