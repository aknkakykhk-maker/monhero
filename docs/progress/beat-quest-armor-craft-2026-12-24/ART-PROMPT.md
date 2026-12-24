# 見分けにくい4品の絵16枚: ぽっけへの頼み文(案)

**社長の OK が出てから出す。** 下の枠の中を、そのまま全部貼る。検査: `node tools/art/chappy-prompt-check.js`

```
ビートクエスト(音楽のRPG)の装備のアイコンを、16枚作ってください。
4つの品を、木・鉄・銀・金の4段階で描きます。

■最初に開いて見る絵(手本)
次の6枚を、自分で GitHub のリンクから開いて見てください。
1枚でも開けなかったら、作り始めずに、どれが開けなかったかを教えてください。
・盾の木 https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/beat-quest-armor/chest-shield-N.webp
・盾の鉄 https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/beat-quest-armor/chest-shield-U.webp
・盾の銀 https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/beat-quest-armor/chest-shield-R.webp
・盾の金 https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/beat-quest-armor/chest-shield-L.webp
・お守り https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/beat-quest-armor/charm-pouch-U.webp
・腕の小道具 https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/beat-quest-armor/arm-tool-U.webp

■絵の調子
・手本と、同じ人が描いた続きに見えること。線の太さ・塗り・質感・影のつけ方をそろえる
・4段階の色と飾りの増え方は、盾の4枚にそろえる(木は素朴・鉄は青い飾り・銀は紫の宝石・金は赤と金の豪華な飾り)
・同じ品の4枚は、形と向きを同じにして、素材と飾りだけを変える
・38px に縮めても、輪郭だけで手本の盾・お守り・腕の小道具と見分けがつくこと

■16枚に共通する決まり
・1024×1024 の正方形。PNG。背景は透明(透過 PNG)。白や単色で塗らない
・1枚に品物を1つだけ。真ん中に置き、まわりに約10%の空きを残す
・人・モンスター・手は描かない。字・数字・ロゴ・署名は入れない
・床の影や、後ろの光の輪は付けない

■16枚の中身(どれも 木・鉄・銀・金 の順に4枚ずつ)
1〜4. 重い盾: 縦に長い、四角く分厚い大盾。上が平らで下が少しとがる。ふちに太い金具とびょう。手本の丸い盾とは、輪郭がはっきり違う
5〜8. 太鼓のばち: 先が丸い太鼓のばち2本を、ななめに交差。持つ所に布を巻く。剣に見えないようにする
9〜12. 鈴のお守り: 丸い鈴が1つ、組みひもの輪に下がっている。鈴が主役で、袋や札は描かない
13〜16. 羽根のお守り: 大きな羽根が1枚、組みひもの輪に下がっている。羽根が主役で、袋や札は描かない

■出し方
・16枚を1枚ずつ描く。全部できたら並べて見せて、線と塗りが手本とそろっているかを自分で確かめる
・私が「OK」と言ったら、描き直さず・縮めず、PNG のまま、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください
・置き場所: tools/art-sources/beat-quest-armor/received/
・ファイル名: 品の名前_段階.png。品の名前は 1から順に bq_armor_heavy / bq_armor_drumstick / bq_armor_bellcharm / bq_armor_feathercharm、段階は 木 N・鉄 U・銀 R・金 L(例: bq_armor_heavy_N.png)
・同じ名前があれば上書きせず、_v2 を付ける
・この場所以外のファイルは、追加・変更・削除しない
・コミットメッセージ: ビートクエストの重い盾・太鼓のばち・鈴と羽根のお守りの絵16枚
・main へ置けなかった時だけ、ZIP にまとめて渡してください
・終わったら、コミットのリンクを見せてください

■最後に
次の形の引き継ぎ文を書いてください。私がクロードへそのまま貼ります。
---
■クロードへの引き継ぎ
ビートクエストの重い盾・太鼓のばち・鈴のお守り・羽根のお守りの絵16枚ができました。
置き場所: tools/art-sources/beat-quest-armor/received/
コミットのリンク: (ここに入れる)
お願い: docs/progress/beat-quest-armor-craft-2026-12-24/README.md の §5 の4品の絵(装備ランクⅠ〜Ⅳ)として入れてください。台帳 r1223-360。
気になった所: (あれば書く)
---
```
