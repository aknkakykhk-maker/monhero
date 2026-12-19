# 名前付きの装備12品と助手のお守り4品の専用の絵 160枚(チャッピーへの頼み文)

**要る枚数: 16品 × 10枚 = 160枚**(1品につき、レア度の4枚 N・U・R・L と、位の6枚 t05〜t10。ききのリボンと同じ形)。
チャッピーには 1品(10枚)ずつ頼む → 16回。

社長 2026-12-19 朝(窓口経由)「防具とアクセのへん先に終わらせたい」。モンヒロビートのダンジョン(と、ビートクエストの防具・アクセ)で出る名前付きの装備12品と、助手のお守り4品は、いまモンスターや助手の顔の絵を代わりに使っている。専用の絵にする。
手本: ききのリボンの頼み文(#10125・`assistant-accessory-2026-12-17/CHAPPY-KIKI-RIBBON-PROMPT.md`)と、防具・アクセの位の頼み文(`beat-quest-equip-rank-2026-12-17/CHAPPY-ART-PROMPT.md`)。
下の「---」から「---」までを、そのままチャッピー(ワーク)に貼る。

## 品の一覧(コードの品の id = ファイル名の名前)

| 品 | id | 枠 | 元になる子 |
| --- | --- | --- | --- |
| もち肌の腕輪 | mochi_band | 腕 | モッチー |
| 二刀の鍔 | zan_guard | 腕 | ザン |
| 雷の爪 | tiger_claw | 腕 | ライガー |
| ほお袋の巾着 | ham_pouch | お守り | ハム |
| ミーアの歌譜 | mia_score | お守り | ミーア |
| 緑の影のかけら | green_shard | お守り | プラント |
| 霧の葉 | oboro_leaf | お守り | オボロゲソウ |
| 黒い鏡 | monol_mirror | お守り | モノリス |
| ピクシーの羽飾り | pixie_feather | 胸 | ピクシー |
| 大目玉のレンズ | suezo_lens | 胸 | スエゾー |
| 欠けた番人の冠 | guard_crown | 胸 | ゴーレム |
| 番人の石の胸当て | golem_plate | 胸 | ゴーレム |
| みゅあのお守り | charm_mua | お守り | 助手 みゅあ |
| ききのお守り | charm_kiki | お守り | 助手 きき |
| もものお守り | charm_momosuke | お守り | 助手 もも |
| あつのお守り | charm_atsu | お守り | 助手 あつ |

受け取ったら: 今の防具・アクセの絵と同じくゲーム用に軽くし(`images/accessory/<id>-N.webp` 〜 `-t10.webp`)、`39-rhythm-dungeon.jsx` の `art` と `39-beat-quest-gear-ui.jsx` の `BQG_ITEM_OWN_ART` に足す。

---

スマホのカードバトルゲーム「モンスターヒーロー」の中の音楽ゲームで使う、装備(アクセサリー・防具)のアイコンの絵を作ってください。
名前の付いた特別な装備が16品あり、それぞれ10枚(レア度の4枚と、位の6枚)、全部で160枚です。1品(10枚)ができるごとにコミットして見せてください。私が「次へ」と言ったら次の品へ進んでください。

■まず手本を自分で開いて見てください(添付はしません。リポジトリ aknkakykhk-maker/monhero の main)
- 同じ作りの先例「ききのリボン」(10枚の並びの手本):
  https://github.com/aknkakykhk-maker/monhero/blob/main/tools/art-sources/assistant-accessory/received/bq_acc_kiki_ribbon_N.png
  https://github.com/aknkakykhk-maker/monhero/blob/main/tools/art-sources/assistant-accessory/received/bq_acc_kiki_ribbon_L.png
  https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/accessory/kiki-ribbon-t05.webp
  https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/accessory/kiki-ribbon-t10.webp
- 防具の絵柄(大きさ・線・明るさをそろえる): https://github.com/aknkakykhk-maker/monhero/blob/main/tools/art-sources/beat-quest-armor/received/bq_armor_chest_shield_L.png
- 品ごとの「元になる子」の絵は、下の品の一覧にリンクがあります
開けなかったら、作り始めずにそう言ってください。

■10枚の作り(どの品も同じ)
- レア度の4枚は、形は同じで素材と飾りだけで差を付ける(ききのリボンと同じ): N ふつう=素朴な素材 / U レア=青い金属の留め具 / R エピック=紫の宝石 / L 伝説=金の縁と光
- 位の6枚(5〜10の位)は「色を変えるだけ」「素材を塗り替えるだけ」は不可。位ごとに輪郭・大きさ・飾りの形を変え、位が上がるほど大きく豪華に見えること。ただし同じ品と分かる軸(品の種類・向き・置き方)は N〜L と同じにする
  - 5の位: 金の名品(金に宝石と細かい彫り) / 6の位: ミスリル(青白く光る魔法の銀) / 7の位: 竜(竜の骨・鱗・牙) / 8の位: 星鉄(濃い紺の金属に星の粒) / 9の位: 暁(朝焼けの橙と金・ほのかに光る) / 10の位: 響き(白金に音符・波紋・鈴の飾り・いちばん豪華)
- 1枚に1つの品だけを、正方形(1024×1024 以上)の真ん中に大きく描く。人物・モンスターそのもの・文字・枠・背景の模様・影の床は入れない(モンスターや助手は「らしさ」を品の形・色・模様に写すだけ)
- **背景は透明(透過 PNG)。白や単色で塗らない。**(切り抜いてゲームの札に乗せるため)
- 画面では約60px で見える。小さくしても形が分かる、はっきりした輪郭にする
- ファイル名: bq_named_<品の名前>_<N・U・R・L・t05〜t10>.png(例: bq_named_mochi_band_N.png・bq_named_charm_atsu_t10.png)

■品の一覧(この順に1品ずつ。<品の名前> はファイル名に使う英字)
1. mochi_band「もち肌の腕輪」(腕の装備): もちもちの白桃色の丸い腕輪。モッチーの頭の葉っぱの飾り。元の子 https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monster-icons/face/mocchi.png
2. zan_guard「二刀の鍔」(腕の装備): 刀の鍔を2つ重ねた腕の守り。ザンの二刀流らしく左右対の形。元の子 https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monster-icons/face/zan.png
3. tiger_claw「雷の爪」(腕の装備): 青白い雷をまとう獣の爪の籠手。ライガーの毛並みと稲妻。元の子 https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monster-icons/face/tiger.png
4. ham_pouch「ほお袋の巾着」(お守り): 丸くふくらんだ紐つきの巾着袋。ハムのほお袋のようにぱんぱん。元の子 https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monster-icons/face/ham.png
5. mia_score「ミーアの歌譜」(お守り): 巻いた楽譜(リボンで留めた譜面)。ミーアの色と音符。元の子 https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monster-icons/face/mia.png
6. green_shard「緑の影のかけら」(お守り): 緑の影が中で揺れる、欠けた結晶のかけら。元の子 https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monster-icons/face/plant.png
7. oboro_leaf「霧の葉」(お守り): 薄い霧をまとった一枚の葉。オボロゲソウの色。元の子 https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monster-icons/oboro.png
8. monol_mirror「黒い鏡」(お守り): 黒い石板のような手鏡。表面に跳ね返す光。元の子 https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monster-icons/monol.png
9. pixie_feather「ピクシーの羽飾り」(胸の装備): 妖精の羽根を束ねた胸飾り。ピクシーの羽の色。元の子 https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monster-icons/face/pixie.png
10. suezo_lens「大目玉のレンズ」(胸の装備): 首から下げる、大きな目玉の形のレンズ。スエゾーの黄色と目。元の子 https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monster-icons/face/suezo.png
11. guard_crown「欠けた番人の冠」(胸の装備): 一部が欠けた、古い石と金の冠。ゴーレムの石の質感。元の子 https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monster-icons/face/golem.png
12. golem_plate「番人の石の胸当て」(胸の装備): 厚い石の板を組んだ胸当て。11 と同じゴーレムの石だが、冠ではなく胴の防具。元の子 https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/monster-icons/face/golem.png
13. charm_mua「みゅあのお守り」(お守り): 紐つきの守り袋。みゅあの髪飾りや服の模様を袋の柄にし、合い色はピンク #f472b6。元の子 https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/assistant/fullbody/mua.webp
14. charm_kiki「ききのお守り」(お守り): 13 と同じ守り袋の形で、ききの模様。合い色は薔薇の赤 #f43f5e(ききのリボンとは別の品なので、リボンそのものにしない)。元の子 https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/assistant/fullbody/kiki.webp
15. charm_momosuke「もものお守り」(お守り): 13 と同じ守り袋の形で、ももの模様。合い色は薄桃 #f9a8d4。元の子 https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/assistant/fullbody/momosuke.webp
16. charm_atsu「あつのお守り」(お守り): 13 と同じ守り袋の形で、あつの模様。合い色は赤 #ef4444。元の子 https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/assistant/fullbody/atsu.webp
- 13〜16 の4品は、袋の形をそろえ、柄と色でだれのお守りか分かるようにしてください

■できた絵の置き場所(必ず)
- 描き直さず・縮めず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
- 置き場所: tools/art-sources/beat-quest-named-gear/received/(ファイル名は上の決まりどおり)
- 同じ名前があれば上書きせず、名前の最後に _v2 を付けてください。
- この場所以外のファイルは、追加・変更・削除しないでください。
- コミットは1品ごとに1回(16回・1回10枚)。コミットメッセージ: 「名前付きの装備の絵 <品の名前> 10枚(受け取り)」
- 終わるたびに、コミットのリンクを見せてください。main へ置けなかったときだけ、その10枚を ZIP にしてください。

■最後に、クロードへそのまま貼れる引き継ぎ文を書いてください
「■クロードへの引き継ぎ」の節に、次の3つを `---` で囲んで書いてください(16品目が終わったとき。途中で止まったときは、そこまでの分で)。
- 置き場所と枚数
- コミットのリンク(品ごと)
- お願い: 「ダンジョンとビートクエストの名前付きの装備12品・助手のお守り4品の専用の絵に使ってください(レア度と位で引く・ききのリボンと同じ形)。今の防具・アクセの絵と同じくゲーム用に軽くして、写真を社長に見せてください。台帳に1行」

---
