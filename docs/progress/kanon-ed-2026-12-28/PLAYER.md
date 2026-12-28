# 「Kanon」を真エンドから再生する

ゲームに渡す範囲は [game/](game/) の中だけ。親フォルダーの音付きMP4は社長への試写用。組み込み前の本体、台本、セーブ、曲はこの枝で変更していない。

## 先に単体で見る

リポジトリの一番上で次を実行する。音源があるため、起点を `game/` にしない。

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

[あつで試写](http://127.0.0.1:8765/docs/progress/kanon-ed-2026-12-28/game/index.html?lead=atsu)　／　[ソラシドで試写](http://127.0.0.1:8765/docs/progress/kanon-ed-2026-12-28/game/index.html?lead=sorashido)

- 下の名前で探偵を選び、「音ありで再生」を押す。画面を回すと、曲を止めずに横と縦が切り替わる。
- 操作が消えたら画面を一度タップ。左上で一時停止、右上の「飛ばす」で終了。キーボードは再生画面にフォーカスがあるときにスペースで一時停止、Escで終了。別の画面に切り替えたときは音も映像も止まり、戻ったらタップで再開する。
- 単体試写では、完走しても飛ばしても探偵の選択に戻る。ゲーム側から呼ぶ場合は下の終了通知で物語に戻る。
- 試写用 HTML は [timeline.json](game/timeline.json) と同じ内容の直開き用データも持つ。ファイルを直接開く方式はブラウザーによる制限と端末の書体の差があるため、確認には上の HTTP を使う。

## 組み込み例

END-G「やり直しのクリスマス会」の `G-21`「十三番目の鐘 —— おしまい」が消えたところで、次の自動送りを保留して使う。直前のBGMの停止と、終了後のBGMの切り替えは呼び出し側で行う。部品はゲームのフラグや保存を書き換えない。

1. `game/` の階層を保ったまま置き、[film.js](game/film.js) → [player.js](game/player.js) の順に通常の script として読み込む。HTML全体をゲームに挿入する必要はない。プレーヤー用に画面いっぱいの空の要素を一つ用意し、親に `position: relative` などを設定する。
2. 下の引数のうち、`ending` と `after` にはゲームの実際の進行位置、`flags` には実際のフラグを渡す。`audioSrc` はモンヒロビートと共用する「Kanon」**フル版**のURL。相対指定なら表示中のページ基準。曲のコピーは不要。
3. 戻り値が `null` のときはEDの画面や通信を作らない。そのまま通常の進行へ。同じ表示先への二重呼び出しでは同じ操作用オブジェクトを返す。

```js
const ed = KanonED.mount(container, {
  ending: scene.id,       // END-G
  after: row.id,          // G-21
  flags,
  audioSrc: kanonFullURL,
  onFinish({ next, reason }) {
    // next は OUT-G-1。reason は "ended" または "skip"。どちらも通知は一度。
    resumeNovelAt(next)
  }
})
```

`container`、`scene`、`row`、`kanonFullURL` と `resumeNovelAt` は呼び出し元に合わせて渡す例。既存コードへの差し込みは窓口の担当。

| 条件・操作 | 動作 |
| --- | --- |
| `flags.f_A1 === 2` | あつが譲り、ソラシドが「真実はいつもひとつ！」 |
| それ以外 | ソラシドが譲り、あつが「謎は全て解けた！」 |
| 自動再生が拒否された | 「音ありで再生」を表示。最初から押して始める場合は `autoPlay: false` |
| 見せ場の無音動画だけが自動再生できない | 取得済みなら曲の位置でコマを送る。先読みも禁止された端末では「続きから再生」のタップで動画を開始する |
| `ed.pause()` / `ed.play()` | 曲と映像を一緒に停止・再開 |
| `ed.skip()` | 音を止め、解放後に `onFinish` を通知 |
| `ed.destroy()` | 画面自体の破棄用。解放のみ。次の行へは進めない |
| `baseURL` を指定 | 素材を別の場所に置く場合に使う。末尾は `/`。通常は player.js と同じディレクトリー |
| 読み込みに失敗した | 「もう一度試す」または「飛ばす」を選べる |

探偵の判定は [事件簿の画面処理](../../../monster-hero/src/parts/79-screen-xmas-novel.jsx) に合わせた。どちらのルートでも二人の名前は流れる。譲る側の一言、立ち絵、決め台詞はそのルートだけ。

## 素材と同期

- [timeline.json](game/timeline.json) の秒数は、原曲の先頭が0。時間の基準は `audio.currentTime`。5分11.88秒、25fps換算で7,797コマ。試写の音源は [kanon.mp3](../../../tools/art-sources/song-audio/kanon/kanon.mp3)。短縮版は使わない。
- 画面の向きと表示寸法に合わせて描画する。高密度の画面で遅れが続くと、映像の内部解像度を段階的に下げる。下限は横844×390、縦390×844。曲の速さは保ち、題字が止まる時点で最大2倍の解像度に戻す。
- `roll.names[].center` は各名前が指定位置の中央を通る時刻。`roll.range` は横・縦別の「中心X、上端Y、下端Y」。中央のロールと、場面の横または下に置くロールを使い分ける。基準画面で毎秒25px上昇する。
- `memories` は台本行、出入り、背景、立ち絵、台詞、カメラを持つ。`camera` は「寄りの始終、注視点Xの始終、注視点Yの始終」。立ち絵は表示範囲に対する中心X、上端Y、高さ、移動量。縦で重なる所だけ `portrait` と `portraitOrder` で立ち位置・前後を指定した。
- 奥は `scenes/` のゲーム背景と `layers/` の夜空。人物は `cast/` の透過WebP。前を流れる雪や光、時計の針、湯気、文字は [film.js](game/film.js) で重ねる。立ち絵は元データと同一。ゲーム背景は原寸のままWebPに変換した。
- `climax` の [return.mp4](game/layers/return.mp4) は **無音・文字なし**の22秒、1472×680、25fps。縦では箱、足跡、目を順に追う。1本を両方で共有する。`epilogue` は絵コンテBの二つの席。`title` は確認済みの横と縦の止め絵。
- 画面の文字は [Noto Serif CJK JP](game/letters/OFL.txt) の必要な文字を収録したもの。素材と書体は同じ場所から読み込む。配信では WebP、OTF、JSON、MP4、MP3 を正しい形式で返し、音と動画には範囲取得を使えるようにする。

## 変更したときの確認

```sh
cd docs/progress/kanon-ed-2026-12-28
node check.cjs
```

進行表を直したら `node check.cjs --sync` で HTML の直開き用データを同期して同じ検査を行う。追加した文字の字形が書体にあるかも確認する。検査は原稿との照合、素材容量、立ち絵・題字の同一性、横縦と両探偵のロール速度・順番・文字領域の検査。ブラウザーの再生やスマートフォン実機の確認は別途行う。

## 必要になったときの試写の再出力

[render.cjs](render.cjs) はゲームと同じ描画処理を使い、標準出力に文字入りの映像を渡す。書き出し環境だけに Node.js、`@napi-rs/canvas`（確認時 0.1.100）、FFmpeg が必要。次はこの資料のフォルダーで横版を作る例。試写の出力先には新しいファイル名を使う。

```sh
node render.cjs landscape atsu | \
  ffmpeg -f rawvideo -pix_fmt rgba -video_size 1688x780 -r 25 -i pipe:0 \
    -i ../../../tools/art-sources/song-audio/kanon/kanon.mp3 \
    -map 0:v:0 -map 1:a:0 -map_metadata -1 \
    -vf "scale=out_color_matrix=bt709,format=yuv420p,setsar=1" \
    -c:v libx264 -preset slow -b:v 1780k -colorspace bt709 -color_trc bt709 -color_primaries bt709 \
    -af "atrim=duration=311.88,asetpts=PTS-STARTPTS" \
    -c:a aac -b:a 192k -ar 48000 -ac 2 -movflags +faststart Kanon-check.mp4
```

縦は `portrait` と `780x1688`。探偵は向きとは別に `atsu` と `sorashido` を選べる。描画部分の第3・第4引数に開始秒と終了秒を渡すと、その区間だけを出力できる。音も同じ区間で切り出して使う。上の例は確認用の1回圧縮。収録した全編は中間映像から2回に分けて圧縮し、吹雪と細い文字に必要な容量を振り分けた。
