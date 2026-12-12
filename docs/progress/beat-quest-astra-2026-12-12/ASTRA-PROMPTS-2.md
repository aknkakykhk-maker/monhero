# ビートクエスト アストラ(チャッピー)への頼み文 第2弾(2026-12-12 窓口)

社長の選択: 第2章の台本の下書き・図鑑の説明文(装備300)・敵の名前と技の一覧・深層の階のしかけの案。
**1本にまとめた頼み文。** 枠の中をそのまま1つの会話に貼る。4つを順番に作り、1つできるごとにコミットさせる。
届いた物は資料として受け取り、台本は物語の会話、ほかはビート部の装備の会話が確かめてから使う。第2章の台本は社長が全文を読むまでデータに入れない。

```
スマホのカードバトルゲーム「モンスターヒーロー」の音ゲー×RPGのモード「ビートクエスト」の資料を4つ作ってください。どれも文章(Markdown)だけで、絵やコードは要りません。
1つずつ順番に作り、1つできるごとに下の「■GitHubへ置く」でコミットしてから次へ進んでください。途中で止まったら、どこまで置いたかを言ってください。

■まず開いて読む(リポジトリ aknkakykhk-maker/monhero の main)
- 物語の案(世界・章立て・各章のあらすじ・仲間・ゲスト §2〜§5): https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-quest-story-2026-12-11/README.md
- 第1章の台本(書式・口調の手本): https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-quest-story-2026-12-11/ch1-script.md
- ゲームの中のゲームの形(外側の場面・追加のディスク・題の札): https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-quest-story-2026-12-11/frame-plan.md
- 魔王ムーの伏線の決まり: https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-quest-story-2026-12-11/mu-father-plan.md
- キャラの性格の参考(参考だけ・写さない): https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-quest-story-2026-12-11/wof-reference/README.md
- 設計書(章と敵 §C・§E、深層 §C-3): https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-quest-design-2026-12-11/PLAN.md
- 装備の一覧 第1章: https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-quest-gear-ui-2026-12-12/GEAR-BASES.md
- 装備の一覧 第2〜12章: https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-quest-astra-2026-12-12/received/gear-bases-ch2-12.md
- 名前を短くした確かめ: https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-quest-astra-2026-12-12/VERIFIED.md
- 開けなかったら、作り始めずにそう言う

■作るもの
1) 第2章「港町ミナトーン」の台本の下書き(10話)。ファイル名 ch2-script-draft.md
   - 第1章と同じ書式(話し手・表情・場面の文・題の札・始まり/地図の1行/ボスの前/終わり)。各話に題をつける
   - 章の始めに「追加のディスク」が届く外側の場面、章の終わりに外側の場面(短く)。外側では助手は外から遊ぶだけ
   - 口調は第1章の決まりどおり(みゅあ「ぢゃん」「まぢ」・きき「〜でつ」・あつ 文末「笑」など)。魔王ムーの正体は明かさず、伏線を1〜3行ずつ
2) 図鑑の説明文(装備 約300個すべて)。ファイル名 gear-flavor.md
   - id ごとに1〜2行(全角60字まで)の小さなお話。性能や数字は書かない。章の舞台や物語とつながると良い
3) 敵の名前と技の一覧(第2〜12章)。ファイル名 enemies-ch2-12.md
   - 設計書 §E の「いまある絵の色違い・変わり種」と新しい敵9体を使って、章ごとに 手下・エリート・中ボス・章のボスの名前・ひとこと特徴・技の名前2つ
   - 絵の元のモンスター名(例 golem の色違い)も書く
4) 深層「奈落の楽譜庫」の階のしかけの案。ファイル名 abyss-floors.md
   - 10階ごとに変わる決まり(例: 長押しだけの階・ミスすると回復しない階)を20個。得と引き換えを1組にし、音ゲーの叩き方が変わる物を半分以上

■絶対に守ること
- 名前・技・台詞はすべてオリジナル。実在のゲーム・漫画・アニメの作品名・道具名・技名・呪文名・人物名・店名は使わない
- キャラの性格の参考資料は写さない(参考だけ)
- 血・けが・こわすぎる表現は書かない(子どもも遊ぶゲーム)
- 各ファイルの最後に、作った数(話の数・説明文の数・敵の数・しかけの数)を自分で数えて一言そえる

■GitHubへ置く(1つできるごとに)
リポジトリ aknkakykhk-maker/monhero の main ブランチへ、ファイルを追加してコミットしてください。
置き場所: docs/progress/beat-quest-astra-2026-12-12/received/
ファイル名: 上の各ファイル名(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 資料: ビートクエストの<資料の名前>(アストラで作成)
コミットしたら、そのリンクを見せる。置けなかったときだけ、本文をそのまま渡す。

■クロードへの引き継ぎ(4つすべて終わったら、最後にそのままコピーできる文を1つ書く)
---
クロードへ。ビートクエストの資料4つを置きました。
置き場所: docs/progress/beat-quest-astra-2026-12-12/received/(ch2-script-draft.md・gear-flavor.md・enemies-ch2-12.md・abyss-floors.md)
コミット: (コミットのリンクを全部。置けなかった物があれば、その名前)
お願い: 資料として受け取り、第2章の台本は物語の会話へ(社長が全文を読むまでデータに入れない)、ほかはビート部の装備の会話へ回して、実在の作品名が無いか・今の設計と合うかを確かめてから使ってください。台帳に1行足してください。
---
```
