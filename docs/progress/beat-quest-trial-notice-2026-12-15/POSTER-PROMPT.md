# ビートクエスト体験版 告知ポスター チャッピー用プロンプト(2026-12-15 ビート部)

社長 12/15「ビークエ体験版実装用の告知ポスターと告知用ストーリーもほしい」「ポスターはチャッピーにプロンプトなげて」。
前例はクリスマスの告知ポスター(`docs/progress/event-xmas-2026/POSTER-PROMPTS-v2.md`・台帳 r1126-057: 正方形 880×880・横長 1000×500 に整えて告知に使った)。
形は `monhero-image-generation` スキルの「チャッピーに絵を頼むプロンプト」の3つ(手本は GitHub のリンク・main へコミット・クロードへの引き継ぎ)にそろえた。
ポスターは背景つきの絵なので、透過は頼まない。

**使い方(社長へ)**: 下のコードブロックを、チャッピーの新しい会話にそのまま貼る(添付は要らない)。
できあがりの「■クロードへの引き継ぎ」の文を、そのまま窓口へ貼る。

## 決めたこと

| 事 | 決め | わけ |
| --- | --- | --- |
| 枚数・形 | 正方形(1:1)と横長(2:1)の2枚。横長は正方形と同じ絵を左右に広げて組み直す | 前例 r1126-057 と同じ。チャッピーは大きめに作り、入れるときにクロードが 880×880・1000×500 に整える |
| 主役 | マスモン3体(モッチー・ライガー・ピクシー)。入口の画面で最初に並ぶ3体 | 入口の止め絵どおり。助手は出さない(お話の外側の人で、ポスターの顔はモンスター) |
| 今週のボス | 奥に大きな影だけ(赤い目が光る)。手本はキュービだが、姿ははっきり描かせない | 今週のボスは週替わり。特定の週の子に決めない |
| 字 | ロゴ「BEAT QUEST」(手本の絵のまま)・「ビートクエスト 体験版」・「第1章 はじまりの草原」の3つだけ | 社長の指定。日付は未定 |
| 日付 | 入れない。下に**字の無い帯**だけ置く(あとでクロードが日付を重ねられる) | 公開日が決まっていない |
| ネタバレ | 第2章より先・敵の数字・章のボスの姿は描かせない | ⑤の決まり |
| 実在の作品 | 名前も見た目も寄せない(「昔ながらのファンタジーRPGの冒険」とだけ書く) | 決まり |

手本に入れた正式な絵(どれもリポジトリの main にある)

| 役 | パス |
| --- | --- |
| ロゴ | `monster-hero/images/ui/beat-quest-logo.webp` |
| マスモン | `monster-hero/images/monsters/mocchi.png`・`tiger.PNG`(ライガー)・`pixie.png` |
| 今週のボス(影の見本) | `monster-hero/images/monster-battle/kyubi.png` |
| 入口の止め絵 | `docs/progress/beat-quest-merge-hub-2026-12-13/2-quest-top-390x844.webp`・`docs/progress/beat-quest-entry-ui-2026-12-11/hub-390x844.webp` |
| 第1章の景色 | `monster-hero/images/story-bg/bq_field_gate.jpg`・`bq_windmill_hill.jpg` |
| しゃべるタクト(小さく) | `monster-hero/images/story-guests/takt_face.png` |

---

## チャッピーに送る文(1つにまとめた版)

```
スマホのカードバトルゲーム「モンスターヒーロー」の中の音楽ゲーム「モンヒロビート」に、新しい遊び「ビートクエスト」の体験版が始まることを知らせる、告知用のポスターを2枚作ってください。1枚できるごとに見せてください。私が「次へ」と言ったら次へ。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- ロゴ: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/ui/beat-quest-logo.webp
  金色の「BEAT QUEST」の字と、剣と音の波の飾り。ポスターの題字はこのロゴをそのまま使う(字の形・色・飾りを変えない・描き直して崩さない)
- 主役のモンスター3体(この見た目のまま描く。色・形・顔を変えない):
  左 モッチー(ピンクで頭に緑の葉): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/mocchi.png
  真ん中 ライガー(紫と白の毛の、角のある獣): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/tiger.PNG
  右 ピクシー(赤い髪の小さな悪魔の女の子): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/pixie.png
- 奥のボスの大きさの見本: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monster-battle/kyubi.png
  ボスは毎週替わるので、この子の姿は描かない。大きさと迫力の見本にだけ使い、ポスターでは黒い影(赤い目だけが光る)にする
- ゲームの画面(雰囲気の見本・この3体が入口に並ぶ):
  https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-quest-merge-hub-2026-12-13/2-quest-top-390x844.webp
  https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-quest-entry-ui-2026-12-11/hub-390x844.webp
- 背景の景色の見本(第1章 はじまりの草原):
  https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/bq_field_gate.jpg
  https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-bg/bq_windmill_hill.jpg
- 小さく入れる案内役「しゃべるタクト」(光の玉のような指揮棒): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/story-guests/takt_face.png
- 開けなかったら、作り始めずにそう言う

■どんなポスターか
- 昔ながらのファンタジーRPGの冒険が、音楽で始まる感じ。わくわくする旅立ちの朝
- 手前に、モンスター3体(左 モッチー・真ん中 ライガー・右 ピクシー)が冒険に出る構え。3体とも大きく、絵の主役にする
- 3体の足もとから奥へ、光る音楽ゲームのレーン(3本)がのびて、草原の道につながっている。レーンの上に光る音符がいくつか
- 奥は、色のぬけかけた広い草原と風車の丘。遠くの空に、今週のボスの大きな黒い影(赤い目だけ光る・姿ははっきり見せない)
- 3体のそばに、小さな光の玉のタクトが浮かんでいる(小さく・目立ちすぎない)
- 色: 朝の空の青と草原の緑、金色の光。明るく、でも冒険の緊張感が少しある
- 塗り: 手本のモンスターと同じ、やわらかい立体感のある塗り。並べても同じゲームの絵に見えること

■文字(この3つだけ。1文字も変えない・崩さない。ほかの字は入れない)
- 上の真ん中に大きく: 手本のロゴ「BEAT QUEST」(そのまま)
- ロゴのすぐ下: ビートクエスト 体験版
- その下に少し小さく: 第1章 はじまりの草原
- 下のほうに、横に長い帯を1本置く。帯の中は**字を入れず空けておく**(あとで日付を入れる場所)

■1枚目: 正方形(1:1・1024×1024 くらい)
- 上にロゴと字、真ん中から下に3体、いちばん下に空の帯
- 上下左右の端から少し内側に、字と3体を収める(端で切れない)

■2枚目: 横長(2:1・1536×768 くらい)
- 1枚目と同じ絵を、左右に広げて組み直す(同じ3体・同じ字・同じ空の帯)
- 左半分にロゴと字、右半分に3体、など横に並べてよい。字も3体も端で切れない

■絶対に守ること(1つでも外れたら作り直す)
- 3体は手本の見た目のまま(色・顔・形を変えない。別のモンスターを足さない)
- ボスは黒い影だけ。手本のボスの姿をはっきり描かない
- 字は上の3つだけ、一字一句そのまま。日付・値段・数字・英語の説明文・サインを入れない
- 実在のゲームや作品のロゴ・キャラクターに似せない
- 人間の人物は描かない(モンスター3体とタクトだけ)
- 見せる前に「ロゴが手本のままか」「3体が手本と同じ見た目か」「字が一字一句合っているか」「下の帯が空いているか」を自分で確かめて一言そえる

■GitHubへ置く(2枚ともできたら、まとめて)
描き直さず・縮めず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/beat-quest-trial/received/
ファイル名: beat-quest-trial-notice-square.png ・ beat-quest-trial-notice-wide.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: ビートクエスト体験版の告知ポスター 正方形と横長(チャッピーで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、2枚を ZIP にして渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。ビートクエスト体験版の告知ポスターを置きました。
置き場所: tools/art-sources/beat-quest-trial/received/(beat-quest-trial-notice-square.png・beat-quest-trial-notice-wide.png)
コミット: (コミットのリンク)
お願い: 正方形 880×880・横長 1000×500 に整えて、ビートクエスト体験版の告知(更新情報・助手の告知)に使ってください。下の空いた帯には、公開日が決まったら日付を入れてください(台帳 r1126-057 の前例・docs/progress/beat-quest-trial-notice-2026-12-15/POSTER-PROMPT.md)。
---
```
