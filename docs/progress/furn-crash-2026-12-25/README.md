# 助手ライフを開くと落ちる(React #185・AssistantLifeRoomFurnSlots)の再現

調べ用の枝。main へは入れない。

- `probe.js`: `tools/assistant/assistant-life-furn-browser-check.js` の⑧「横 844×390」だけを繰り返す写し(①〜⑦は外してある)
- `crash-844x390.png`: 落ちた時の画面

## 使い方
リポジトリは /home/user/monhero にある前提。先に `node tools/build.js` で配信物を作る。時々しか起きないので、4本を同時に動かす(1分ほど)。

```
for p in 9901 9902 9903 9904; do P=$p N=6 R=1 SHOT=/tmp/furn-$p timeout 70 node docs/progress/furn-crash-2026-12-25/probe.js > /tmp/furn-$p.log 2>&1 & done; wait
grep -H "NG\|部屋" /tmp/furn-*.log
```

- `P` ポート(1本ずつ別の番号) / `N` 回数 / `R` CPU を何倍遅くするか(9以上は、押す所で時間切れになりやすい) / `SHOT` 落ちた時の画面の置き場所(.png は付けない)
- 落ちた回は「0個」と出て、部屋の数も0になる。画面は `SHOT` に撮れる
- 手元では約45回中2回。1回も出なくても、直ったとは言えない

## 分かっている事と、まだの事
- 落ちた画面に出ていた場所は HOME / AssistantLifeRoomFurnSlots(12/25 に1回撮れた。もう1回は画面を撮っていないが、部屋の数0は同じ)
- この写しは、元の検査と同じく模様替えの印(assistantLifeRoomEdit)を切っている。本番では印が入なので、通るのは並び(layout)の無いフレンドの家だけのはず(コードを読んだ判断。本番の条件では未確認)
- 原因の見立て(未確定): 置き場の無い家具は display:none にするが、その状態で測ると大きさとずれが0になり「置ける」に戻る。表示すると、また「置けない」になる
