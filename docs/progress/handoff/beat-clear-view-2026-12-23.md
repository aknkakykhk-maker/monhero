# 引き継ぎメモ: ビート部(モンヒロビート・見やすい視点と坂)(2026-12-23 朝)

次の会話は、CLAUDE.md → `docs/depts/beat.md` → このメモ、の順に読んで始める。前の会話の中身は読みに行かない。

## いまの状態

| 枝 | 中身 | 次 |
| --- | --- | --- |
| `claude/beat-slide-rise-1223` | **ここから続ける。** 見やすい視点 + 坂「はっきり」(仕上げずみ)。土台は 12/23 5時の main + SINGULARITY(#10601 の途中の版)+ #10587(途中の版) | 3つが main に入ったら main を取り込み、PR にする |
| `claude/beat-sky-hold-glow-1223` | 空中のスライドを押さえている間、床を光らせない直し(main から・小さい) | **PR #10614**。CI 緑 → マージ係9(頼んである)。公開までこの仕事の担当が見届ける |
| `claude/beat-slide-rise-both-1223` | 坂の2案入り(試作の切り替え)。社長の決めで**控えめは捨てずに残す** | 消さない |
| `claude/photo-clear-view-1222` | 写真と動画だけ(取り込まない枝) | 消さない |
| `claude/beat-view-clear-20261222`・`claude/beat-view-clear-preview-1223` | 坂を入れる前の見やすい視点。中身は坂の枝に全部入っている | 坂の枝が main に入ったら捨てる |
| `claude/beat-slide-rise-soft-1223`・`claude/beat-slide-rise-bold-1223`・`claude/beat-sky-line-front-1222` | 古い途中の版 | 捨ててよい(消すのは `.github/branch-delete-list.tsv`) |

## 手で書く所(ここだけ人が書く。無ければ「なし」)

### 目的

モンヒロビートの「見やすい視点」と「上がる・下がるスライドの坂」を、公開の印を切ったまま main へ入れる。公開は、大型アップデートと同じ日に全部まとめる(社長 12/23)。
終わりは3つ。①床の光の直し(小さい PR)が公開される ②見やすい視点 + 坂「はっきり」が、印を切ったまま main に入る ③本番に出たら、社長が iPhone で試す手順を窓口へ1通。

### 社長の言葉

- 12/22「傾きと視点で逆に凄い難易度が上がってる 本来は見やすくするために作ったやつだから」「次の行き先とかそういうのがわかるのは論外」「ノーツ自体の綺麗さは月蝕を参考にしたいね」・写真を見て「この綺麗さで進める」
- 12/23「地上から空中が色以外でわからないね」
- 12/23「下がるのもわかるようになってる？」
- 12/23「なんかいまのは空中が空中レーンの上にあるけど新しいのって下にない？」
- 12/23「押したタイミングが下のレーンのタップ判定から出てない？」

### 決まった事

- 坂は**「はっきり」**(床まで届く台)。控えめの枝は捨てずに残す
- 床の光の直しは、今の本番にもある事なので**先に単独で公開する**
- main に入れる順: #10583・#10601(SINGULARITY)・#10587 → 見やすい視点と坂。印 `RHYTHM_CLEAR_VIEW_RELEASE` は切のまま
- 空中にある部分は空中の線の上、床に着いた部分と地上のノーツは線の下
- SINGULARITY の印の宣言は、ダンくんの枝の1つだけを残す。こちらは `RELEASE_FLAGS.rhythmSingularity` を読む
- 新しい保存キーは `mh_rhythm_easy_view_proto_v1` の1つ。**マージの前にミハリ2(session_0113GBaER4FT2ffSzpcp1DZz)の OK が必須**。先見せ(c497fa42)は中身 OK。PR にしたら番号と「そこからの差」を送る(坂はまだ見せていない)
- 使用量を絞るため、重ねた版の検査は入れる直前の1回だけ。動画は本物の鑑賞(`--listen 1`)・速さ10・ミス0で撮る。重さは今の本番以下

### 試して駄目だった事

- 坂を描いたあとに空中の線を重ね直す → 空中が線の下に見える(社長の指摘)
- 下がる坂も折れ目の先を光らせる → 床に着く所の白黒の段差が 2.00→1.90 と悪くなる。下がる坂は折れ目の手前を光らせる(3.38)
- 下がる坂の台を全体に薄くする → 始まりの端が唐突に切れる。高い端だけを滑らかに消す
- 検査用のボットで撮って「鑑賞」と書く → ボットが空中を床の高さで押していて、間違った絵を社長に見せた。道具は直した
- 印の宣言を消したまま名前を直に読む → `undefined-reference-check.js` が落ちる

### 触るファイルと関数

- `tools/mode/song-files/common.txt` … `rhythmPlayView`(入口)・`rhythmSlideRamps`・`RHYTHM_SLIDE_RISE`・`riseParts`・`drawSlideGpu`・`drawSlideRise2d`・`splitsSlide`・`drawSlideLow`
- `monster-hero/src/parts/30-rhythm-play.jsx` … `paintCanvasNote`(`part`・押さえている帯の光 `traceGround`)・`playView`・`eclipseMove`(SINGULARITY のカメラを優先)。`77-screen-rhythm-multi.jsx`(観戦)・`13-bgm-and-rhythm-settings.jsx`(`rhythmLaneStyleTrimmed`)
- 検査 `tools/mode/rhythm-clear-view-check.js`・`rhythm-slide-rise-check.js`・`rhythm-sky-over-line-check.js`・`rhythm-sky-hold-glow-check.js`・`rhythm-sky-line-front-check.js`
- 記録 `docs/progress/beat/clear-view-2026-12-22/README.md`(作り・数字・公開のときにやること)。PR の本文は同じ場所の `pr-body.md`(坂の事と、新しい検査の数字を足して使う。「社長の見かた」は実際の画面で確かめてある)

### 次の1手

1. 床の光の PR を見届ける(CI 緑 → マージ係9 → 本番の版で見る → 窓口へ1通)
2. #10583・#10601・#10587 が main に入ったら: `claude/beat-slide-rise-1223` で `node tools/merge-main.js` → `node tools/build.js` → `node tools/run-checks.js --changed`(1回)→ `node tools/mode/rhythm-screen-same.js`(印が切なら main と1画素も同じか)→ `node tools/ctx.js ship … --no-merge` → ミハリ2 → マージ係9(session_0113GBaFKYtVLoRjhrcyesfd)。ぶつかりは「SINGULARITY のカメラを優先し、手がかり(clearView)はそのまま付ける」形で解く(いまの枝がその形)
3. 本番に出たら、iPhone の手順を窓口へ(`pr-body.md` の「社長の見かた」。「入」を押すと札が一覧の下へ動くので、1回だけ押す)

### そのほか

- 窓口へ聞くこと(急がない): ①デバッグの試作の札が「入」で動くのを止めてよいか(`81-debug-trials.jsx`・2行) ②刃・光・SINGULARITY と重ねた動画は、まだ要るか
- 配り直し・SQL: なし
