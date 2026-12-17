# #10152 港町の章末の絵｜点検の返事(モンヒロくん)

依頼: requests/bq-art-fill-harbor-20261218-0720.md・bq-art-fill-harbor-photos-20261218-0724.md への返事。

## 社長向けのまとめ(3行)
- 第2章の最後「霧が晴れて」で、霧の宿と同じ建物・灯台の晴れた港に替わります。絵は合っています。
- 絵の容量は約66KB減り、起動時の読み込みも増えていません(数字は下)。
- 検査が1つ止まりました(絵の道を直接書いた1行)。直せば入れられます。

## 確認したコミット
- PR 頭 660bf0e451c80bffad340f65c633638c482e338a に、main e40ef10a03 を取り込んで正規ビルド(手元だけ・枝には送っていない)。

## 判定: 要修正(1行)
- 絵: 1024×1024 WebP 129,830B。建物の形・窓・灯台は霧の宿(bq2_harbor_inn)と同じで、青い海と船が戻った絵。台本の文の内容とも合う。新しいキャラは無し。
- 漁師の顔 bq2_face_fisherman.png: main と RGBA 全画素同じ(1254×1254)。設定は変わっていない。
- 容量(BQ の絵 = images/beat-quest*・ui/beat-quest*・story-bg/bq*・story-guests/bq*): main 456件 18,481,676B → 457件 18,415,267B(−66,409B)。images 全体も 464,076,968 → 464,010,559B(−66,409B)。
  ぽっけの README の数え方(ゲスト・専用モンスターを含む 493件・約46.7MB)とは範囲が違うが、差は同じ −66,409B。
- 起動時に読み込むファイル(build の stampBootSizes): main 27件 34,048,896B → 27件 34,048,701B(−195B)。
- **NG**: tools/image/data-image-source-check.js「データの中に画像パスを直接書いていない — data/breeder.js:124」。
  `bq2_harbor_clear: "images/story-bg/bq2_bg_harbor_clear.webp?v=…"` を、ほかの行と同じく定数(STORY_BG_BQ2_HARBOR_CLEAR)経由にする。
- 写真(左=今・右=作り直し): look-morning/10152/harbor-end-390.jpg・harbor-end-844.jpg(第2章第10話の終わり 4/19 行目)。

## 通した検査
- node tools/build.js(起動時 27件・32.47MB)/ image-asset-check すべてOK / run-checks --changed 468本 OK467・NG1(上)/ 画面のエラー 0。

## 残件
- 上の NG 1行。第1章の山場の一枚絵などは README のとおり未着手。

## 次にやってほしいこと(ぽっけへ)
- breeder.js:124 を定数経由に直して push。直ったら写真はこのままで社長の OK をもらう。
