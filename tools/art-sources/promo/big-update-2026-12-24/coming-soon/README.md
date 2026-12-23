# 予告の画像 3回目(12/23)
`wide.png`(2400×1200)・`square.png`(2048×2048)が外の告知用、`game-*.webp` がゲーム用。`*-obi-kara.png` は「近日公開」の字の無い版(日付が決まったら、`src/lib.js` の band の字を替えて作り直す)。
作り直し: `src/a/` に received の2枚を `wide.png`・`square.png` の名前で写し、字体2つ(どちらも OFL・github.com/google/fonts)を `R.ttf`(ofl/reggaeone)・`C.ttf`(ofl/cinzel)で置いて `node make.js`。
SINGULARITY の絵は、本物の演奏の画面(sgS.webp)を `python3 warp.py 11` で、道が中心へ吸いこまれる渦にゆがめて割った物。足したのは割れ目・光・色の寄せだけ。

4回目(12/23 夕方): 必殺技の枠は、ゲームに入っているモンスターの絵と光の部品(`images/fx/battle/`)を組み合わせた物(画面の写しではない)。染色の枠は、公開後の染め方(DYE_V2_OPEN を手元だけ真)でゲームの染める関数を呼んで焼いた、パンドラとウンディーネの「元の色 → 染めた色」(`src/dyebake.js`)。
