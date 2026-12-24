# 染めたモンスターの計算を裏の作業へ移した時の測り方(2026-12-25・PR #10793)

どれも外の網を切った囲いの中でだけ動く(網があると始めに止まる)。**WebKit は `page.route` で差し替えると裏の作業(blob の Worker)が始まらない**ので、囲いの中の手元のサーバーで開く。

```
T=docs/progress/webkit-sweep-2026-12-24/tools     # lo.py = 囲いの中の 127.0.0.1 を使えるようにする
MH_ROOT=<組み立て済みの作業場所> PW=<playwright の場所> PLAYWRIGHT_BROWSERS_PATH=<WebKit の場所> MH_NONET=1 \
  unshare -n env -u HTTPS_PROXY -u HTTP_PROXY -u https_proxy -u http_proxy bash -c "python3 $T/lo.py; node docs/progress/dye-worker-20261225/<道具> …"
```

- `beat-mem.js normal|cold webkit` … 演奏の始まりのメモリの山(横に染めた4体)。cold = 控えを全部消してから始める。1回の値は100MBほど揺れるので5回以上の中央値で見る
- `dye-cost.js chromium|webkit <1|2|12>` … 部位の絵と染め直しを作る間の、止まり・時間・メモリの山
- `dye-first.js chromium|webkit <1|2|0>` … 元の色が見えている時間と、出来た絵の指紋(`OUT=` へ。0 = 全員)
