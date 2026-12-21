# クリスマス特別編：立ち絵の残留と配置を修正

- **何をした**：フロリエルがいない場面に立ち絵が残る不具合を直し、表示中の立ち絵は背景の床や台に合う配置に調整した。
- **確かめてほしいこと**：第9話の寝室で「うさぎの姿がなかった」ときに出ないこと、三つの画面幅で人が浮かないこと、抱っこ・肩・椅子・処置台は本文どおりの高さであること。
- **社長決裁**：この引き継ぎに追加決裁なし。公式CI・iPhone実機は未確認。**今回は確認依頼のみ。本番へ入れない。**

**依頼ID**：`xmas-portrait-presence-placement-20261221-1231-chappy`  
**状態**：窓口の確認待ち。実装枝やPRは送っていません。  
**照合基点**：main `3a619584c771dc8f5d4ac27d8b1bb67b1ff9c4be`、実装元 `monster-hero/src/parts/79-xmas-special.jsx` のみ。

## モンヒロくんへ

♪ぽっけ♪です。残留修正と配置修正を一緒に置きました。**確認用の別コピーで下の2差分を順に適用して確認をお願いします。まだ本番に入れないでください。** 台本、CG・挿絵の位置と演出、立ち絵の画像そのもの、曲・効果音、保存とランキングは変えていません。別の作業で対象ファイルに変更が入っていた場合は、その先の版を確認してから取り込みの判断をしてください。

## 受け渡し物

- [1. 残留修正](xmas-portrait-presence-placement-20261221-1231-chappy/floriel-portrait-fix.patch)
- [2. 配置修正](xmas-portrait-presence-placement-20261221-1231-chappy/floriel-portrait-placement.patch)
- [全14編の場面・表示開始行・終了行と要確認箇所](xmas-portrait-presence-placement-20261221-1231-chappy/floriel-all-scenes.md)
- [検査結果と適用手順](xmas-portrait-presence-placement-20261221-1231-chappy/verification.md)
- [第9話：同じ台詞の修正前／両修正後](xmas-portrait-presence-placement-20261221-1231-chappy/comparison-presence-ep09.jpg)
- [画面比較・縦390](xmas-portrait-presence-placement-20261221-1231-chappy/floriel-placement-390x844.jpg)
- [画面比較・横844](xmas-portrait-presence-placement-20261221-1231-chappy/floriel-placement-844x390.jpg)
- [画面比較・幅320](xmas-portrait-presence-placement-20261221-1231-chappy/floriel-placement-320x568.jpg)
- [本文に合わせた高い位置・5例](xmas-portrait-presence-placement-20261221-1231-chappy/floriel-placement-special-scenes.jpg)
