# 続きのメモ(イッシンくん・2026-12-22)

枝: `claude/all-screens-refresh-20261222`(PR はまだ・印は切)

## いまの所
- 社長OK: A組・E組(E1〜E4)・設定の頭の絵(残す。+0.5MB はこの画面だけの例外)
- 2a9ef028 の検査: 458本中457本 OK。NG は assistant-life-home-layout(main でも落ちる)だけ
- 品物の絵は、石の刻印をやめて「物ごとに作りこむ」に変更(社長 12/22)。`tools/ui/item-models/`(Blender の部品 bpy)で立体に作り、描き出す
  - 見本8個: `A5-item-models.webp`・棚に並べた所: `A5-shop.webp`(画面に絵を重ねた写真で、ゲームにはまだ入れていない)。小さい webp にするのは `node tools/ui/item-models/small.js <描いた所> <出す所>`。社長のOKはまだ。OKが出てから残りへ広げる
  - 使い方: リポジトリの外に venv を作り `pip install bpy==5.3.1`。`ITEM_OUT=<出力> PX=480 SPP=56 python items.py <id …>`(1個 25〜40秒)
  - 店に並ぶ残り8個(超越の書・リセット券・重トレーニング・スキップ序〜極・染色もどき)も items.py にある
  - 部品の名前 `ItemSeal` と使い方は変えない。中身(`itemCarveArt` の SVG)を webp に差し替える。値段の横の小さい印は `MarketCoin` のまま

## 残り
1. 見本の写真(大きくした所・ダイヤショップに並べた所)を窓口へ → OK なら56種へ。大きさは 1個 216px ほどの webp にして、重さを本番以下に
2. ItemSeal に無い物(ナフダくんから): beatPoint / breederPoint / breederXp / cardPackTicket / soul_crystal / transcend_fruit_species_<種族>。下絵は枝 claude/refresh-b-profile-20261222 の tools/art-sources/home-refresh/item-art-draft.js
3. main を取り込む(changelog.js・help.js がぶつかる。help.js は、main がレイドの箇条に足した「電波が弱くて段階の様子が読めない間は…」の1行を、移した先にも足す)。そのあと各組(B ナフダ・F キョクメン・パック・オイワイ・D ギシキ)へ取り込みをお願いする
4. マーケット入口に「MFバトルカード」の板(スミズミくんの枝が main に入ってから)
5. クラシックの戦いの最中(セイトンくんのタクティクスの形が決まってから)
6. M/B管理から開いた「マスモンの画面」の石の混ざり(ミガキくんの data-msx-wood の案)・帰還の窓の枠(オチナイくん2)・ShrunkArt を <img> に替えるか(ナフダくんの RfbArt)
