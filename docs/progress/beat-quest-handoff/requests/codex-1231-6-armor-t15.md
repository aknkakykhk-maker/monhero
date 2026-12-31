# ビークエの防具・アクセ ランク15・16の絵(20種×2=40点)

枝 `codex-bq-art-armor15-1231`(最新の main から)。
- 種類: arm-band arm-bangle arm-gauntlet arm-ring arm-tool / charm-flower charm-horn charm-jewel charm-nut charm-pouch / chest-mantle chest-mask chest-pendant chest-shield chest-vest / inst-bell inst-drum inst-feather inst-gear inst-staff
- ファイル: `monster-hero/images/beat-quest-armor/<種類>-t15.webp`・`<種類>-t16.webp`
- **ランク15「潮騒の真珠」**: 深い海の青緑・真珠・巻き貝・波の彫り
- **ランク16「はじまりの旋律」**: 白金の地に、夜明けの虹が中を流れる水晶・音符の透かし彫り。t14 より、ひと目で格上と分かる事
- 武器の t15・t16(別の会話が作っている)と同じ組に見える色と素材にする

## 絵の作り方(3つの頼みに共通)
- **見本**: `monster-hero/images/beat-quest-weapons/` と `monster-hero/images/beat-quest-armor/` の `*-t11.webp`〜`*-t14.webp` を実際に開いて見る。同じ絵柄(厚みのある金の縁取り・宝石・細かい彫り・左上からの光・手描きの絵本のつや)・同じ描きこみ・同じ向きにそろえる。武器は左下が柄、右上が先。
- 画像生成で1点ずつ、または 1120×1680 の透過 PNG(横4列×縦5行・各マス 280×336)で作り、`256×256・透過・webp・品質90・長い辺232px・真ん中` で書き出す。切り分けは `tools/art/beat-quest-weapon-cut.py` と同じやり方(縁の掃除・ぼかし・塗り直しはしない)。
- 原本は `tools/art-sources/beat-quest-weapons/received/`(防具・アクセは `beat-quest-armor/received/`)へ置く。
- 背景・文字・手・モンスター・枠・影の床は入れない。武器が切れない。1マスに1点。
- **色を変えただけの絵にしない。** ランクごとに形(刃・飾り・宝石の位置)も変える。40px に縮めても何の武器か分かる。
- 参考ゲーム・ほかの作品の武器を写さない。今ある絵のファイルは1つも書き換えない。
- 作ったら、今の t13・t14 と新しい絵を横に並べた写真(濃い茶色の背景)を PR に付ける。5倍に拡大して、縁の欠け・透けの残り・描きこぼしを見る。
- ゲームへのつなぎ込み(`BQG_WEAPON_ART` の並びへの追加や品名)は**しない**。使われていない絵を見張る検査が落ちるので、絵の場所だけの表 `39-beat-quest-gear-art-more.jsx` を1つ作り、`parts.json` に載せる(同じ表に足していく。画面には出さない)。
- 下書きPRまで。**マージと公開は絶対にしない。** コミット・PR は日本語。モデル名を書かない。
