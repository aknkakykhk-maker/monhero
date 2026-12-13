# ビートクエストの敵の曲を区切って鳴らす・効果音の解いた音に上限(2026-12-13 テンポくん)

窓口の依頼(④の続き)。公開の印は切ったまま・更新履歴とヘルプは書かない。

## 再現

- 測り: `quest-route-measure.js --device android --entry --no-dom`(`--ua` を付けるとスマホの端末名)
- **スマホの端末名では、main(#9822 のあと)ですでに区切って鳴っていた**(`lowMemoryDevice` が Android・iPhone で真 → 50 秒より長い曲は区切る)。
  前の測り(quest.md)の「戦いごとに曲を丸ごと解いて +31〜73MB」は、パソコンの端末名で測っていたため
  - 区切った曲は1本が約20秒なので、測りの手の「30秒より長い音」の口が立たなかった → 手をゲームの曲の時刻(`rhythmSongMs`)からも作るように直した
- 効果音: `playSeFileOn` → `loadBuffer` で `buffers` に入り、上限の列(`songBufferOrder`)に載らないので手放されない

## 行

- `14-audio.jsx` `startRhythmTrack` … `options.chunked` で、長さ・端末によらず区切る(`fetchSongBytes(url, 0)`)。
  無理に区切った曲の中身は `forcedSongBytes`(1曲)に置き、`longSongBytes` へは入れない(同じ曲をふつうに遊ぶ・BGM で鳴らすときまで区切らないように)
- `39-beat-quest-turn.jsx` `beatQuestTechSong` … 曲に `chunkAudio: true`。`30-rhythm-play.jsx` が `chunked` として渡す
- `14-audio.jsx` `rememberSeBuffer` … 効果音の解いた音の合計に上限 `SE_BUFFER_MAX_BYTES` 16MB(古く使った順に手放す・いちばん新しい1本は残す・鳴っている音は再生器が握るので途切れない)。`diagnose()` に `seBufferCount`・`seBufferMB`

## 前後の数字(Android 707×739@2.63・ビートクエストの遠征)

| | 前 | 後 |
| --- | --- | --- |
| 演奏に入った直後の 描画−buf(パソコンの端末名・中央値 / 最大) | 231 / 264MB | 217 / 221MB |
| 同(スマホの端末名・中央値) | 208MB | 210MB(もともと区切っていた) |
| 曲を丸ごと解く量(パソコンの端末名・戦いごと) | 31〜73MB | 0(区切りを入るたびに約28MB 解いて、演奏のあと手放す) |
| 20分(遠征3回)のあと持っている音(GC後) | 56MB(30本) | 20MB(29本) |
| 20分のあとの 描画−buf(GC後) | 202MB | 185MB |

前: `main-android.json`(quest.md の20分)・#9825 のあとの入場の測り。後: このブランチ。
