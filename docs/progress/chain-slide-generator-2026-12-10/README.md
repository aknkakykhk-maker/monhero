# 譜面を作る道具の CHAIN SLIDE(2026-12-10・MHB CHART ENGINE Rev.47・台帳 r1210-040)

社長「チェインスライド作ってから譜面生成ツールは一緒にアプデしたの？」→ 生成ツールが CHAIN SLIDE を出せず、
できた譜面の短い帯を置き換える道具(`rhythm-chain-slide-add.js`)との2段構えだった。生成ツールが曲の聞かせ所にねらって置けるようにした。

## 見本(公開しない・ゲームの譜面データは書き換えていない)

- `chain-slide-master-slow3x.gif` … 3倍ゆっくり・幅320・音なし(`chain-slide-master.mp4` は音入りの等速)。「だって、すきだもん…」の**解析だけ**を使い、別の曲として
  一から作った MASTER(生成 → 区間の差し替え → 自動修正 → 手の仕上げ まで通した物)。配信中の譜面とは別物
  - 1本目 60.6〜64.2秒: 62.2秒の CHAIN SLIDE(細かい言葉の並び・少し曲げた形・右から左へ)
  - 2本目 105.6〜113.0秒: 107.0秒(盛り上がりの一発)・111.9秒(細かい言葉の並び)。どちらも左から右へ急な斜め
- `sample-master-notes.json` … 撮った譜面(ゲームの形・ms)。CHAIN SLIDE は `nodeMs` を持つ帯

撮り方:

```
node tools/mode/rhythm-chart-sample-video.js --notes docs/progress/chain-slide-generator-2026-12-10/sample-master-notes.json \
  --song datte_sukidamon --marker datte-sukidamon-v3-master --diff MASTER --clips 60.6-64.2,105.6-113 \
  --out docs/progress/chain-slide-generator-2026-12-10 --name chain-slide-master
```

## 置いた本数(同じ解析で、ほかのノーツが無い所へ置いたときの見込み)

| 曲の解析 | EASY | NORMAL | HARD | EXPERT | MASTER | HELL |
| --- | --- | --- | --- | --- | --- | --- |
| だって、すきだもん… | 0 | 0 | 1 | 2 | 4 | 5 |
| Emerald Rush | 0 | 0 | 1 | 3 | 5 | 6 |
| 「またね」のあとで | 0 | 0 | 1 | 3 | 5 | 6 |

生成器の中では、ほかのノーツ・参考の型・モンスターノーツとの兼ね合いで減る(上の見本の MASTER は4本・EXPERT 3本・HARD 1本)。

## 使い方と決まり

本文: `docs/rules/CHART_ENGINE.md`「CHAIN SLIDE を聞かせ所に置く」/ 新曲の手順: `rhythm-song-add` スキル「6-1. CHAIN SLIDE」。
既定は切で、曲の一覧に `chainSlide:true` を書いた曲だけに効く。書いていない曲は Rev.46 と1音も同じ(5曲×6難易度で突き合わせた)。
