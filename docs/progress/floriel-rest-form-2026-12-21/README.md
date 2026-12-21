# フロリエルは一覧・カード・選ぶ画面で変身前(2026-12-21・社長「全部ちゃんと変身前に直して」)

作り: ふだんの絵(ALL_PLAYER_MONSTERS.Floriel.imgUrl / faceIconUrl)を変身前にし、変身後は formAfterImgUrl / formAfterFaceIconUrl に移した。
変身後を引くのは、攻撃の瞬間(monsterBattleFormSrc・ビートクエスト・モンサクの試合とカットイン)・図鑑の「変身後」・変身後の染めの窓だけ(monsterAfterArtUrl)。
戦い用の縮めた版は変身前が `Floriel`・変身後が `Floriel:after`(make-monster-thumbs.js が formAfterImgUrl から作る)。顔の切り取りは変身前の範囲(元絵と顔アイコンを突き合わせて測った)。
染色のマスク・部位の絵には触っていない。

撮る道具: `node tools/image/shoot-floriel-rest-form.js <フォルダ> [--rev origin/main] --sizes tate,yoko,narrow`
(--rev は、その版と違うファイルだけその版の中身を返して撮る=直す前)

- `compare-tate.jpg` / `compare-temple-tate.jpg` … 左が直す前・右が直した後(縦390)
- 変わった画面: モンサクのベースモン(大きな絵と札)、神殿の「ベースモンを選ぶ」(再生)
- 前から変身前だった画面(変わらないことを確かめた): M/B管理のベースモン一覧・マスモン一覧・モンスター図鑑の一覧・モンスター編成・勇者モンを選ぶ・神殿の限界突破・合体・転生
- 攻撃の瞬間は今までどおり変身後(モンヒロバトル・ビートクエスト・モンサクの試合で確かめた)
