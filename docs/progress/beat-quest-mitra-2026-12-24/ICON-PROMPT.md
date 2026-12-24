# アクセサリーの絵6枚: ぽっけへの頼み文(下書き)

設計が決まってから渡す。下の枠の中を、そのまま全部貼る。検査: `node tools/art/chappy-prompt-check.js`

```
ビートクエスト(音楽のRPG)のアクセサリーのアイコンを、6枚作ってください。

■最初に開いて見る絵(手本)
次の4枚を、自分で GitHub のリンクから開いて見てください。
1枚でも開けなかったら、作り始めずに、どれが開けなかったかを教えてください。
・小袋のお守り https://github.com/aknkakykhk-maker/monhero/blob/main/tools/art-sources/beat-quest-armor/received/bq_armor_charm_pouch_N.png
・宝石のお守り https://github.com/aknkakykhk-maker/monhero/blob/main/tools/art-sources/beat-quest-armor/received/bq_armor_charm_jewel_N.png
・腕輪 https://github.com/aknkakykhk-maker/monhero/blob/main/tools/art-sources/beat-quest-armor/received/bq_armor_arm_bangle_N.png
・腕の布 https://github.com/aknkakykhk-maker/monhero/blob/main/tools/art-sources/beat-quest-armor/received/bq_armor_arm_band_N.png

■絵の調子
・手本と、同じ人が描いた続きに見えること。線の太さ・塗り・木や革や金属の質感・影のつけ方をそろえる
・小さく表示しても、形だけで何か分かること。細かい飾りは少なく

■6枚に共通する決まり
・1024×1024 の正方形。PNG。背景は透明(透過 PNG)。白や単色で塗らない
・1枚に品物を1つだけ。真ん中に置き、まわりに約10%の空きを残す
・人・モンスター・手は描かない。字・数字・ロゴ・署名は入れない
・床の影や、後ろの光の輪は付けない

■6枚の中身
1. 結びひも: 緑と生成りの2色の組みひも。真ん中で丸い結び目になっている。はしに小さな木の玉
2. 砂時計: 木の枠の小さな砂時計。砂は金色。枠に革ひも
3. 革の水筒: 茶色の革の丸い水筒。木の栓。肩ひもは短く巻いてある
4. 真ちゅうの音叉: 二又の音叉。持つ所に緑の布が巻いてある
5. 重りの腕当て: 革の腕当て。鉄の丸い重りが3つ、横に並んで付いている
6. 白い羽根飾り: 白い羽根が3枚、扇の形に重なる。根元を金具と緑の布で留めてある

■出し方
・6枚を1枚ずつ描く。全部できたら並べて見せて、線と塗りが手本とそろっているかを自分で確かめる
・私が「OK」と言ったら、描き直さず・縮めず、PNG のまま、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください
・置き場所: tools/art-sources/beat-quest-accessory/received/
・ファイル名: bq_acc_cord.png / bq_acc_hourglass.png / bq_acc_flask.png / bq_acc_fork.png / bq_acc_weight.png / bq_acc_feather.png
・同じ名前があれば上書きせず、_v2 を付ける
・この場所以外のファイルは、追加・変更・削除しない
・コミットメッセージ: ビートクエストのアクセサリーの絵6枚
・終わったら、コミットのリンクを見せてください

■最後に
次の形の引き継ぎ文を書いてください。私がクロードへそのまま貼ります。
---
■クロードへの引き継ぎ
ビートクエストのアクセサリーの絵6枚ができました。
置き場所: tools/art-sources/beat-quest-accessory/received/
コミットのリンク: (ここに入れる)
お願い: docs/progress/beat-quest-mitra-2026-12-24/GEAR-GAPS.md の6つの品のアイコンとして入れてください。台帳 r1223-237。
気になった所: (あれば書く)
---
```
