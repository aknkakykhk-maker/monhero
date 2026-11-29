# 事件簿の12年前の人5人の絵を入れた(2026-11-29)

社長がチャッピーで作った全身と顔の10枚(原本 `tools/art-sources/promo/xmas-2026/received/past-cast/`・コミット 8ad0ed5)を、
過去編・もしもの道・上書きの聖夜で名札だけだった人の立ち絵にした。依頼の元: `../art-requests/README.md` の P1〜P3・P6。

## 入れた物

| 人 | 台本の名札 | 配信用の絵(`monster-hero/images/story-guests/`) | 形 |
| --- | --- | --- | --- |
| カノン | カノン | `kanon_full.png` / `kanon_face.png` | 全身 500×1563・顔 1003×1003 |
| 12年前の小さな子 | 幼いきゅうこ | `kyuko_child_full.png` / `kyuko_child_face.png` | 全身 437×1168・顔 1003×1003 |
| 12年前の主人 | 祖父 | `grandfather_full.png` / `grandfather_face.png` | 全身 780×1687・顔 1003×1003 |
| 12年前のももすけ | 幼いももすけ | `momosuke_child_full.png` / `momosuke_child_face.png` | 全身 483×1250・顔 1003×1003 |
| ももすけの母 | ももすけの母 | `momosuke_mother_full.png` / `momosuke_mother_face.png` | 全身 544×1651・顔 1003×1003 |

- 画質は下げていない(縮小なし)。全身は透けの余白(透け具合1の点だけ)を切っただけ。顔は黒羽・白瀬と同じく、目が真ん中ほどに来る寄りで切り出しただけ
- 子ども2人は元の絵でも大人の7〜8割の背で描かれているので、立ち絵の置き方 `XMAS_NOVEL_MARKS` の `s`(0.76・0.8)でその比のまま小さく出す
- 起動時の読み込み(`index.html`)には入っていない。読む画面で、その行が来たときに読む(先読みも台詞の数行前から)

## 出し方

- 人物の表: `79-xmas-novel-engine.jsx` の `XMAS_NOVEL_SPEAKERS_EXTRA` に5人(`past: true`)と、名札 → 人の表 `XMAS_NOVEL_PAST_FIGURES`
- 台本は名札(`n`)のまま。画面の `xmasNovelRowWho` が、**その行の背景が「12年前」のときだけ**名札から絵を引く(名札の文字はそのまま)。
  初めて出る行には、ほかの人と同じく名札が浮かぶ
- 12年前の場面の色は今の「過去の色」(`past`。背景にセピアをかぶせ、立ち絵はそのまま)に合わせた。黒羽・白瀬が過去編に出るときと同じ
- 過去編 C12-6 の朝の雪原の行に〔遺体:カノン〕〔血なし〕を足した。カノンの全身を真っ黒にした影が横たわる(凍えて亡くなった場面なので血は出さない)。
  遺された影(図鑑)の「12年前の人」の頁も同じ影の写真になる(名前は「12年前の人」のまま・顔は出さない)

## ネタバレの線

- 幼いきゅうこの絵は12年前の場面だけ。第4章の写真の手がかり「ローズ色の髪の写真」(4-1-6c)は文字だけのまま(止め絵 12)
- 人物調書・予告編(イベントの画面)・遺された影の顔には使わない
- 見張り: `node tools/novel/xmas-novel-check.js` の 5(名札の絵が過去編・もしもの道 IF2・上書きの聖夜 UW の外で出ない / 今の場面では幼いきゅうこの絵が出ない /
  手がかりに人物の絵が無い / 人物調書・遺された影・イベントの画面・地図・エンドの棚で `kyuko_child` を使っていない / 絵のファイルがそろっている)

## 突き合わせ表(iPhone 縦 390×844・横 844×390 で撮った止め絵。半分に縮めて置いた)

撮り方: `node tools/novel/xmas-novel-shots.js <出力> --past-cast` / 図鑑は `node tools/novel/xmas-novel-deaths-shots.js <出力>`

| # | 場面 | 行 | 出る人 | 縦 | 横 | 見た所 |
| --- | --- | --- | --- | --- | --- | --- |
| 01 | 過去編 C12-1 | 12-1-4 | カノン | [縦](01-kanon-tate.jpg) | [横](01-kanon-yoko.jpg) | 全身の上半分。オルゴールを持つ手まで見える。名札「カノン」 |
| 02 | 過去編 C12-1 | 12-1-6 | 幼いきゅうこ | [縦](02-kyuko-child-tate.jpg) | [横](02-kyuko-child-yoko.jpg) | 大人より小さく出る。頭が上の帯から離れている |
| 03 | 過去編 C12-2 | 12-2-5 | 祖父 | [縦](03-grandfather-tate.jpg) | [横](03-grandfather-yoko.jpg) | ランプと顔が入る。客室の背景にセピア |
| 04 | 過去編 C12-5 | 12-5-2 | 幼いももすけ | [縦](04-momosuke-child-tate.jpg) | [横](04-momosuke-child-yoko.jpg) | 小さく出る。くまのぬいぐるみまで見える |
| 05 | 過去編 C12-5 | 12-5-4 | ももすけの母 | [縦](05-momosuke-mother-tate.jpg) | [横](05-momosuke-mother-yoko.jpg) | マフラーと手元まで |
| 06 | 過去編 C12-6 | 12-6-1 | カノンの影 | [縦](06-kanon-body-tate.jpg) | [横](06-kanon-body-yoko.jpg) | 真っ黒の影が雪の上に横たわる。血なし。文字の枠に重ならない |
| 07 | もしもの道 IF2-1 | IF2-1-3 | 祖父 | [縦](07-if2-grandfather-tate.jpg) | [横](07-if2-grandfather-yoko.jpg) | 12年前の階段(ろうそく)の背景 |
| 08 | もしもの道 IF2-3 | IF2-3-3 | カノン | [縦](08-if2-kanon-tate.jpg) | [横](08-if2-kanon-yoko.jpg) | 12年前のホール |
| 09 | 上書きの聖夜 UW-2 | UW-2-3 | 祖父 | [縦](09-uw-grandfather-tate.jpg) | [横](09-uw-grandfather-yoko.jpg) | — |
| 10 | 上書きの聖夜 UW-5 | UW-5-14 | 幼いきゅうこ | [縦](10-uw-kyuko-child-tate.jpg) | [横](10-uw-kyuko-child-yoko.jpg) | — |
| 11 | 上書きの聖夜 UW-8 | UW-8-12 | ももすけの母 | [縦](11-uw-momosuke-tate.jpg) | [横](11-uw-momosuke-yoko.jpg) | — |
| 12 | 第4章 C4-1 | 4-1-6c | (絵を出さない) | [縦](12-photo-clue-tate.jpg) | [横](12-photo-clue-yoko.jpg) | 写真の手がかりは文字の札だけ。小さな子の絵は出ない |
| 13 | 遺された影 | C12-6 | 12年前の人 | [縦](13-deaths-kanon-tate.jpg) | [横](13-deaths-kanon-yoko.jpg) | 名前は「12年前の人」のまま、影の写真だけカノンの形 |

## 気づいたこと(今回は直していない)

- 遺された影の頁を横で開くと、写真の影が上にはみ出して大きく切れる。黒羽の頁(C3-1)でも同じで、今回より前からの作り。直すなら図鑑の写真の大きさの計算(`79-xmas-novel-deaths.jsx`)
