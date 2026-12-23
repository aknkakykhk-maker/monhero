---
name: monster-add
description: Add a new playable ally monster (味方モンスター) to モンスターヒーロー — the 20th-and-beyond entry in ALL_PLAYER_MONSTERS. Use when the user drops a monster illustration or says 新モンスター実装 / モンスター追加 / この子を実装して / 新しい味方モンスター. Lists every place one monster must be registered (stats, 9 attack names, unique skill, images, 立ち絵・顔アイコン・円盤石アイコン, lineage, dex text, market discs, market icon framing, dye regions, attack motion, idle-animation rig), which values must be asked rather than invented (and how to ask — show the existing 20-monster spread with tools/monster/monster-stats-table.js, propose a draft, then confirm), how the 3 dye-region styles differ (3 parts is the rule, KenshiMocchi's 5 is the exception), and the checks that catch a missing registration.
---

# 味方モンスターを1体足す

**参照実装は「ミーア」(`Mia`)。** 必要なものがひととおり揃っている唯一の例なので、
新しい子を足すときは `grep -n "Mia" <ファイル>` で当たりを取ってから同じ場所へ1行ずつ足す。

## 0-1. 案が出た段階で、デバッグの確認画面へ先に入れる

2026-09-28・ユーザー指示「新モンスターの案が出た段階でデバッグには追加して、いま入れられるぶんは入れて。
確認しやすいように。そこで足りないのも確認して補完できるし、いまの現状も見れるから」。

絵が届いたら、能力値や技が決まる前でも `data/ally-monsters.js` の **`UPCOMING_MONSTER_DRAFTS`** へ1件足す。
`ALL_PLAYER_MONSTERS` には入れない(図鑑・ロースター・マーケットの解放・保存のどこにも出ない)。
デバッグ設定 →「新モンスター確認」の一覧のいちばん後ろに並び、決まっていない項目が「未設定」と赤く出る。

```js
Yggdrasil: Object.freeze({ id:'Yggdrasil', name:"ユグドラシル", emoji:"🌳", imgUrl:YGGDRASIL_IMG, iconUrl:YGGDRASIL_IMG,
  faceIconUrl:YGGDRASIL_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'yggdrasil', sub:'yggdrasil' }) }),
```

- 入れられるものは先に入れる: 立ち絵・顔アイコン・円盤石(`available:false`)・染色マスク(`EXACT_DYE_MASKS`)・図鑑の文
- 待機アニメのリグ(§6)も先に書ける。`idle-rig-build.js` の `RIGS` へ足せば、確認画面の「待機アニメ」の枠で動く。
  `idle-rig-preview.js` も案の子を読める。`monster-check-debug-check.js` が「案の子にもリグがある」ことを見る
- 血統は `draftLineage` に書く(`MONSTER_LINEAGE_MAP` へ本体より先に書くと lineage-dex-check.js が止める)
- 正式に実装したら `ALL_PLAYER_MONSTERS` へ移し、`UPCOMING_MONSTER_DRAFTS` からは消す
- `tools/monster/monster-check-debug-check.js` が「案の子も一覧に並び、要確認になっている」ことを見る

## 0. 数値を決めてもらう(比較を出してから聞く)

**絵はユーザーが用意する。** 数値のほうは勝手に決めない。
ただし「ライフいくつにしますか」とだけ聞かない — **既存の帯を数字で見せてから聞く**
(2026-09-24 ユーザー指示「こっちで設定するものは比較対象を出してもらうと分かりやすい /
場合によって質問系で聞いてもらうときもあると思う」)。

### ① まず比較表を出す

```bash
node tools/monster/monster-stats-table.js               # 全20種を合計順に＋各項目の幅
node tools/monster/monster-stats-table.js --like Pixie  # 近い4種だけ
```

絵から受ける印象(素早そう・重そう・魔法使い)に近い子を `--like` で並べると話が早い。

### ② 案を1つ作って、表へ差し込んで見せる

**白紙で聞かない。こちらの案を出す。** 仮の値を差し込むと、順位と「下から何番目か」が出る。

```bash
node tools/monster/monster-stats-table.js --hp 420 --guts 140 --atk 200 --def 40 \
  --apt BACD --mult 2.6 --cost 52 --name <新しい子の名前>
```

```
★ 800  テスト            420   140   200    40  BACD  ×2.6 消 52
   780  アーク            440   120   130    90  EBCB  ×2.8 消 56
  ちから: 90 〜 220（まんなか 140） / 新しい子 200（下から20番目）
```

この形で「**ちからは20種中2番目に高く、そのぶん丈夫さは下から4番目**」と言えば、
強すぎ・弱すぎがその場で分かる。

### ③ 決めてもらうもの

| 決めるもの | 例(ミーア) | 聞き方 |
| --- | --- | --- |
| モンスターid・表示名・絵文字 | `Mia` / ミーア / 🧚 | 絵と名前から案を出して確認 |
| 基礎能力4つ | ライフ300 / ガッツ180 / ちから175 / 丈夫さ60 | ①②の表で |
| 供モン加算4つ(`plusStats`) | hp120 / atk30 / def10 / guts65 | 表の幅(hp100〜620 など)を見せて |
| 間合い適性4つ(零・近・中・遠) | `['G','C','A','B']` | 各段の分布を見せて |
| 勇者特性と説明 | 魔力開放 / 固有技のダメージが2倍 | **選択肢を2〜3案**出して選んでもらう |
| 固有技の名前・倍率・消費ガッツ・効果 | バン / 2.1倍 / 42 / 次ターン、カード消費ガッツ0 | 倍率と消費は連動する(下記) |
| 血統(`main`/`sub`)と区分 | `pixie` / `unknown` | 既存の血統一覧を見せて |
| 円盤石の値段 | 150000 | だいたい150000で固定(2026-09-28に100倍へ) |
| タイプ(メイン1つ + サブ任意) | `supporter` / サブ `attacker` | `MONSTER_TYPES` の5つ(アタッカー・タンク・サポーター・ヒーラー・シャドウ)から案を出して確認 |

**答えが分かれそうなもの・好みで決まるもの(特性の方向性、固有技の効果、名前)は
選択肢を並べて質問の形で聞く。** 数値は②の表を添えて聞く。

> **固有技の消費ガッツは「倍率 × 20」。** 20種中17種がちょうどこの値で、
> 外れているのは3種だけ(スエゾー 19.2 / ゴーレム 21.3 / パンドラ 22.6。
> ゴーレムの68はユーザーが決めた値で、コメントで固定されている)。
> 倍率が決まったら消費は ×20 で案を出し、外すときは理由をひとこと添える。

### ④ 聞かずに進めてよいもの

絵の加工・円盤石のアイコン・図鑑の文面・染色の部位分け・待機アニメのリグ・
更新履歴とヘルプ。**止まるのは③と、顔アイコンの選択だけ。**

> **顔アイコンは、こちらで1つに決めない。毎回いくつか案を出して選んでもらう**
> (2026-10-07・ユーザー指示「顔アイコンは毎回いくつかパターン出してこっちに選ばせて。毎回イメージと位置が違う」)。
> `FACE_BOXES` の範囲を変えて**3〜4案**(顔を中央・耳や帽子まで入れる・顔を大きく・引きの構図 など)を作り、
> 丸枠に切り抜いて A〜D の字を付けた1枚にして送り、`AskUserQuestion` で選んでもらう。
> 比較用に既存の子の顔アイコンを1〜2枚並べてもよい。選ばれた案の範囲を `FACE_BOXES` に書く。
> 作り直し(位置の調整を頼まれたとき)も同じで、1案だけ直して出さない
>
> **顔のまんなかの基準(`ART_ANCHORS`)も必ず書く**(2026-10-26 社長「顔アイコンと全身絵のずれが出ない仕組みを作って」)。
> 全身絵で顔(目のあいだ・鼻)のまんなかを測り、`data/images/images-ally.js` の `ART_ANCHORS` に `<名前>: { face: [x, y] }`(0〜1)で書く。
> `make-face-icons.js` はこの点を丸のまんなかに置いて作るので、`FACE_BOXES` は大きさ(寄り・引き)だけを決める。
> 範囲を左右対称に取らなくても顔はずれない(アークは範囲が羽を含んで右へ約9%ずれていた)。
> 案(A〜D)は大きさ違いで作り、どれも基準の点がまんなかに来る。顔アイコンを作らず全身絵のまま使う子は `ART_FACE_FULL_BODY` に書く。
> マーケット・プロフィール(`MARKET_PROFILE_ICON_STYLES`)やアシストカード(`ASSIST_CARD_ICON_STYLES`)に**手書きの寄せを足さない**。
> 足りなければ顔アイコンを基準で作り直す。`node tools/image/art-anchor-check.js` が、基準の書き忘れ・基準どおりでない顔アイコン・寄せの増加を止める

## 1. 必要なデータの全体像

**どの子にも必ず要るのが次の10か所。** どれか1つ抜けても画面はふつうに動いてしまう。
専用モーションや特殊な効果を付けると、ここに**載っていない場所が増える**(§5)。
「10か所で終わり」と思って進めないこと。

| # | ファイル | 何を足すか |
| --- | --- | --- |
| 1 | `data/ally-monsters.js` | `HERO_ATK_NAMES[id]` … 通常技の名前**9つ**(進化段階ごと) |
| 2 | 同上 | `ALL_PLAYER_MONSTERS[id]` … 本体。下の表のとおり |
| 3 | `data/images/images-ally.js` | `<ID>_IMG` / `<ID>_ICON` / `<ID>_FACE_ICON`(＋使うなら `<ID>_DYE_MASK`) |
| 4 | `data/lineages.js` | `MONSTER_LINEAGE_MAP[id]={main,sub}` と `MONSTER_DEX_DESCRIPTIONS[id]`(図鑑の説明文) |
| 5 | `data/breeder.js` | `<ID>_DISC_ICON` と、マーケットの商品**3件**(アイコン / 円盤石アイコン / 円盤石) |
| 6 | `parts/20-market-notices-help.jsx` | `MARKET_ICON_FRAMING` へ**2行**(`<id>_disc_icon` と `<Id>`)。丸枠への収まり |
| 7 | `parts/15-dye-and-art.jsx` | `MASU_COLOR_REGION_HUES[id]` … 染色の部位分け(§4) |
| 8 | `monster-hero/images/` | 立ち絵 `monsters/<id>.png` ／ 円盤石 `disc-icons/<id>-disc.PNG` |
| 9 | `parts/60-app.jsx` ほか | 勇者特性・固有技の**実効果のID分岐**(§5)。表示だけでは何も起きない |
| 10 | `tools/monster/idle-rig-build.js` | **待機アニメ**の `RIGS`(§6)。全20種が持っている。2026-09-24に入った |
| 10 | `tools/monster/idle-rig-build.js` | `RIGS` へ1体(待機アニメ。動かす部分が無い子も `body` だけ書く)→ `node tools/monster/idle-rig-build.js`。バトルと図鑑の両方で動く(図鑑の側は触らない) |
| 11 | `parts/32-tactics-units.jsx` | `MONSTER_TYPE_OF[id]={main,sub}`(タイプ。タクティクスのヘイトの増え方にだけ効く)。無いと `battle/tactics-hate-check.js` が止める。特別に狙われやすく/にくくしたい子だけ `TACTICS_HATE.monsters[id]` に上書き |

### `ALL_PLAYER_MONSTERS` のフィールド

```js
Mia: { id:'Mia', name:"ミーア", emoji:"🧚", imgUrl:MIA_IMG, iconUrl:MIA_ICON, faceIconUrl:MIA_FACE_ICON,
  atkMotion:'miaSongNotes', trait:"魔力開放", traitDesc:"勇者モン選択時：固有技のダメージが2倍",
  baseHp:300, baseGuts:180, baseAtk:175, baseDef:60,
  plusStats:{hp:120,atk:30,def:10,guts:65},
  distAptitude:['G','C','A','B'],
  unique:{ name:"ボイスバン", icon:MIA_ICON, monId:"Mia", baseMult:2.1, baseGuts:42, evoLevel:0,
    names:["ボイスバン","ギガメロディ","ギガサンダー","ビッグバンライブ","ギガライトニング","コズミックライブ","テラメロディ","テラボイスバン","ノヴァ・フィナーレ"],
    effectDesc:"魔法空間：次ターン、カード消費ガッツ0" } },
```

- `distAptitude` は**零・近・中・遠の順**。`A`〜`G` の7段階
- `unique.names` も**9つ**。`HERO_ATK_NAMES` と同じ段数
- `atkMotion` は**全種で必須**。専用モーションを作らないなら `'default'`
- 解放は `type:'disc'` の商品idを**モンスターidと同じ**にすることで紐づく。
  初期解放したいときだけ `STARTER_MONSTER_IDS`(`data/ally-monsters.js` の末尾)へ足す。
  ふつうは足さない — 円盤石を買って解放するのが既定で、解放状況は `mh_unlocked_monsters` に入る

## 2. 絵を整える

**受け取った画像をそのまま入れない**(`monster-hero/images/CLAUDE.md` ⑥-2)。順に通す。

```bash
# ① 立ち絵。正方形・余白そろえ・透過へ
node tools/image/import-monster-art.js <元画像> <モンスターid> --size 1024

# ② 外側の透明な余白を落とす(他の子と同じ大きさで並ぶように)
node tools/image/trim-art-margin.js monster-hero/images/monsters/<id>.png

# ③ 顔アイコン(faceIconUrl)。範囲を変えて3〜4案作り、選んでもらってから本番(§0④の注記)
#    先に ART_ANCHORS(images-ally.js)へ顔のまんなかを書く。書いた点が丸のまんなかに来る
node tools/image/make-face-icons.js --preview
node tools/image/make-face-icons.js
node tools/image/art-anchor-check.js          # 基準の書き忘れ・ずれを止める
node tools/image/art-anchor-sheet.js          # 全員を丸に入れて並べた一覧(tools/out/art-anchor-sheet.png)を目で見る

# ④ 円盤石アイコン。共通の土台へ重ねる
node tools/image/make-disc-icon.js monster-hero/images/monsters/<id>.png monster-hero/images/disc-icons/<id>-disc.PNG
node tools/image/make-disc-icon-transparent.js <id>-disc     # 白背景が残っていたら

# ⑤ 反映とキャッシュキー
node tools/build.js
node tools/image-asset-check.js
node tools/image/monster-image-quality-check.js
```

- **同じ絵を使い回すならパスを2回書かない。** `const MIA_ICON = MIA_IMG;` のように変数で参照する
- 立ち絵が縦長で枠からはみ出すなら `MONSTER_ART_CONTAIN_IDS`(`15-dye-and-art.jsx`)へ id を足す
- 丸枠への収まりは `MARKET_ICON_FRAMING` の `scale` / `x` / `y` で合わせ、
  `node tools/image/market-icon-framing-check.js` で数値を確かめる

## 3. 通常技・固有技の名前

`HERO_ATK_NAMES[id]` に**9つ**。同じ系統の子とそろえてよい
(ミーアは最初ピクシーと同じ並びだったが、2026-09-29 に歌う動きへ合わせた名前へ変えた。
名前を動きに合わせたいときは、同じ系統と分かる言葉を残して足す形がユーザーの好み。パンドラは同じ系統だが独自の名前を持っている)。

## 4. 染色(いちばん手が要る)

**原則は3部位。**`MASU_COLOR_REGION_HUES[id]` の配列の**長さがそのまま部位数**になり、
染色UIの枠数も `dyeRegionCount` が同じ値から自動で決まるので、UI側の対応は要らない。

> **例外: 剣士モッチー(`KenshiMocchi`)だけ5部位。** 3以外にもできる、という実例。
> 配列を書かなかった子は「全身一括の1枠」になる(部位分けなしでも染色自体は効く)。

やり方は3通りある。**絵に合うものを選ぶ。**

| 方式 | 書くもの | 使っている子 |
| --- | --- | --- |
| **色相ルール**(いちばん軽い) | `{hue, sMin, vMin, bbox…}` を3つ | モッチー・ライガー・ハム・ピクシーなど大半 |
| **配信マスクPNG** | `images-ally.js` へ `<ID>_DYE_MASK`、実体を `images/monsters/<id>-dye-mask.PNG` | モッチー・プラント・ヤオビクニ・永輝・剣士モッチー |
| **埋め込み部位マップ**(いちばん正確) | `<ID>_EXACT_REGION_2BIT` と `_SIZE` を `15-dye-and-art.jsx` へ | **ミーア**・パンドラ |

- 部位マップ・マスクは**デバッグ画面の「染色マスクエディタ」から書き出す**。
  書き出したPNGは配信フォルダではなく `tools/art-sources/dye-masks/` へ置く(検査専用の正解見本)
- 承認済みのマスクを取り込むときは `node tools/image/convert-dye-mask.js <入力> <出力> --snap`
  (本番と同じ判定で純色へそろえる。953KB→37KB になった例がある)
- 境目に元の色の筋が出るなら `noEdgeGuard:true`、輪郭が荒れるなら `MASU_COLOR_SMOOTH[id]` を調整
- **手で塗ったマスクは仕上げてから配信する**(2026-09-28・ユーザー指示「染色はこのゲームの重要な部分だから本気で仕上げて」)。
  位置を合わせただけのマスクを `tools/art-sources/dye-masks/<名前>-dye-mask-aligned.png` に置き、
  `node tools/image/finish-dye-mask.js <名前>` で仕上げる(輪郭線の塗り残し・暗い線・境目のずれを直す)。
  設定はモンスターごとに `CONFIGS` へ書く。仕上げたら白・黒・パステル・濃い色で染めて全身を見る
- **届いたマスクは元の絵をなぞったものか確かめる**。描き直された絵から作ったマスクは、位置を合わせても
  果物やひだの形が合わない(メルホイップの1回目)。白背景で作ったマスクは、絵のいちばん白い所を
  背景と同じ扱いで抜いていることがある(3回目)。そのときは前のマスクと組み合わせる
- **いちばんきれいに仕上がるのは「部位ごとに色を塗った指示図」**(2026-09-28・メルホイップの5回目)。
  元の絵の上に、部位ごとにはっきりした単色(赤・緑・青・黄・紫・水色・灰)を塗り、凡例を添えてもらう。
  **絵だけから機械で作るのは無理**(同じ黄緑の髪・傘・服・ブドウ、同じ白のフリル・ケーキ・タイツは、色では
  分けられない。分け方は意味で決まる)。指示図は `tools/art-sources/dye-masks/<名前>-dye-mask-received-vN.png` に置き、
  `node tools/image/finish-dye-mask-guide.js <名前>` で仕上げる(色相で部位を読み、境目を元の絵の色にそろえ、
  立ち絵の大きさへ多数決で縮める)。指示図と変えたい所(目を髪と同じにする、など)は `moves` に書く。
  3部位を超えるときは `MASU_COLOR_REGION_HUES` を5つ(赤・緑・青・黄・マゼンタ)にする(剣士モッチーと同じ)
- **染め上がりは、全身の縮小図ではなく原寸の拡大(2倍)で確かめる**(2026-10-07・クロミー。縮小図では
  きれいに見えたのに、ユーザー指摘「染色精度だいぶ悪いよ」)。原寸で見つかったのは、傘の内側の塗り残し・
  フリルの白い筋(白に近い部位へ gloss を付けた)・つやが「染めない所」へ入った紫の点々・半透明のふち1pxの抜け・
  茶色の小物(つまみ・鼻)の中のつやへの色の点。濃い色で染めて、部位の境目・ふち・つやを1か所ずつ見る
- **部位ごとの染め方(`MASU_COLOR_REGION_DYE`)も決める**。gloss を付けないと、青や紫に染めたとき髪のハイライトや
  体の光沢が消えて1色に潰れる。gloss はその部位の元の彩度の中央値〜上のほうに合わせる。
  白・クリームの部位は元の彩度がほぼ0なので gloss を付けない(付けると色が乗らない)
- 正解見本と画素単位で比べる検査を1本足す(`tools/image/<id>-dye-mask-check.js`。
  ミーア・永輝・モッチー・プラント・ウンディーネ・ヤオビクニに前例がある)

> **濃さ100%では、どの部位も選んだ色がいちばん濃く出るようにする**(2026-12-22 社長)。マスクや `sat` で薄めない。薄くしたい人はつまみで下げる。
> 影や模様が消える部位は `shade` で残す。`node tools/image/dye-density-check.js` が見張る

## 5. 攻撃モーションと、特性・固有技の実効果

**表示テキストを足しただけでは何も起きない。** `trait` / `unique.effectDesc` は説明文であって、
効き目は本体のID分岐が作る。**分岐の置き場所は1つではない。** 効果の種類ごとに散っている。

| 置き場所 | そこにあるもの | 例 |
| --- | --- | --- |
| `60-app.jsx` | 勇者特性の倍率、カード使用時の効果 | ミーアの「次ターン消費0」(`card.monId==='Pixie'||card.monId==='Mia'`) |
| `22-enemy-and-bond-entries.jsx` | 連撃ルール・氷結など戦闘の計算 | 永輝の連撃(`ATTACK_COMBO_RULES.eiki*`)、氷結3種(`ICE_LOCK_MONSTER_IDS`) |
| `13-bgm-and-rhythm-settings.jsx` | 勇者ごとのボス専用BGM | パンドラ・永輝(`heroId==='Eiki' && …'eiki_boss'`) |
| `71-screen-battle.jsx` | バトル画面への演出の差し込み | `<PandoraDualThunder>` `<EikiSakuraPetals/>` |
| `27-result-widgets.jsx` | 結果画面の演出 | パンドラ・剣士モッチー |
| `32-tactics-units.jsx` | タクティクスのユニット定義 | 剣士モッチー |

**だから列挙を信じず、似た子を追う。**

```bash
node tools/where.js --text "monId==='Pixie'"      # 似た効果の子を探して、その分岐へ id を足す
node tools/where.js --text "Eiki"                 # 専用演出を持つ子が、どこに何行あるか
```

### 技ごとの動き(全モンスター必須・2026-09-29〜)

**どの子も、通常技9つ・固有技9つのそれぞれに攻撃の動きを持つ**(ユーザー指示「全モンスターも技別の攻撃アクション作って」)。
`24-battle-fx.jsx` の `SKILL_MOTION_SETS` へ、技の**段階の順**に9つずつ書く(技の名前ではなく段階で持つので、あとで名前を変えても動きはついてくる)。

```js
Mia: {
  normal:[SKM_SIG,                                   // 'sig' = その子の見せ場の動き(atkMotion・型)をそのまま使う段階
    skm('hop', { c:'pink', fx:skmFx('shot', 'note', 4), line:'ray' }),   // 本体の動き・飛ぶもの・帯・色
    …],
  unique:[SKM_SIG, skm('float', { c:'holy', fx:skmFx('fall', 'meteor', 3), over:'boom' }), …],
},
```

- 部品は `body`(bash 突進 / kick 跳び蹴り / spin 回転 / jump 跳び乗り / float 浮いて落下 / dash 高速ダッシュ / warp 瞬間移動 / jab 連続パンチ / cast その場で放つ / hop 跳ねて歌う / shake 揺れる / toss 投げる / lick 舌 / dive / roll / flip / slash)、
  `line`(ray 光線 / bolt 稲妻 / whip むち / beam / tongue / arc)、`fx`(`skmFx(道すじ, 形, 数)`)、`over`(thunder / xslash / claw / pillar / tornado / ice / bite / boom / wave / bloom / gas / cross / sword / eye / fist / slash / aurora / shadow / eclipse / twinThunder)、`burst`、色 `c`(`SKM_COLOR` の名前)
- **着弾の時刻と尺は書かない**(`skillFxSpecOf` が本体の動きと飛ぶものから決める。1.2秒を超えない)
- 専用の動き(`atkMotion` が `default` 以外)を持つ子は、見せ場の動きを**どれか1つの技**に `SKM_SIG` で残す(ユーザー選択「技ごとに全部別の動きにする」)
- 同じ名前の技を持つ子は `skmRecolor`(色だけ変える)・`skmWithSig`(見せ場の段階だけ変える)で写してよい
- `node tools/battle/skill-motion-check.js`(全モンスターが9つずつ持つか・CSSがあるか)と
  `node tools/battle/attack-preview-parity-check.js`(バトルと図鑑のプレビューで動きと尺が同じか)が見張る
- ユグドラシル種だけは技の名前で持つ古い形(`23-rpg-debug.jsx` の `SKILL_ATTACK_THEMES`)。新しい子はこちらを使わない

### 専用モーションを作るとき

**最低4か所。子によってもっと増える。** ミーアの `miaSongNotes` が手本。

| ファイル | 何を書くか |
| --- | --- |
| `24-battle-fx.jsx` | 見た目の本体(`MIA_SONG_NOTES` / `MIA_SONG_SPARKLES` とそれを描くコンポーネント) |
| `70-bootstrap.jsx` | **CSSの `@keyframes`**。動きの実体はここ。忘れやすい |
| `23-rpg-debug.jsx` | プレビューの待ち時間 |
| `60-app.jsx` | 本番の待ち時間(`MIA_SONG_NOTES_MOTION_MS` を3か所が参照する) |
| `71-screen-battle.jsx` | 画面へ差し込む必要がある演出のとき(パンドラ・永輝はここにもある) |

専用モーションを作らないなら `atkMotion:'default'` と書くだけでよい。
**技ごとに動きを変えることもできる**(ユグドラシル種が最初。2026-09-29)。`23-rpg-debug.jsx` の
`SKILL_ATTACK_THEME_MONSTERS` へ id を、`SKILL_ATTACK_THEMES` へ「技の名前 → 型」を足し、型ごとの見た目を
`24-battle-fx.jsx` の `SKILL_FX_SPECS`(本体の動き・帯・飛ぶもの・敵に重ねる絵の組み合わせ)で決める。
部品の動きは `70-bootstrap.jsx` の `.skfx-◯◯` にそろっているので、組み合わせだけで新しい技を作れる。
`node tools/battle/skill-motion-check.js` がつながりを見る。例は `docs/spec/YGGDRASIL_SKILLS.md`。
`SKILL_ATTACK_THEME_MONSTERS` へ足した子は、図鑑とデバッグ画面の「攻撃アクション」に技を1つずつ選ぶ行
(`SkillMotionPicker`)が自動で出る。画面の側は触らない。

`'default'` のままでも、`src/parts/23-rpg-debug.jsx` の `DEFAULT_ATTACK_THEMES` へ1行足せば
用意済みの型(`stomp` 押しつぶし＋ビーム / `beam` ビーム / `rocks` 殴って岩が飛び散る / `claw` カクカク高速ひっかき＋角から雷撃 /
`punch` ワンツーパンチ / `magic` 魔法の玉 / `crush` 押しつぶし / `petals` 花びら / `vine` つる / `fire` 炎のビーム)
から選んで、体当たり以外の動きにできる。450ms(固有技500ms)を超える型は `THEMED_ATTACK_MS` に尺を書く。

### 血統を**新しく**作るとき

既存の血統(`pixie` `mocchi` など)を使うなら、この節は不要。新設するときだけ次も要る。

- `data/rhythm-mode.js` の `RHYTHM_MONSTER_ABILITY_BY_LINEAGE` … モンヒロビートの
  モンスターノーツの能力は**主血統で決まる**。新しい血統を割り当てないと能力が出ない
- 種族チャレンジは主血統で候補を作るので、新しい血統はそのまま新しい種族になる

### 能力値を**あとから**変えるとき

`parts/11-masu-progression.jsx` の `LEGACY_REGENERATION_STAT_BASELINES` へ、
変更前と変更後の値を並べて足す(神殿の再生が古い個体を正しく見分けるため)。
新規追加のときは不要。

## 6. 待機アニメ(全20種が持っている)

バトルと図鑑で、待っているあいだも体が動く。2026-09-24に入った仕組みで、**今いる20種すべてに
リグがある**ので、新しい子にも要る。「止まったまま」は目で見てすぐ分かる。

**`24-battle-fx.jsx` の `MONSTER_IDLE_RIGS` を手で直さない。** そこは生成物で、
正本は `tools/monster/idle-rig-build.js` の `RIGS`。1体ぶん書いて、ツールに書かせる。

```js
// tools/monster/idle-rig-build.js の RIGS へ1件
{ id:'<Id>', img:'<id>.png', body:'hover', parts:[
  { name:'wing-l', poly:[[…]], pivot:[44.3, 38.1], anim:'flapL', amp:16, dur:1300, delay:0, layer:'back' },
] },
```

| 書くもの | 中身 |
| --- | --- |
| `body` | 全体の動き。種ごとに**1つ**。`bounce` / `breathe` / `hover` / `sway` / `swim` |
| `poly` | 切り抜く範囲。元絵の左上を(0,0)・右下を(100,100)とした**%の多角形** |
| `pivot` | 回す軸。同じく元絵の% |
| `anim` | `flapL` / `flapR`(羽ばたき) / `swing`(ゆったり) / `wag`(しっぽ) / `twitch`(ときどきピクッ) / `bob`(上下) |
| `layer` | `back`(体の後ろ＝翼・しっぽ) / `front`(体の前＝耳・頭の花) |
| `keep` | 多角形の中でも拾う画素を色で絞る(`{minLum,maxLum}` / `{hue:[下,上],minSat}` / `orDark:N`)。毛や腕を巻き込まないため |

動かす部分が無い子は `parts:[]` にして全体の動きだけにしてよい(モッチー・スエゾー・
ゴーレム・モノリスがそう)。**絵は1枚のPNGのまま**で、描き足しはしない。

```bash
node tools/monster/idle-rig-build.js          # マスクPNG・images-ally.js・24-battle-fx.jsx を書く
node tools/build.js
node tools/monster/idle-rig-build.js --check  # 表とマスクが定義どおりか
node tools/monster/idle-dex-check.js          # 図鑑でも同じアニメが出るか
```

ツールが書き出すのは3か所。**どれも手で書かない。**

- `monster-hero/images/monsters/idle/<id>-<name>.png`(部分) と `<id>-body.png`(体の残り)
- `data/images/images-ally.js` の「待機アニメのマスク」区画
- `parts/24-battle-fx.jsx` の `MONSTER_IDLE_RIGS` 区画

> ミーアだけは色で翼を切り抜いた専用マスク(`mia-wing-*.png`)を使うので `masks` を直接書いている。
> ふつうは `poly` で足りる。

## 7. 検査

```bash
node tools/build.js
node tools/run-checks.js --area required 2>&1 | tail -20
node tools/run-checks.js --area monster,image 2>&1 | tail -25
```

とくに効くもの。

| 検査 | 見ているもの |
| --- | --- |
| `monster/lineage-dex-check.js` | 血統・区分・図鑑の説明文の抜け |
| `monster/idle-dex-check.js` | 待機アニメの表の抜け(図鑑とバトルで同じ動きが出るか) |
| `monster/monster-card-consistency-check.js` | 一覧カードの表示 |
| `monster/monster-art-fit-check.js` | 立ち絵が枠へ収まるか(`MONSTER_ART_CONTAIN_IDS`) |
| `monster/market-icon-check.js` | マーケットのアイコン商品の綴り |
| `image/market-icon-framing-check.js` | 丸枠への収まり(`MARKET_ICON_FRAMING`) |
| `image/art-anchor-check.js` | 顔のまんなかの基準(`ART_ANCHORS`)の書き忘れ・顔アイコンが基準どおりか・手書きの寄せが増えていないか |
| `image/monster-image-quality-check.js` | 寸法・透過・背景の残り |
| `image-asset-check.js` | 参照先の綴り・キャッシュキー |
| `image/dye-report.js` | 染色の塗り分けの下見(レポート) |
| `masu/monster-power-check.js` | 総合力の計算 |
| `ranking/bond-ranking-species-check.js` | 絆Lvランキングの種別 |
| `mode/species-challenge-*-check.js` | 種族チャレンジ(血統で選ばれる) |
| `monster/idle-rig-build.js --check` | 待機アニメの表とマスク(§6) |
| `monster/idle-dex-check.js` | 図鑑でも待機アニメが出るか |

## 8. 更新履歴・ヘルプ

**`changelog-help-update` スキルへ。** ここでは要点だけ。

- 一覧になるもの(モンスター・図鑑・マーケット・総合力)は `{t:'data', id:'…'}` が
  実データから作るので**手で書き写さない**(`monsterLineages` / `monsterPower` などのidがある)
- **専用モーションや固有技の特殊な効果はヘルプに手で書く。**
  実データから表にできないため。20種を数えたところ、**どの子も何らかの形で
  `help.js` に名前が出ている**(固有技の囲み・勇者特性・反射・氷結など)。
  「今回は書かなくてよい」と判断する前に、似た効果の子がどう書かれているかを必ず見る。ミーアには「ミーアの歌う攻撃モーション」という
  囲み(`{t:'note'}`)があり、固有技の説明にも「ピクシー・ミーアの『次ターン消費0』」と
  名指しで入っている。`grep -n "ミーア" monster-hero/data/help.js` で実例を見てから書く
- 新しいモンスター・新しい血統のお知らせには `group:'monster'` を書く（更新情報の「🐣 新モンスター」にまとまる。
  書かないと本文の言葉で見当が付き、モンヒロビートやマーケットの下へ入ってしまう。2026-09-28 ユーザー指示）
- マーケットに円盤石を並べたので、更新履歴へ
  `assistantNotice:{id:'update_notice_◯◯_v1', type:'market'}` を**必ず**付ける
  (`node tools/boot/market-notice-check.js` が見張る)
- **公開のお知らせには、絵を3種類付ける**(2026-09-29 ユーザー指示「更新情報に画像付きのモンスター説明」
  「新モンスター実装時にまた染色イメージも一緒につけて」)。
  1. `image` … キー画像1枚(助手の告知にも出る)
  2. `gallery` … その子の紹介カード(能力値の棒・間合い適性・勇者特性・固有技・EX・モンヒロビートの能力)
  3. `gallery` … **染色イメージ**(いつもの姿 → 染めた姿)。caption に「染色イメージ」と入れる
     - **部位ごとの色と濃さを、絵の下に表で載せる**(2026-10-27 社長「どの色と透明度とかわかるようにして」)。
       遊ぶ人が同じ色に染められるように、①〜⑤ごとに「部位の名前・色の見本の四角・色の札の名前・濃さ%」を並べる。
       値は手で書かず、染めるのに使った設定から出す。札の名前と見本はゲームの `MASU_COLOR_LABELS`・`MASU_COLOR_SWATCH` を読む
       (手本: `tools/image/make-kyubi-orihime-dye-preview.js` の `drawDyeTable`)。字はスマホの更新履歴でも読める大きさにする
     - 色は、色の札(27色)と濃さ(10〜100%・5%きざみ)でも、カスタムでもよい。カスタムで作ったときは、
       表にその数字を、染色の画面のカスタムの色選びに出る呼び方のまま書く(2026-10-27 社長が「カスタムの画面にも色と濃さの
       数字を出す」と決めた。それまでカスタムは数字が出ず、遊ぶ人が同じ色にできなかった)

  手本はユグドラシル種: `tools/image/make-yggdrasil-release-notice.js`(1と2)と
  `tools/image/make-yggdrasil-dye-preview.js`(3。ゲームと同じ染め方で作る。手で塗らない)。
  新しい子の分は、この2本を写して id・色・文言を差し替える。数字はデータから読ませる(手で書かない)。
  フォントは M PLUS Rounded 1c を Google Fonts から一時的に取る(リポジトリには入れない)。
  `node tools/changelog/new-monster-gallery-check.js` が、新モンスターのお知らせに紹介と染色イメージがあるかを見張る
  (タイトルに「新モンスター」と入れる。アイコンだけのお知らせは対象外)

## 9. 登録漏れを機械的に見つける

§1 の10か所を埋めても、**その子に要る場所が全部とは限らない**。
実装し終えたら、既存の子と登録先を突き合わせて差を見る。

```bash
# ローマ字id で。data 側の3ファイルは全員に出るので、出ない子がいたらそこが漏れ
for id in <新しいid> Mia Pandora Eiki KenshiMocchi Undine; do
  echo "$id => $(grep -rln "'$id'\|\"$id\"\|\b$id:" --include='*.js' --include='*.jsx' \
    monster-hero/data monster-hero/src/parts | grep -v 'game-system\|compiled' | tr '\n' ' ')"
done

# 表示名(日本語)でも同じことをする。ヘルプ・CSS・コメントは日本語で書いてあるので、
# ローマ字だけで探すと help.js と 70-bootstrap.jsx の分が丸ごと見えない
for n in <新しい表示名> ミーア パンドラ 剣士モッチー; do
  echo "### $n"; grep -rln "$n" --include='*.js' --include='*.jsx' \
    monster-hero/data monster-hero/src/parts | grep -v 'game-system\|compiled\|changelog' | tr '\n' ' '; echo
done
```

### 20種を数えた結果(2026-09-24)

| 出てくる数 | ファイル | 意味 |
| --- | --- | --- |
| 20/20 | `ally-monsters.js` `lineages.js` `help.js` `15-dye-and-art.jsx` `24-battle-fx.jsx` | **全員が持つ＝必ず要る** |
| 19/20 | `60-app.jsx` | ほぼ必ず |
| 15/20 | `breeder.js` | 円盤石を売っている子だけ(初期解放8種のうち5種は売っていない) |
| 14/20 | `20-market-notices-help.jsx` | マーケットに並ぶ子だけ |
| 12種以下 | `22-enemy-and-bond-entries` `71-screen-battle` `32-tactics-units` ほか | 効果・演出を持つ子だけ(§5) |

`images-ally.js` は8/20 としか出ないが、これは**数え方の穴**。定数名が `KENSHI_MOCCHI_IMG` の
ように id と綴りが違うので引っかからないだけで、実際は全員ぶんある。
**「出てこない＝要らない」と即断しない。**

**このスキルを書いたときも、ローマ字だけで数えて help.js と 70-bootstrap.jsx を取りこぼした。**
日本語名でも必ず引くこと。日本語のほうはコメント中の言及(「ピクシー種ならピクシー・ミーア・
パンドラが候補」など)も一緒に拾うので、出たファイルは `grep -n` で行を見て、
本当に登録が要るのかを1つずつ判断する。

## 10. 落とし穴

### 画面はふつうに動いてしまう
血統を書き忘れる・マーケットの3件のうち1件だけ足す・`MARKET_ICON_FRAMING` を書かない、
のどれも**エラーにならない**。気づけるのは §7 の検査だけなので、必ず `--area monster,image` まで通す。

### 円盤石の商品idはモンスターidと同じ
`{ id:'Mia', type:'disc' }` の `id` が解放と紐づく。アイコン商品のほうは `mia_icon` /
`mia_disc_icon` と小文字スネークで、**綴りが3件で違う**。混ぜない。

### 絵を2枚置く
`iconUrl` / `faceIconUrl` が立ち絵と同じでよいなら `const MIA_ICON = MIA_IMG;` と参照する。
同じ絵のファイルを2枚置くと `tools/image/image-report.js` が指摘する。

### 既存の保存キーを触る
解放状況は `mh_unlocked_monsters` に入っている。**新しい子を足しても保存形は変えない**
(idを1つ増やすだけ。CLAUDE.md ⑦)。
