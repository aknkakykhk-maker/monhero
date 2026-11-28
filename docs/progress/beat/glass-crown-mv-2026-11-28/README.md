# Glass Crown の MV を曲の画面で見る(台帳 r1126-106 追記3)

作: メロソさん。元の動画は `tools/art-sources/song-audio/glass_crown/glass_crown_mv_melosso_short.mp4`(HEVC・720×720・23.2MB)。
配る版は `monster-hero/movies/glass-crown-mv-short.mp4`(H.264 High・720×720 のまま・CRF 23・AAC 128k・+faststart・11.2MB)。
画質は元と比べて SSIM 0.990。音は元の MV の音(-18.6 LUFS)を、ゲームの short ver. の曲(-15.5 LUFS)にそろえて +3.1dB(真のピーク -2.3dBTP)。
音と絵の始まりはどちらも 0 秒(作り直しでずれていない)。

## 止め絵(縦 390×844・横 844×390)

| 絵 | 中身 |
|---|---|
| (撮った曲) | Glass Crown short ver. |
| `mv-panel-tate.png` / `mv-panel-yoko.png` | ジャケットを押して開く窓。曲名の下に「🎬 MVを見る」と「MV:メロソさん」 |
| `mv-window-tate.png` / `mv-window-yoko.png` | MV の窓(再生前。ジャケットが表紙) |
| `mv-play-tate.png` / `mv-play-yoko.png` | 再生中(3秒) |

## 決めごととの突き合わせ

| 決めごと | 止め絵のどこで満たすか |
|---|---|
| r1126-106 追記3「曲の詳しい画面に『MVを見る』を付けて窓で再生」 | mv-panel: ジャケットの窓の曲名の下。押すと mv-window の窓 |
| 同「HELL の説明動画の部品を使う・BGM の音量に合わせる」 | 動画の音は同じ部品 useVideoVolume(BGM の設定の音量)。流れている間は setVideoHold でゲームの音を絞る(予告動画と同じ) |
| 同「押したときだけ読む」 | preload none。撮影で、窓を開いただけでは動画の要求が 0 件、再生で初めて 1 件 |
| 同「更新履歴・ヘルプに作者(メロソさん)」 | 更新履歴 1 件・ヘルプ「MV を見る(🎬)」。画面にも mv-panel・mv-play に「MV:メロソさん」 |
| 同「プレイ中の背景に流すのは後で」 | 演奏の画面は触っていない |
| 窓口「曲の音と MV の音がずれない」 | 曲と MV を別々に鳴らさず、MV の動画が持つ音だけを鳴らす。試聴の曲は止める |
| 窓口「遊ぶ画面の邪魔をしない」 | ジャケットの窓の中だけ。曲えらび・演奏の画面の並びは変わらない |
| 画面の文は漢字(閉じる) | mv-window の「閉じる」 |

## 原曲版(2つ目の PR・窓口 #8156 で原本が入った)
- 元: `tools/art-sources/song-audio/glass_crown/glass_crown_mv_melosso.mp4`(HEVC・720×720・3分31秒・54.8MB)
- 配る版: `monster-hero/movies/glass-crown-mv.mp4`(H.264・720×720・CRF 23・AAC 128k・+faststart・28.3MB)。音は原曲の曲(-14.0 LUFS)にそろえて +4.3dB → -14.2 LUFS・真のピーク -1.0dBTP。音と絵の始まりは 0 秒
- 止め絵: `mv-panel-full-*.png`・`mv-window-full-*.png`・`mv-play-full-*.png`(曲 glass_crown)。窓を開いただけでは要求 0 件、再生で 1 件
- 突き合わせは上の表と同じ(押したときだけ読む・作り手を出す・MV の音だけ鳴らしてゲームの音を絞る)
