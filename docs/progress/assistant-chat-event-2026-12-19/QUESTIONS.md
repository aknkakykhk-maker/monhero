# 助手とおしゃべり: いまのイベントの質問 10 問(2026-12-19)

`node tools/assistant/assistant-chat-event-check.js --record` で作り直す。Claude は呼ばず、中継役が組み立てる材料だけを見る。
本物の返事は、窓口が中継役(assistant-chat)を配り直したあとに、あつへ同じ質問をして確かめる。

## 毎回渡る表(実データから作る・ヘルプの表と同じ行)

```
・期間: 2026/11/28(土) 10:00 〜 12/31(木) 3:59
・モンヒロビート: ビートPとクイック周回の周回数が5倍(11/30(月) 0:00 〜 12/31(木) 3:59)
・MFバトルカード: 対戦のビートP・カードランクの経験値・クイック周回が1.5倍(期間中)
・モンヒロバトル: 経験値とダイヤが1.5倍(期間中)
・見られる場所: HOMEの「聖夜の名探偵」の「ボーナス」タブと、ヘルプのクリスマスイベントの頁
```

毎回の情報には「いまの日時(日本時間)」が付き、助手は期間と比べて「開催中・予告・終了」を言う。

## 10 問

| # | 質問 | 選ばれるヘルプの項目(上位) | 表から言える答え |
| --- | --- | --- | --- |
| 1 | クリスマスイベントの経験値・ダイヤは何倍？7倍？ | basics/xmas-event・home/assistant-costume・tips/settings | 7倍ではない。モンヒロバトルの経験値とダイヤは1.5倍(期間中) |
| 2 | ストーリーが見られないからイベントページが見られない。ボーナスってどうなってるの？ | basics/xmas-event・rhythm/rhythm-ranking・rhythm/rhythm-history | お話を読んでいなくてもボーナスはかかる。ビート5倍・カード1.5倍・バトル1.5倍。ヘルプのクリスマスイベントの頁でも見られる |
| 3 | いまやってるイベントって何？いつまで？ | basics/xmas-event・rhythm/rhythm-history・success/success-dex | クリスマスイベント『聖夜の名探偵』。12/31(木) 3:59 まで(いまの日時と比べて開催中と言う) |
| 4 | クリスマスイベントっていつから始まったの？ | basics/xmas-event・tips/settings・home/assistant-costume | 11/28(土) 10:00 から |
| 5 | モンヒロビートのビートPは今いくつ倍？ | rhythm/rhythm-ranking・rhythm/rhythm-options・items/grand-open-campaign | ビートPとクイック周回の周回数が5倍(11/30 0:00 〜 12/31 3:59) |
| 6 | MFバトルカードのイベントボーナスは？ | card/card-cup・card/card-cpu・card/card-kinds | 対戦のビートP・カードランクの経験値・クイック周回が1.5倍 |
| 7 | クイックで周回したらダイヤ増える？イベント中だけ？ | battle/quick-auto-guide・basics/battle-modes・basics/xmas-event | モンヒロバトルの経験値とダイヤが1.5倍。期間中だけ |
| 8 | イベントの倍率ってどこで見られる？ | basics/xmas-event・rhythm/rhythm-history・success/success-dex | HOMEの「聖夜の名探偵」の「ボーナス」タブと、ヘルプのクリスマスイベントの頁 |
| 9 | 事件簿を読まないとボーナスもらえない？ | battle/join-bonus・items/login-bonus・basics/xmas-event | 読まなくてもかかる |
| 10 | クリスマスイベントはもう終わった？ | basics/xmas-event・tips/settings・home/assistant-costume | いまの日時と期間(〜12/31 3:59)を比べて答える(12/20 なら開催中) |
