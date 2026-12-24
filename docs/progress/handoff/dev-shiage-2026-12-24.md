# 引き継ぎメモ: シアゲくん(大型アップデートの後の画面の仕上げ) 2026-12-24

## 目的
次の仕事は、**M/B管理の札の絵の置き換え**(r1223-196・別の PR)。M/B管理の7つの線の絵を、立体の絵にする。

## 社長の言葉(窓口が伝えた物。そのままの文は台帳 r1223-155・r1223-196)
- r1223-155 の元の指摘: プロフィールの丸いボタンの絵が、アイテム以外しょぼい(済み・#10667)
- r1223-196(窓口の伝え): 「放牧設定」と「AUTO設定」の2つだけ描き直す。ほかの5つは案の絵で入れる。描き直す2つは、放牧=牧場の柵や小屋、AUTO=歯車など、見て中身が分かる絵を、ほかの5つと同じ質感で(手元の CC0・自作の絵を優先。同じ大きさで並べて浮かない事)。写真を窓口へ
- r1223-196: 本物と違う絵(ゴーレム・モッチー2つ)は「いまのまま」=直さない。枝 `claude/monster-art-compare-20261224` は比べ写真だけ。閉じてよい

## 決まった事
- 5つの絵(`monster-hero/images/home-refresh/items/`): ベースモン一覧=`solo_monplush` / モンスター図鑑=`furn_bookshelf` / ビートLv=`beatPoint` / マスモンボックス=`buddy_trait_seed` / アシスト編成=`cardPackTicket`
- 案の写真: `docs/progress/ui-finish-2026-12-24/plan-mb-icons.webp`(右が案。放牧の鉢植えと AUTO の時計は使わない)
- 大きさは、丸い印の中が32px、下の3つが30px、影は `drop-shadow(0 2px 1px #0009)` で撮った
- 見た目が変わるので、マージの前に写真を窓口へ。`tools/browser/visual-intended.json` に、M/B管理の撮り比べの控えを社長の OK の番号つきで同じ PR に入れる

## 試して駄目だった事・気をつける事
- `GameMark` を置き換える時は、印が切の古い見た目(`homeRefreshOn()` が偽)の側を変えない
- 画面の幅で字の大きさを決めると、PC の細い欄ではみ出す。**札やボタンの幅(container query)で決める**。鍵あり・3桁・PC も必ず見る(#10683 で見落とした)
- iPhone(WebKit)は、flex の子の幅を中身に任せたまま字を cqw で決めると、右が切れる。`flex:1 1 0` を付ける
- `.mh-scroll.overflow-y-auto` は新しい見た目で横を止めてある(`42-refresh-skin.jsx`)。「横画面」で回している間は外している
- `boot/ja-wrap-beat-screen-check.js` は `--changed` で同時に回すと600秒で時間切れになる。単独なら通る
- 検査を回している間に `build.js` を打つと、「新しいバージョンがあります」が重なって NG になる

## 触るファイルと関数
- `monster-hero/src/parts/60-app.jsx` の `managementLink` の上の `seal` と `mark`(M/B管理の札の絵。`node tools/ctx.js find RefreshMbSeal`)
- `monster-hero/src/parts/42-refresh-c.jsx` の `RefreshMbSeal`(丸い印の台)/ `42-refresh-b-items.jsx` の `RfItemArt`(品物の絵を出す部品)/ `41-item-marks.jsx`(絵の id とパス)
- 品物の立体の絵を作った道具: `tools/ui/item-models/`(Blender の Python。`lib.py` が共通の材質と光。ほかの5つと同じ質感にするなら、まずここを見る)
- 絵を足す時: `monster-hero/images/CLAUDE.md`、足したら `node tools/image-asset-check.js`
- 横ずれの検査: `node tools/ui/refresh-sideways-check.js --only mb`

## 済んだ物
- #10667 プロフィールの横ずれ・丸いボタン・工房の剣士モッチー・モンサクの名前(main に入った)
- #10683 SINGULARITY の札(r1223-184)と、曲選びの切れ・重なり。CI は全部緑(先端 a3d315a39)。このメモを書いた時点ではマージ待ち
- 枝 `claude/beat-songs-clip-20261224` は #10683 にまとめた。`claude/singularity-mock-20261224` は見本だけ。どちらも閉じてよい

## 次の1手
1. `tools/ui/item-models/` で、柵か小屋(放牧)と歯車(AUTO)を1つずつ作り、ほかの5つと並べて写真を撮る
2. 7つを M/B管理に入れ、縦390・320・横844・PC の前後の写真を窓口へ
3. OK が出たら、控え・更新履歴(細かい直し)を足して PR
