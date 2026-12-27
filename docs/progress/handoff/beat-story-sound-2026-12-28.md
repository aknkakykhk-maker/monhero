# ビートクエストの音 引き継ぎメモ(ネイロくん3・2026-12-28)

> 続きは [`beat-story-sound-2026-12-28b.md`](beat-story-sound-2026-12-28b.md)(こちらが新しい)

枝 `claude/neiro-bq-story-bgm`・PR **#11219**(公開の印は切のまま)。頼まれた直しは全部入れた。測った数字と作りは `docs/progress/beat-quest-story-sound-2026-12-27/README.md` の「組み込んだ形」。

## 残り
1. CI が緑になるのを待つ → ミハリくん57(session_0113GBaCNqVhb4ke3rcbqbip)の返事 → マージ係 session_0113GBaEzqzjkcWnz7gTdYCx へ
2. 社長の返事待ち(窓口が聞く): 最初の設定の動画 `saisho-settei.mp4` の、環境音の大きさと、戻った曲・技の当たる音も大きくするか。#11219 の公開はこの返事の後
3. #11219 の次の PR: ビートクエスト専用の音量(r1226-337)。最初は「ゲームの設定に合わせる」・切り替えると専用。開く場所は、ビートクエストの中と、ゲームの設定の「コンテンツごとの音量」の2つ(値は同じ)。部品は事件簿の物を共通にする。新しい保存キー。先に見本の写真(縦390・320・横844)を窓口へ
4. ムーの曲は「ボステーマ」のまま(第12章の時に、窓口が「MŪ：偽りの凱歌」の意味だったかを聞く)

## 新しい第1話(#11226)と両方入れる時の、ぶつかりの解き方
手元で重ねて、場面と曲がずれない事・10話の見張りが緑な事・動画の道具で最後まで進む事を確かめた(その後の #11226 の直しは見ていない)。
- `data/assistants.js` の `beatQuestStoryLines` の終わり: 立ち絵 `beatQuestStandFill` → 出し分け `beatQuestStarterApply(rows, cast)` → 音 `beatQuestStorySoundOn(no, which, その結果, ep, ch)` の順に全部通す
- `60-app.jsx` の `bq0MemoryRoute` のまわり: 音の枝の方を残す(end1・end2・read も拾う)
- `80-screen-rhythm-quest.jsx`: 武器を受け取る場面は #11226 の `giftFirst` の形を残し、前の行から引き継ぐ物に `bgm` と同じ書き方で `bq0Amb` を足す / `beatQuestStoryBegin` の頭は両方残す / 相棒を選んだ直後は `early()` の後に「後半のお話」
- `beat-quest-arm-gift-check.js`: 合図の1行の、場面の名前の決まりは #11226 の形(`[a-z0-9|]`・4つの名前)、数は 2 以上、その下の「お話の音」の行と「品名(r1226-295)」の塊は残す
- `beat-quest-prologue-check.js` の最後の無音の行は、音の枝の方を残す

## ほかの人との約束
- オキバくん8(session_0113GBaDxJBF4KQfbaeGeZUa): 番の曲の先読み(N26)は main に入った。取り寄せの順はそちらが持つ。こちらは地図・お話のあいだに手下の曲だけ先に読む
- 味方を助ける武器の技・ライガーの3つの音の仕上げ(r1226-269・272)。枝 `claude/bq-help-moves-269` の `data/bout-moves/beat-quest-help.js` の `se`。急がない。`se-bq-h-`・`se-bq-k-`・`se-bt2-` などの名前の音は使わない(遅い回線で、代わりに敵を叩く音が鳴る)
- モンヒロビートの曲にする担当へ: id は `melo_first_clash`・`melo_titans_march`・`melo_fatebreaker`。公開する時に `BGM_UNRELEASED_TRACKS` から `BGM_TRACKS` へ移す
