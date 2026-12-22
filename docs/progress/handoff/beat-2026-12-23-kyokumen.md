# 引き継ぎメモ: ビート部(モンヒロビート)・画面の一新(キョクメンくん)(2026-12-23)

次の会話は、CLAUDE.md → `docs/depts/beat.md` → このメモ、の順に読んで始める。前の会話の中身は読みに行かない。

## いまの状態

| 枝 | 中身 | 状態 |
| --- | --- | --- |
| `claude/beat-safe-area-20261223`(PR #10615) | 今の本番の見た目: ホーム画面に追加した iPhone で、上下の余白が2回入るのを1回に。マルチの待ち合わせのボタンを全部見える所へ | 社長の OK 待ち。台帳の番号は r1223-028(行は OK の後に窓口が書く) |
| `claude/beat-check-fixes-20261223` | 新しい見た目(公開の印は切): 総点検の4つ・マルチ・切り欠き・SINGULARITY の札の場所・ダンジョンの3場面 | 社長 OK 済み。#10583 が main に入ってから PR にする |
| `claude/beat-room-sounds-20261222` | マルチの抽選と数え下げの音。上の枝の土台 | 社長 OK 済み。上の枝と一緒に入る |
| `claude/beat-dungeon-look-20261223` | ダンジョンの見本だけの枝 | 役目は終わり(本体へ入れた)。消してよい |

まとめの PR は #10583(枝 `claude/all-screens-refresh-20261222`・イッシンくん)。

## 手で書く所

### 目的

モンヒロビートの、演奏のほかの画面(入口の下・曲選び・難易度・ランキング・部屋・結果・ビートP・オプション・ダンジョン)の見た目の一新。
終わり: 社長 OK の物が全部 main に入り(公開の印は切のまま)、印を入れる日に崩れが無い。

### 社長の言葉

- 「ボタンがしょぼい・同じ形の札が並ぶだけ・AIっぽい見た目は不可。曲のジャケットが主役。」(割り当ての時)
- 12/23 窓口経由の選択: 入口・ランクアップ・ランキングと交換所は「この形で進める」/ダンジョンは「この形で進める」・番人は「5体で決める」・まだ公開していない背景は「先に見せてよい」/SINGULARITY の札は「この形でよい」

### 決まった事

- 絵は足さない。重さは今の本番以下。曲を選んでから始まるまでの手間と時間を増やさない。点・判定・ランキング・セーブデータは変えない。印は切のまま。検査を消さない・緩めない
- 触らない所: 演奏中の舞台と表示(リッタイくん2)・ビートクエスト(シアゲくん)・入口の上の絵(トビラくん)・`42-refresh-stone.jsx` と `42-refresh-skin.jsx`(イッシンくんだけ)・音の側の表 `PLAYER_RANK_SE`(オンガクくん)
- 番人: 初級 ゴーレム/中級 デュラハン/上級 ケンタウロス/HELL ドラゴン/無限 イブリース
- ランクアップのお祝いは、カードでも同じ部品を使う(タクジョウくん2)。`refreshBeatRankUp` の形や `rbu-` の名前を変えた時は知らせる
- SINGULARITY の札はダンくんの枝 `claude/beat-singularity-20261223`。そちらが main に入ったら知らせが来る

### 試して駄目だった事

- 検査用の変数 `--mh-safe-*` だけを差し替えて切り欠きをまねる → `body` の余白が動かず、実機と違う姿になる。2回入っているのを見逃した。`tools/browser/stable-shot.js` の `setSafeArea` を使う
- 余白を「0」と決めつける → `body` の側が変わると時計に重なる。「body が取った分を引いた残り」(`--mh-body-sa-top`)にした
- 撮影台で同じ端末のまま何人分も開く → 今の main では「ほかの画面でゲームが進んでいます」の窓が出る。`storage` と `visibilitychange` の知らせを止めて開く
- 新しい部品のファイルを `src/parts/` に置いただけ → 本体に入らない。`parts.json` に1件足す
- 手元の英字は CI より細い(CI は 14% 広い)。字切れは、CI と同じ字(DejaVu・Liberation)にして手元で再現できる

### 触るファイルと関数

- `monster-hero/src/parts/42-refresh-f.jsx` … 見た目の決まり。余白は `refreshBeatSafeCss`、結果は `rfbMultiResultTall`、吹き出しは `rfbSay`、お祝いは `refreshBeatRankUp`
- `42-refresh-f-options.jsx`(オプション)・`42-refresh-f-dungeon.jsx`(ダンジョン。部屋と番人の表は `RFD_ROOMS`)
- 画面の側: `77-screen-rhythm-multi.jsx`・`80-screen-rhythm-dungeon.jsx`(`rf` の枝)・`29-rhythm-screens.jsx`・`58-screen-rhythm.jsx`・`43-player-rank-ui.jsx`
- 写真: `docs/progress/beat-check-fixes-2026-12-23/`・`beat-dungeon-look-2026-12-23/`・`beat-safe-area-2026-12-23/`(最後の1つは #10615 の枝)

### 次の1手

1. #10615: 社長の OK が出たら、台帳の r1223-028 の行が main にあるのを確かめ、`tools/browser/visual-intended.json` に変わった12画面を書く(下の表)。CI が全部緑なら、順番を取ってマージする
2. #10583 が main に入ったら、`claude/beat-check-fixes-20261223` に main を取り込んで PR にする。取り込む時に見る所:
   - `42-refresh-f.jsx` の結果の6行は、もう #10583 に同じ物が入っている
   - 余白の決まりが #10615 と重なる。`refreshBeatSafeCss` は、左右の余白だけ残せばよい
   - 新しい見た目の待ち合わせでも、「マスモン・助手を呼ぶ」が実機の高さ(390×797・上47・下34)で全部見えるか撮って見る
   - 番人の立ち絵は素の `img`。立ち絵の部品の決まり(`monsterArtStyle`)に合わせる
   - `30-rhythm-play.jsx` の `playFullCombo` の2か所がぶつかったら、助手の声の行(`resultVoiceRef.current.play`)を残す
3. SINGULARITY が main に入ったら: `29-rhythm-screens.jsx` の `rhythmRankForScore(best.bestScore)` と `rhythmRankForScore(record.bestScore)` を `rhythmBareScore` で挟む(検査 `rhythm-singularity-check`)。順位の画面の難易度の並び(縦は4つずつ2段・横は SINGULARITY だけ76px)を本物で見る
4. オプションの「大きく見る」から戻った時に、HELL の下書きが残るかを本物で1度見る(コードの上では残る)

撮り比べで変わった12画面(#10615・違いの%): 縦 beat-songs-versions 42.94 / beat-songs 41.45 / beat-result-fc 39.26 / beat-result-record 38.61 / beat-result 35.79 / beat-top 25.62、横 beat-songs-versions 8.02 / beat-result-record 7.86 / beat-result-fc 7.59 / beat-result 7.22 / beat-songs 4.71 / beat-top 1.49

### そのほか

- 社長・窓口の返事待ち: #10615 の写真(公開してよいか)と、直した後の実機の写真(曲選び・マルチの待ち合わせ)
- 見つけたまま、触っていない物(窓口に伝える):
  - 演奏中の画面も、上の表示(スコア・ライフ・一時停止)の余白が2回入っている。47px のはずが94px 下がる(リッタイくん2 の持ち場)
  - 今の本番の横画面で、ランキングとダンジョンの左右の余白が無く、順位の数字や「戻る」が切り欠きの所に入る
  - 社長の実機の写真では、どの画面も下の83px が黒い(ホームの棒は34px)。画面の高さの数え方(`--mh-vh` = `100svh`)が、実機では47px 短いらしい。全部の画面に関わるので、実機で確かめてから
- ダンジョンの重さ(CPU を4分の1に絞って、開く時だけ): 入口 +45ms・地図 +20ms・ボス +30ms、読む絵は +120〜145KB。止まっている間は今と同じ
- 分かれ道・ごほうび・店・結果・装備の画面は、前の形のまま
