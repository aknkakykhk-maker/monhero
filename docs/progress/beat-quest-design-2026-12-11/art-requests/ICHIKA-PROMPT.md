# ビートクエスト イチーカの全身の表情8枚の頼み文(チャッピー用・2026-12-12 窓口)

使う所: ビートクエストの劇中のイチーカ(章9 霧の墓所の墓守・劇中のみゅあの母の親友。frame-plan.md §3b)。会話の場面で、助手と同じ8表情を切り替えて出す。
元の絵はモンスターのスネグーラチカ(社長 2026-12-12「イチーカの元絵はモンスターのスネグーをもとに全身8表情を作らせるプロンプトにして」)。
**ビートクエスト用の顔アイコンは、受け取った全身の絵からこちら(クロード)で切り出す**(チャッピーには頼まない)。
1つの会話で8枚まとめて頼む(同じ人物の顔立ちをそろえるため)。下の枠の中をそのままコピーしてチャッピーへ貼る。

できた絵の置き場所: `tools/art-sources/beat-quest/received/guests/ichika/`。受け取ったら、そのまま入れず `monster-hero/images/CLAUDE.md` の手順で入れる。

```
スマホのカードバトルゲーム「モンスターヒーロー」の音ゲー×RPGのモード「ビートクエスト」に出る人物「イチーカ」の、全身の表情の絵を8枚作ってください。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- イチーカの元の絵(このモンスター「スネグーラチカ」の絵をもとにする。顔・髪・服・色・頭身・塗りをそのまま受け継ぐ): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/SNEGUROCHKA.PNG
- 同じモンスターの顔のアップ(顔立ちを合わせる): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monster-icons/face/snegurochka.png
- 全身の表情違いの手本(このゲームの助手の全身の絵。8表情の出し分け方をまねる): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/assistant/fullbody/atsu__happy.webp
- もう1枚: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/assistant/fullbody/atsu__troubled.webp
  元の絵のスネグーラチカと同じ人物・同じ塗り・同じ線のまま、表情としぐさだけを変える
- 開けなかったら、作り始めずにそう言う

■人物: イチーカ
- 元の絵のスネグーラチカそのままの姿(描き変えない。別人にしない)
- 劇中では、霧の墓所で墓守をしている静かでやさしい女性。亡くなった親友のことを思いながら、消えた人をずっと信じて待っている。落ち着いていて、少しさみしげ

■8枚の表情(ファイル名と中身)
1. ichika__normal.png ふだんの顔。おだやかに少しほほえむ
2. ichika__happy.png うれしそうに笑う
3. ichika__wink.png 片目をつぶって、いたずらっぽく笑う
4. ichika__surprise.png 目を丸くして驚く
5. ichika__troubled.png 眉を下げて困る
6. ichika__angry.png むっと怒る(こわすぎない)
7. ichika__crying.png 涙をこぼして泣く(悲しい涙。顔はくずしすぎない)
8. ichika__excited.png 目を輝かせてはしゃぐ
- 8枚とも、同じ服・同じ髪型・同じ大きさ・同じ向き・同じ位置で、表情と手のしぐさだけを変える

■絵の決まり
- 全身。頭のてっぺんから足の先まで全部入れる(切れないように)
- 縦長。元の絵と同じ 1024×1536 くらい。人物は真ん中に、まわりに少し余白
- 背景は透明(透過 PNG)。白や単色で塗らない。影・地面・文字は入れない
- 顔がはっきり見えるように描く(あとで顔の所だけを切り出して、顔アイコンにも使う)

■絶対に守ること(1つでも外れたら作り直す)
- 元の絵(スネグーラチカ)と同じ人物・同じ雰囲気(塗り・線)。写真風・3D風にしない
- 8枚で顔立ち・服・大きさ・位置がそろっていること
- 文字・ロゴ・サインを入れない。背景は透明
- 血・けがは描かない(子どもも遊ぶゲーム)
- 見せる前に「元の絵と同じ人物か」「背景が透明か」「頭から足まで入っているか」「8枚で顔と位置がそろっているか」を自分で確かめて一言そえる

■GitHubへ置く
描き直さず・縮めず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: tools/art-sources/beat-quest/received/guests/ichika/
ファイル名: 上の8つ(ichika__normal.png など。アンダースコアは2つ)。同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない
コミットメッセージ: 素材: ビートクエストのイチーカ 全身の表情8枚(スネグーラチカが元・チャッピーで作成・加工なし)
終わったら、コミットのリンクを見せる。GitHub に置けなかったときだけ、8枚を ZIP にして渡す

■クロードへの引き継ぎ
最後に、次の形の文を、--- で囲んでそのまま貼れるように書いてください。
---
ビートクエストのイチーカの全身の表情8枚(スネグーラチカが元)をチャッピーで作り、main に置きました。
置き場所: tools/art-sources/beat-quest/received/guests/ichika/(ichika__normal / happy / wink / surprise / troubled / angry / crying / excited)
コミット: (コミットのリンク)
お願い: monster-hero/images/CLAUDE.md の手順で、そのまま入れずに形だけそろえて(透過の縁を確かめる・画質は下げない)、ビートクエストの会話でイチーカの8表情として使えるように入れてください。顔アイコンは、この全身の絵からクロードが切り出してください(8表情ぶん)。台帳 r1211-047 追記(事件簿の人物を劇中に使う)の続きです。
---
```
