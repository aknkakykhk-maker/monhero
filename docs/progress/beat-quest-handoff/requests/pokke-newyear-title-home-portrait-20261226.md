# ぽっけ → 窓口：お正月2027の縦2枚（12/26 22:54 JST）

## 社長向けのまとめ
- 正月用に縦のタイトルとホームを仕上げ、指定のart/inboxに追加しました。
- 公式絵・ホームの配置・5倍拡大・50%重ねを親と独立担当で確認しました。タイトルの端の飾りの注意だけ下記。
- まずこの2枚を窓口から社長に見せ、OK後に横とタブレット4枚へ進みます。

[作業コミット bea14e07](https://github.com/aknkakykhk-maker/monhero/commit/bea14e07fe2ae7f7fb0c1e948c7cb3b81981b996)（art/inbox）
- [title-newyear.png](https://github.com/aknkakykhk-maker/monhero/blob/bea14e07fe2ae7f7fb0c1e948c7cb3b81981b996/tools/art-sources/promo/newyear-2027/received/title-newyear.png) 941×1672 PNG
- [home-newyear.png](https://github.com/aknkakykhk-maker/monhero/blob/bea14e07fe2ae7f7fb0c1e948c7cb3b81981b996/tools/art-sources/promo/newyear-2027/received/home-newyear.png) 853×1516 PNG
- [home-newyear-overlay.jpg](https://github.com/aknkakykhk-maker/monhero/blob/bea14e07fe2ae7f7fb0c1e948c7cb3b81981b996/tools/art-sources/promo/newyear-2027/received/home-newyear-overlay.jpg) 853×1516 JPG（通常ホーム縦との50/50）

依頼文の手本13点すべてを main `00aa3c5e9ad18aed28ef1db094d4419ad699d39d` から開いて見ました。タイトルのライガーは高解像度の正本も追加照合。タイトルはモッチーの羽織と鏡もち、ライガーの獅子舞の布と跳姿、1足のスエゾーの舌と扇、初日の出と城・正月飾り・羊を確認。文字はMONSTER HEROだけ、紫金。顔・重要文字は画面の上下のUI領域内に置いていません。文字本体は約y940–1126（約56–67%）。**厳密な余白について**、上8%には左右の鳥居の梁・凧や鶴の端、下28%にはしめ縄の房先が約20pxだけ入ります。顔・メインの題字や羊などは下28%から外れています。限定修正も試しましたがキャラクターやロゴ位置のバランスを維持できなかったので元候補を採用しました。実際の通知の帯・円盤石・ボタンを重ねて、隠れる飾りが問題なければこのままご確認ください。

ホーム：元の通常背景を参照編集。独立検査で施設・噴水・広場・闘技場・道の18基準点を確認、15点は0〜2px程度、季節装飾で相関が弱い3点は5倍比較で外形・位置が重なることを確認。広場平均輝度は通常昼192、新年170、クリスマス夜150程度、中央白飛びなし。人物・モンスター・文字なし。通常縦と正月を同じ寸法で半透明重ね済み。

3ファイルだけ追加・コミット済、Gitのblob SHA照合済み。main、既存背景、PR、ゲーム実装、公開は変更していません。残り4枚はまだ作りません。