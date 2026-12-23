# 円盤石の部品の使い方(どの組も同じ)

置き場所: 枝 `claude/all-screens-refresh-20261222`(main には、トビラくんの #10483 のあとに入れる)。この枝の上に自分の枝を切れば、すぐ使える。

## 印

- 公開の印は1つだけ: `homeRefreshOn()`(`21-home-refresh-nav.jsx`)。JS からはこれを見る。新しい印を増やさない
- CSS からは `html[data-mh-refresh]`。入の端末だけに付く。**どの決まりも必ずこれで始める**(切の端末は本番と画素で同じ、が条件)
- 手元で見る: デバッグ設定「新しいホームを見る」、または `localStorage.mh_home_refresh_preview_proto = '1'` で開き直す

## 書く場所

- 自分の組のファイル `42-refresh-<組>.jsx` を作り、`const refresh<組>Css = () => \`…\`` を1つ置く(組は英字1字。D = 神殿、G = カード)。`parts.json` では `42-refresh-stone.jsx` の前に並べる
- `42-refresh-stone.jsx` の終わりの1行(`tag.textContent = (…)`)に `+ refresh<組>Css()` を足す。ここだけは全部の組が触るので、足す1行だけにする
- `42-refresh-skin.jsx`・`42-refresh-stone.jsx`・`42-refresh-a.jsx` の中身はイッシンだけが直す。足りない部品は言ってもらえれば足す

## 部品(`42-refresh-stone.jsx`)

| 名前 | 使い方 |
| --- | --- |
| `rfStone(色, x, y, 縁, 上の層)` | 石の面。`background:` にそのまま入れる。**`border:2px solid transparent` を必ず付ける**(縁は枠の場所に描く)。x・y で模様をずらし、隣と同じ石に見せない |
| `RF_GOLD` / `RF_IRON` | 縁。金 = 押せる・見せ場 / 鉄 = ふつうの札 |
| `RF_POLISH` | 磨いた面。**小さい字と数字はここへ置く**(石の上にじかに置かない) |
| `RF_CARVE` | 彫った字の影(石の上の題・ボタンの字) |
| `rfSeal(印, 色)` | 円盤石の紋(輪と刻み + 印)。背景の絵として使う |
| `rfLand(\`R 選び方{…}\`, 高さ)` | 横の低い画面の決まり。端末を横にした時と、縦横ボタンで回した時の両方へ出る。選び方は `R ` で始める |
| `GameMark id="gem"` | 絵文字の代わりの印39個(`41-game-marks.jsx`) |
| `ShrunkArt src maxHeight` | 大きい絵を、出す大きさに縮めてから持つ(`41-home-refresh-battle.jsx`) |
| `PlateButton`・`ChipButton`・`ScreenHead`・`ScreenTabs`・`ModalSheet`・`ModalFrame` | 名前も渡し方も今のまま。使うだけで石になる |

CSS の変数: `--st-skin`(石の模様)・`--st-gold`・`--st-edge`・`--st-thick`・`--rf-ink`(字)・`--rf-num`(金の数字)・`--rf-cell`

## ボタンと選択の見分け

| 役 | 見た目 |
| --- | --- |
| 主(1画面に1つ) | 金色の石 `#e2b048`・金の縁 3px・厚み 5px |
| 副 | 緑の石 `#587568`・金の縁 2px・厚み 3px |
| 危ない | 赤い石 `#b23a2a` |
| 選んでいる | 明るい石 `#5e8274`・太い金の縁 3px・光る字 |
| 選んでいない | 沈んだ暗い石 `#1a2723`(縁なし) |
| 押せない | 平らな灰 `#2b302e`。模様・縁・厚みなし |

## 気を付けること

- 広い面に石の模様を敷くと布のように見える。大きい札は、面を `RF_POLISH`、縁だけ石にする
- いつも動く光・ぼかし・`backdrop-filter` は使わない。重さは本番以下(CPU・JS のメモリ・絵の展開・層を、本番と交互に測る)
- 字の下限は 10px、押す所は 44px 以上。320 幅で、字を絵の上にじかに載せない
- **モンサクは木のまま**。`.mhg-*` に決まりを書くときは `${RF_NM}`(`:not(.msx *)`)を付ける。窓は `.rf` が付いた物だけ
- ビルドは1回 40〜70 秒かかる。見た目の試しは、CSS を撮る時だけ足して確かめ、決まってから1回ビルドする

## class の頭文字(組どうしで重ねない)

新しい class は、組ごとの頭文字で始める。重なると、別の組の決まりが当たって崩れる(B組とF組で1度起きた)。

| 組 | 頭文字 |
| --- | --- |
| 共通・A(窓・ヘルプ・マーケット)・E(モンヒロバトル) | `mhr-` |
| B(プロフィール・ミッション・ギフト) | `rfb-` |
| C(M/B管理) | `mhrc-` |
| F(モンヒロビート) | `rbt-` |
| G(カード) | `rg-` |
| H(助手ライフ) | `rfl-` |
| もらう演出 | `rwf-` |
| 設定まわり | `mhs-` |
| カードのパック | `cps-` |

ほかの組は、使っている頭文字をこの表に足す。

## 円盤石(2026-12-22 社長・必ず守る)

**円盤石として見せる物は、ゲームにある円盤石の絵のどれかを使う。だめなのは、別の紋を新しく描いた物だけ。**

- 使ってよい絵: `images/disc-icons/disc-stone-base.PNG` / `images/disc-icons/stone-base.png` / 神殿の祭壇の円盤(`images/home/temple-altar.webp` から切り出した物)。モンヒロビートの曲えらび・結果と、神殿の儀式は、祭壇の円盤のまま(社長OK済み)
- 新しく敷く時: `background:url("images/home-refresh/ui/disc.webp") 50% 50%/102% no-repeat;border-radius:50%`。`disc-stone-base.PNG` の写し(264px・`tools/image/home-refresh-disc.js`)で、円がちょうど収まる
- 印を載せる時: `rfSealOn(印, 色, 置き場所)`。円盤石の上に光る印を重ねる(前の `rfSeal` だけの「輪と刻みの紋」はやめた)
- ただの飾りの石(帯・ボタン・紋の無い丸い台)は、今のままでよい

## 品物の絵(`ItemSeal`・2026-12-22 社長「物ごとにちゃんと作りこんで」)

絵の無い品物は、立体で作り込んだ道具の絵で出す(`41-item-marks.jsx`・全部は `A6-items-all.webp`)。

- 使い方: `homeRefreshOn() && itemMarkOf(id) ? <ItemSeal id={id} className="is-row"/> : <span>{emoji}</span>`。印が切の時は今の絵文字のまま
- 大きさ: 何も付けない = 入れ物いっぱい / `is-row` = 行の頭(44px) / `is-head` = 窓の頭(60px)
- 入っている物: 店の品物・贈り物・家具の全部と、`diamond_300`・`beatPoint`・`breederPoint`・`breederXp`・`cardPackTicket`・`soul_crystal`・`transcend_fruit_species_<種族>`(今は全部の種族で同じ絵)
- 値段の横などの小さい印は、つぶれるので `<MarketCoin c="beatPoint" emoji="🎟️"/>` か `GameMark`
- 新しい品物: `tools/ui/item-models/` で1つ作る → `small.js` で 216px の webp に → `ITEM_ART` に1行足す

## 対戦の途中の画面(2026-12-22 追加・`42-refresh-e.jsx`)

供モン・位置・トレーニング・固有技・アシストカード・WAVE の結果・「仲間になった」は、共通の飾り `.mh-ph-*` でできている。ここを石に替えてあるので、同じ class を使えば新しい画面もそろう。

- `.mh-ph-frame` = 種類の色(`--mh-rc`)が染みた石の板。`data-ph-on` で金の縁 / `.mh-ph-panel` = 石の額 / `.mh-ph-cell` = 磨いた面 / `.mh-ph-btn-gold` = 金の石 / `.mh-ph-btn` = 緑の石 / `.mh-ph-btn-off` = 平らな灰
- `.mh-ph-rune` と `.mh-ph-medal` = 円盤石。`.mh-banner` = 場面の切り替わりの帯
- ランキングの1行は `[data-ranking-kind]`(`.mhbs-screen` の中だけ)。1〜3位は金・銀・銅
