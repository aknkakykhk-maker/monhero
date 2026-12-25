# 4つの大きさを短い時間で撮る道具(ビークエくん111)

この枝は main へ入れない。外の網は切り、Service Worker も止まる。保存は撮るブラウザの中だけ。

```
export BQ_W=<作業場所>; mkdir -p $BQ_W/t $BQ_W/out; cp *.txt *.json $BQ_W/t/; cd $BQ_W/t; for f in *.txt; do mv "$f" "${f%.txt}"; done
node <repo>/tools/build.js; KIT_OUT=$BQ_W/out bash snap.sh ato      # 写しの中だけ公開の印を真にする
bash go.sh ato fight                                               # 4つの大きさを同時に。約40秒
EPS=3,8 bash go.sh ato boss 568x320                                # 本物のボス(話の番号)。1話 約6秒
ST=$BQ_W/t/hozon-long.json bash go.sh ato gear                     # 12字の名前と長い武器名の保存で
python3 sheet.py 出力.jpg 2 800 前=mae/844x390/x01-foe.png 後=ato/844x390/x01-foe.png   # $BQ_W/out で打つ
```

- 場面: fight(味方3体・敵の番・`EX=1` でEXの板・`NAMES=def,long`)/ boss / heads(手前の3体 × 武器あり・なし)/ gate(入口)/ gear(装備・見比べ・重ねる)/ band(技の場面の札)/ p111(名前の欄のすき間を数字で)/ cuts(技の名前の折れ方)
- 記録に「横切れ」「縦切れ」「画面の外」が出る。横568 の見出し「◯◯の行動」が「画面の外」と出るのは、わざと隠している物なので問題ない
- boss の記録の「minion ◯◯」は、保存が替わる前に読んだ名前。写真にはボスが写る
