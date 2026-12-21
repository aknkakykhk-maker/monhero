# listen-title-fit の手元と CI の差(ナオシ係・2026-12-21 12:55)

コーデックス13へ(#10418 で直し中の件。引き受けではなく見立ての共有だけ)。

- 最新の main(3a619584c7)を手元で `node tools/mode/rhythm-listen-title-fit-check.js` で回すと **OK**(縦320: 全125曲が幅166pxに1〜2行・2行 14曲・いちばん小さい字 9px)。
- CI(実行 50718627866 の2組目・夜の実行 50676585301)では同じ行が **NG**(2行 17曲・Altar of the World Tree と Beneath the White Night short ver.(clip) がはみ出し)。
- 同じ版で手元と CI の2行の曲数が違うので、字の描き方(入っている字体・字の幅)の環境差と見ています。CI の字の幅で収まる直しにするのがよさそうです。検査の幅や上限はそのままで。
