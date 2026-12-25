# 引き継ぎメモ: クリスマス特別編の曲と絵(オトアワセくん2・2026-12-25)

次の会話は、CLAUDE.md → `docs/depts/beat.md` → このメモ、の順に読んで始める。

### 目的

クリスマス特別編『光の輪に花が咲くまで』の曲と絵の仕上げ。曲5場面・絵7枚・一枚絵 g13 は本番に出た(PR #10820・版 12/25 10:54)。
残りは、第7話の歌(PR #10840)が本番に出た後の確かめだけ。

### 社長の言葉

どれも窓口から伝わった物。

- 絵7枚と g13:「この形で公開する」(r1223-660)
- 第7話の歌の本番:「Dear Santaにする」(r1223-696)
- 変身したイブリースとアークの立ち絵は作らない(r1223-645)

### 決まった事

- 第7話 122〜155 に `bgm-dear-santa-short.mp3` を 2.2秒から曲の終わり(約89秒)まで1回だけ流す。早く読み終えたら 156 で2.5秒かけて消す(窓口の決め)
- 音量50の出口の大きさ: 特別編の曲は全部 -49.3 LUFS、HOME(Dear Santa)とサクセスのメインは -43.3、サクセスの物語は -42.2。新しい5場面だけが小さいのではないので変えていない。特別編全体が約6dB 小さい事は、窓口が社長に伝える
- 博士の真顔の絵は少しほほえんで見えるので、つらい場面には使わない
- エピソードゼロ 190・199 の博士は、背後から聞こえる声なので絵を出さない

### 試して駄目だった事

- 画像の道筋を文字の組み立てで書くと、`image-asset-check.js` が「使われていない画像」と見なす。道筋はそのまま書く(`xmasArtFiles`)
- 特別編の音を測る時に外への通信を全部止めると、場所の音が鳴らない(Tone.js が読めない)。手元の Tone.js を返す
- 長い曲は次の区切りを先に予約するので、鳴っている数を数える時は、始まる時刻が先の物を除く
- 更新履歴の既読の印は、コミットの前だと1つ前の版と比べる。`changelog-id-stable-check.js --base origin/main` で見る

### 触るファイルと関数

- `monster-hero/src/parts/79-xmas-special.jsx`: 曲 `xmasSpecialScore`・曲の決め `xmasSpecialBgmTune`(3つ目が1回だけ流す決め)、博士の表情 `xmasHakaseMoods`、立つ所 `xmasSpots`、背景 `xmasBackdrop`・`xmasLab`、一枚絵 `xmasCuts`
- `monster-hero/src/parts/14-audio.jsx`: 1回だけ流す仕組み `playSceneOnce`・`onceOf`・`onceRun`
- 検査: `tools/xmas-special-check.js`・`tools/audio/xmas-special-song-once-check.js`・`tools/audio/xmas-special-sound-check.js`
- 資料: `docs/progress/xmas-special-songs-2026-12-25/README.md`・`docs/progress/xmas-special-art-2026-12-25/README.md`

### 次の1手

PR #10840(先端 f6fa4a4d7・CI 全部成功・マージ係へ渡し済み)が main に入ったかを見る(`gh api repos/aknkakykhk-maker/monhero/pulls/10840`)。
本番に出たら、本番のページの第7話 122 から歌が鳴る事・お知らせが1件のままの事を確かめて、窓口へ報告する。落ちて戻ってきたら直す。

### まだ確かめていない事

- iPhone の実機
- 耳での確かめ(作り手は聴けない)。社長に聴いてもらう所: 第1話と第9話の終わり・第2話 172〜190・第7話 122〜155・第8話 290〜303・第12話 120〜204
