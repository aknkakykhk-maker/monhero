# ぽっけへの頼み文: モッチーの描き直し(部品8枚+全身1枚)

下の枠の中を、そのままぽっけへ渡す。

```
モンスターヒーローの味方モンスター「モッチー」の絵を、いまの姿と表情のまま、質を上げて描き直してください。
歩く動きを付けるので、体を部品に分けた PNG と、組み上げた全身の PNG を作ります。

■手本(自分で開いて見てください。1つでも開けなかったら、作り始めずにそう言ってください)
- いまのモッチー(姿・表情・色・位置の正本): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/mocchi.png
- 目指す質(線・影・細かさ): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/floriel.png
- 目指す質(丸い体の塗り): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/floriel-base.png
- 色の部位の分け方(赤=体 緑=葉 青=くちばし): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monsters/mocchi-dye-mask.PNG
- 横と後ろの形(背中の葉のつながり): https://github.com/aknkakykhk-maker/monhero/blob/main/tools/art-sources/monsters/mochimaru/model-ref/mochimaru_model_side.png
- 部品の分け方の見本(仮に切った物。形の目安だけ): https://github.com/aknkakykhk-maker/monhero/blob/claude/monster-redraw-20261222/docs/progress/monster-redraw-2026-12-22/parts.png

■変えないこと
- 正面向き・立ち姿・体の比率・目の位置と形・くちばしの形・表情・頭の葉の形。別の姿勢や新しい飾りは足さない
- 色味: 体のピンク #ffd1e2、葉の緑 #96cc6d、くちばしの黄 #ffdd90。面のほとんどをこの色にし、大きく変えない
- 影の色: 体 1段目 #f2b3c9・2段目 #dc93ae、葉 #6b9c4d、くちばし #e5a95f。影は色を濃くするだけでなく、必ず暗くする(染めたときに影が消えないため)

■良くすること
- 外の線は、太さのそろったなめらかな線。色は濃い赤茶。線の内側に白い縁を残さない
- 影は、縁のはっきりした面で2〜3段。にじんだ染み・ギザギザの縁・四角い跡をなくす
- つやは、その部位の色を明るくした色で入れる。お腹にある白い塊のような、真っ白のつやは入れない(目の光だけは白のまま)
- 指・足先・葉のすじ・くちばしの穴まで、形をはっきり

■染色できるようにする決まり
- 色の部位は3つだけ: ①体(頭・胴・腕・足のピンク) ②葉(頭の葉と、股から見える背中の葉の先) ③くちばし。目はどれにも入れない
- 部位の境をはっきり分ける。隣の部位の色を映り込ませない(ピンクの中に緑や黄の照り返しを入れない)
- 1つの部位の中は、同じ色あいの明るい・暗いだけで塗る

■部品(左右は、画面で見た左右)
どれも 2048×2048 の透過 PNG。全身の絵と同じ位置・同じ大きさのまま置き、余白で切り詰めない。
下の番号の順に(1がいちばん奥)重ねると、全身の絵とぴったり同じになるようにする。
1 mocchi-tail.png  背中の葉の先(股の間から見える緑)。上へ 140px ほど、体に隠れる所も描く
2 mocchi-leg-l.png  左の足。付け根を上へ 160px ほど、体に隠れる所も丸く描く
3 mocchi-leg-r.png  右の足。同じ
4 mocchi-body.png  胴。腕の裏・足の裏で隠れる所も塗り、左右の外の線を肩から腰までつなげる。首は頭の裏へ 160px ほど伸ばす
5 mocchi-arm-l.png  左の腕。肩を丸くし、胴に重なる余りを 80px ほど付ける。脇に隠れる側の線も描く
6 mocchi-arm-r.png  右の腕。同じ
7 mocchi-head.png  頭(顔と頭の葉)。あごの下まで1つの丸い形で描く
8 mocchi-head-blink.png  7と同じ頭で、目だけ閉じた物(まばたき用。全身の重ねには入れない)
全身 mocchi-full.png  1〜7を重ねた物。2048×2048 の透過 PNG
- つなぎ目の余りは、隣の部品と同じ色で塗る。つなぎ目の端に、濃い線や影を入れない(動かすと線が見えてしまう)
- 足を上げる・腕を振る・頭を傾けるを試して、すき間や段差が出ないことを確かめてください

■背景
- 背景は透明(透過 PNG)。白や単色で塗らない。地面の影・光・文字は入れない

■置き方
- 描き直さず・縮めず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください
- 置き場所: tools/art-sources/monster-redraw/mocchi/received/
- ファイル名は上のとおり。同じ名前があれば上書きせず、_v2 を付ける
- この場所以外のファイルは、追加・変更・削除しない
- コミットメッセージ: モッチーの描き直し: 部品8枚と全身(ぽっけ)
- 終わったら、コミットのリンクを見せてください。置けなかったときだけ ZIP で渡してください

■最後に
「■クロードへの引き継ぎ」という節を作り、そのまま貼れる文を --- で囲んで書いてください。
入れること: 置き場所・コミットのリンク・ファイルの一覧と重ねる順・全身とずれている部品があればその名前・
お願い(モデルくんが組み立てて、染色マスク・待機・歩きを作る。まだ公開しない)
```
