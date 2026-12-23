# 引き継ぎメモ: ビート部(モンヒロビート)・画面の一新(キョクメンくん)(2026-12-23)

次の会話は、CLAUDE.md → `docs/depts/beat.md` → このメモ、の順に読んで始める。前の会話の中身は読みに行かない。

## いまの状態

| 枝 | 中身 | 状態 |
| --- | --- | --- |
| `claude/beat-refresh-fixes-20261223` | 新しい見た目(公開の印は切): 総点検の4つ・マルチ・切り欠き・SINGULARITY の札の場所・ダンジョンの3場面・マルチの音 | 社長 OK 済み。#10583 が main に入ったので PR にする。入れる順はマージ係に従う |
| `claude/beat-safe-area-20261223`(PR #10615) | 今の本番の見た目: ホーム画面に追加した iPhone で、上下の余白が2回入るのを1回に。マルチの待ち合わせのボタンを全部見える所へ | CI は緑。社長の OK 待ち。台帳の番号は r1223-028(行は OK の後に窓口が書く) |
| `claude/beat-check-fixes-20261223`・`claude/beat-room-sounds-20261222`・`claude/beat-dungeon-look-20261223` | 上の1つめの元になった枝 | 役目は終わり。使わない(1つめの枝には #10615 が混ざっているので、main へ入れない) |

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
- 別のフォルダの写しで検査を回す → 前に回した時の共用の台(`tools/serve.py`・8899番)が残っていると、別のフォルダの古い版を測って落ちる。回す前に `pgrep -fa serve.py` で見て、自分の古い台なら止める
- 390×844 だけで収まりを見る → 実機では縦が47px 短い(390×797・上47・下34)。新しい見た目の難易度選びで「準備完了」が下へはみ出していた。大きさは `--mh-vh` から余白を引いた残りで決め、390×797 と 375×762 でも見る
- 手元の英字は CI より細い(CI は 14% 広い)。字切れは、CI と同じ字(DejaVu・Liberation)にして手元で再現できる

### 触るファイルと関数

- `monster-hero/src/parts/42-refresh-f.jsx` … 見た目の決まり。余白は `refreshBeatSafeCss`、結果は `rfbMultiResultTall`、吹き出しは `rfbSay`、お祝いは `refreshBeatRankUp`
- `42-refresh-f-options.jsx`(オプション)・`42-refresh-f-dungeon.jsx`(ダンジョン。部屋と番人の表は `RFD_ROOMS`)
- 画面の側: `77-screen-rhythm-multi.jsx`・`80-screen-rhythm-dungeon.jsx`(`rf` の枝)・`29-rhythm-screens.jsx`・`58-screen-rhythm.jsx`・`43-player-rank-ui.jsx`
- 写真: `docs/progress/beat-check-fixes-2026-12-23/`・`beat-dungeon-look-2026-12-23/`・`beat-safe-area-2026-12-23/`(最後の1つは #10615 の枝)

### 次の1手

1. #10615: 社長の OK が出たら、台帳の r1223-028 の行が main にあるのを確かめ、`tools/browser/visual-intended.json` に変わった12画面を書く(下の表)。CI が全部緑なら、順番を取ってマージする
2. 1つめの枝と #10615 の、後から main に入る方で、重なりをそろえる:
   - `42-refresh-f.jsx` の `refreshBeatSafeCss` は、上下を0にする決まりを消し、左右の余白だけ残す(上下は `tools/site-source.html` の決まりが全部のビートの画面で持つ)
   - `rhythm-multi-assist-result-check` は、今の見た目も本物の切り欠き(`setSafeArea`)で測る形にそろえる
   - 新しい見た目の待ち合わせで、「マスモン・助手を呼ぶ」が実機の高さで全部見えるか、もう1度撮る(両方を合わせた版では、390×797・393×805・375×762 で全部見えた)
   - 番人の立ち絵は素の `img`。立ち絵の部品の決まり(`monsterArtStyle`)に合わせる
3. SINGULARITY が main に入ったら: `29-rhythm-screens.jsx` の `rhythmRankForScore(best.bestScore)` と `rhythmRankForScore(record.bestScore)` を `rhythmBareScore` で挟む(検査 `rhythm-singularity-check`)。順位の画面の難易度の並び(縦は4つずつ2段・横は SINGULARITY だけ76px)を本物で見る
4. オプションの「大きく見る」から戻った時に、HELL の下書きが残るかを本物で1度見る(コードの上では残る)

撮り比べで変わった12画面(#10615・違いの%): 縦 beat-songs-versions 42.94 / beat-songs 41.45 / beat-result-fc 39.26 / beat-result-record 38.61 / beat-result 35.79 / beat-top 25.62、横 beat-songs-versions 8.02 / beat-result-record 7.86 / beat-result-fc 7.59 / beat-result 7.22 / beat-songs 4.71 / beat-top 1.49

### そのほか

- 社長・窓口の返事待ち: #10615 の写真(公開してよいか)と、直した後の実機の写真(曲選び・マルチの待ち合わせ)
- 見つけたまま、触っていない物は、次の節に書いた(担当は窓口が決める)
- ダンジョンの重さ(CPU を4分の1に絞って、開く時だけ): 入口 +45ms・地図 +20ms・ボス +30ms、読む絵は +120〜145KB。止まっている間は今と同じ
- 分かれ道・ごほうび・店・結果・装備の画面は、前の形のまま

## 見つけたまま触っていない3つ(窓口が担当を決める・12/23 08:47)

### 1. 演奏中の画面も、上の表示の余白が2回入る

- **担当**: 次のビートの担当(演奏画面と SINGULARITY が入った後の会話)が、「刃」と今の見た目の両方で直す
- **起きる条件**: ホーム画面に追加した iPhone(上に切り欠き)・縦・🔄横でない時。曲の鑑賞も、コードの上では同じ(測っていない)
- **見え方**: 上の「スコア・ライフ・一時停止」が、47px のすぐ下でなく94px の下から始まる(切り欠き50pxをまねて測ると、一時停止の上の端が128px。1回なら78px)
- **直す場所**: 余白は `body` が取っているのに、`30-rhythm-play.jsx` の `<header data-rhythm-hud>` の `paddingTop` がもう1度 `--mh-sa-top` を足している。鑑賞の時の `data-rhythm-listen-top`・`data-rhythm-listen-bar` も同じ
- **直し方の案**: `tools/site-source.html` の「モンヒロビートの画面は、上下の切り欠きの余白を1回だけにする」の一覧に `[data-rhythm-tap-test]` を足す。ほかの画面と同じ「body が取った分を引いた残り」になる
- **確かめる物**: `tools/browser/stable-shot.js` の `setSafeArea` で本物の切り欠きをまねる(変数 `--mh-safe-*` だけだと見つからない)。道と判定の線の位置は変わらないこと

### 2. 今の見た目の横画面で、左右の余白が無い

- **担当**: リセット(12/24 20:00)の後。新しい見た目では直っているので急がない
- **起きる条件**: 切り欠きのある iPhone を横に持った時(🔄横では起きない)
- **見え方**: 切り欠きは左右47px なのに、ランキングは左から12px、マルチの部屋は8px、ダンジョンは10px の所にボタンや順位の数字がある(ランキングと部屋は今の見た目で測った。ダンジョンは新しい見た目で直す前に測った値で、今の見た目にも左右の決まりは無い)
- **直す場所**: `[data-rhythm-mode-ranking-layer]`・`main[data-rhythm-ranking]`・`main[data-rhythm-multi]`・`.mhdg` に、`padding-left: var(--mh-sa-left)` と `padding-right: var(--mh-sa-right)`
- **手本**: 新しい見た目の決まり `refreshBeatSafeCss`(`42-refresh-f.jsx`)。ランキングを重ねた窓の中で2回入らないように、`[data-rhythm-mode-ranking-layer]>*` では0に戻している

### 3. 実機では、どの画面も下が黒く空く

- **担当**: リセットの後に窓口が決める。全部の画面に関わるので、社長の実機で確かめてから
- **起きる条件**: ホーム画面に追加した iPhone・縦。Safari の中で遊ぶ時に起きるかは分からない
- **見え方**: 社長の実機の写真(1170×2532 = 390×844)を測ると、下の81px が黒い。ホームの棒の場所34px を引いて47px が余分。`body` の余白を使わない重ねの画面(助手の部屋 12/6)では、ちょうど47px が黒い
- **考えられる理由**: 画面の高さ `--mh-vh` が `100svh`(`tools/site-source.html` の `@supports (height: 100svh)` の行)。実機の `100svh` が、画面の高さから時計の場所を引いた797px になっているらしい。手元のブラウザでは844px になるので、起きない
- **先に確かめる事**: 実機で `100svh`・`100lvh`・`100dvh`・`innerHeight`・`screen.height` の値を出して見る(デバッグの画面に1行出すのが早い)。`100lvh` が844なら、ホーム画面に追加した時だけ(`@media (display-mode: standalone)`)それを使う案がある
- **気をつける事**: 高さを844に直すと、下の34px(ホームの棒)の余白が本当に要るようになる。今は棒の場所より上で終わっている
