# 続きのメモ(イッシンくん・2026-12-22)

枝: `claude/all-screens-refresh-20261222`(PR はまだ・印は切)

## いまの所
- 社長OK: A組・E組(E1〜E4)・設定の頭の絵(残す。+0.5MB はこの画面だけの例外)
- 2a9ef028 の検査: 458本中457本 OK。NG は assistant-life-home-layout(main でも落ちる)だけ
- 品物の絵61枚は、立体で作り込んだ物に替えて入れた(d00f94b9)。道具は `tools/ui/item-models/`。リポジトリの外に venv を作り `pip install bpy==5.3.1`、`ITEM_OUT=<出力> PX=360 SPP=40 python items2.py <id …>`(1個 約25秒)→ `node small.js <出力> monster-hero/images/home-refresh/items`
- 設定の中の画面はシツライくん(claude/settings-refresh-20261222)へ渡した

## 残り
1. 種族ごとの超越の実を、種族の色で描き分けるか(今は同じ絵)
2. 各組(B・C・D・F・G・H・パック・もらう演出・設定)の取り込み。社長のOKが出た組から入れる(C組は dbcda4fc で完成・OK待ち)
4. マーケット入口に「MFバトルカード」の板(スミズミくんの枝が main に入ってから)
5. クラシックの戦いの最中(セイトンくんのタクティクスの形が決まってから)
6. M/B管理から開いた「マスモンの画面」の石の混ざり(ミガキくんの data-msx-wood の案)・帰還の窓の枠(オチナイくん2)・ShrunkArt を <img> に替えるか(ナフダくんの RfbArt)
