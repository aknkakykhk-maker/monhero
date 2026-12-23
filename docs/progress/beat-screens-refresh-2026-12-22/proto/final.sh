#!/bin/bash
# 見せる用の12枚。本番(9777)と新しい見た目(9787)を同時に撮る
P="$(cd "$(dirname "$0")" && pwd)"; O="$P/../../../../tools/out/beat-bench/final"; mkdir -p "$O"; O="$(cd "$O" && pwd)"
PRE="document.querySelectorAll('[data-rhythm-result-hero-art],[data-rhythm-result-partner-line] img').forEach(i=>{i.src='images/monsters/tiger.PNG?v=774d21917ef1'}); document.querySelectorAll('[data-rhythm-result-partner-line] small').forEach(i=>{i.textContent='ライガー'})"
(for z in tate yoko; do curl -s localhost:9777/shot -d "{\"page\":\"result\",\"size\":\"$z\",\"state\":\"record\",\"pre\":\"$PRE\",\"out\":\"$O/now-result-$z.png\"}"; curl -s localhost:9777/shot -d "{\"page\":\"songs\",\"size\":\"$z\",\"out\":\"$O/now-songs-$z.png\"}"; done) &
(for z in tate yoko; do for k in a b; do curl -s localhost:9787/shot -d "{\"page\":\"result\",\"size\":\"$z\",\"state\":\"record\",\"pre\":\"$PRE\",\"skin\":\"$P/$k.js\",\"out\":\"$O/$k-result-$z.png\"}"; curl -s localhost:9787/shot -d "{\"page\":\"songs\",\"size\":\"$z\",\"skin\":\"$P/$k.js\",\"out\":\"$O/$k-songs-$z.png\"}"; done; done) &
wait
