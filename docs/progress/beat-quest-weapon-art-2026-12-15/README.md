# ビートクエスト 武器の絵 80個(2026-12-15 ビート部)

チャッピーから届いた4枚(`tools/art-sources/beat-quest-weapons/received/`)を切り分け、武器の札の仮の SVG(`BQG_WEAPON_FORM_LOOK`)を絵に置き換えた。
段取りは [`PROMPT.md`](PROMPT.md)「届いたあとの段取り」のとおり。

- 切り分け: `python3 -I tools/art/beat-quest-weapon-cut.py [--sheet <一覧PNG>]`(作り直せる)
- 絵: `monster-hero/images/beat-quest-weapons/<形の id>-<レア度>.webp`(80個・256×256・透過・品質90・合わせて約1.6MB)
- 引く表: `39-beat-quest-gear-ui.jsx` の `BQG_WEAPON_ART` / 札の中は `BeatQuestWeaponArt`(読めないときは仮の SVG に戻す)
- 止め絵: `node tools/mode/beat-quest-gear5-shots.js --out <フォルダ> --sizes 390x844,320x568`、80本の一覧は `--all-weapons --sizes 390x2050`

## 確かめたこと(段取り 1)

| 事 | 結果 |
| --- | --- |
| 4枚とも 1120×1680 の透過 PNG | ○ |
| 20マスに大きな塊が1つずつ・マスからはみ出さない | ○(4枚 × 20マス。小さな光の粒は主の塊の近くの物だけ入れ、遠い粒は0個) |
| マスと形の表の位置どおり | ○(N・L を目で確認。一覧 `shots/weapons-80-sheet.png` で4段とも同じ並び) |
| 手・字・影の床が無い | ○ |
| 縁 | 原本の透け方のまま Lanczos で縮めただけ(掃除・ぼかしなし) |

## 決めごとと止め絵の突き合わせ

| 決めごと(PROMPT.md「決めたこと」・台帳) | 止め絵のどこで満たすか |
| --- | --- |
| 20形 × レア度4段 = 80個 | `shots/weapons-80-sheet.png`(横20形・縦 N/U/R/L)・`shots/weapons-all-390x2050.png`(持ち物の武器タブに80本・絵が80/80読めた・仮の絵0) |
| レア度の色 N=木と緑 / U=鉄と青 / R=銀と紫 / L=金と赤 | `weapons-80-sheet.png` の4段。札の枠の色(白・青・紫・橙)と合う: `weapons-all-390x2050.png` |
| 4段で輪郭と向きを保つ | `weapons-80-sheet.png` の縦の列 |
| 画面で約60pxで形が分かる | `05b-inventory-weapons-320x568.png`・`01-loadout5-320x568.png`(サブの札が小さい所) |
| 持ち物の札・装備の枠に絵が出る | `05b-inventory-weapons-*`・`01-loadout5-*`(武器とサブ1〜2)・`09-pick-wield-*`・`05c-*` |
| 保存の値・キーは変えない | 絵は `w.form`・`w.rarity` から引くだけ |

## 気づき(窓口へ)

- 長い辺を232pxにそろえたので、短剣と大剣・剣がほぼ同じ大きさに見える(形の違いで見分けは付く)。大きさの差も付けたいなら、縮め方を形ごとに変えられる
- 落とし物の札(結果の画面・戦いの中の札)は今は字だけで、武器の絵を描いていない(仮の SVG も無かった)ので今回は触っていない
- 札の左下の持ち主の顔が、斜めの武器の柄の先に少し重なる
