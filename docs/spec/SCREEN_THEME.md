# 画面テーマ(ハロウィン / クラシック)

2026-09-30 ユーザー要望「他画面もハロウィン仕様に変更したい」「設定でいじれるように」。
回答: 範囲は**バトル・演奏中も含めて全部**／作り方は**色と小さな飾り**(画像なし)／設定は**画面の種類ごと**／
**11月になったら自動でクラシック**(自分で選んだ人はそのまま)。

## 仕組み

| もの | 置き場所 |
| --- | --- |
| 画面の種類・期間・おまかせの解決 | `src/parts/13-bgm-and-rhythm-settings.jsx` の `SCREEN_THEME_*` / `resolveScreenTheme` / `screenThemeCategory` / `screenThemeFor` |
| 保存 | 新しいキー `mh_screen_theme_v1` = `{ menu, market, temple, battle, rhythm }`(各 `auto`/`halloween`/`classic`)。タイトル・ホームは既存の `mh_title_art` / `mh_home_art`(`auto` も入る) |
| 画面への反映 | 一番外の箱 `.mh-app` に `data-mh-theme="halloween|classic"`(いまの gameState の種類で決まる) |
| 共通の色・夜空・飾り | `index.html` の `[data-mh-theme="halloween"]`(`--mh-*` の差し替え・`.mh-screen-shell` の背景・`.mh-title-dialog`・`--mh-bubble-bg`) |
| Tailwind の紺色の置き換え | `tools/theme/halloween-theme-css.js`。`tools/build-tailwind.js` が tailwind.css の末尾へ足す(slate/gray/zinc と暗い indigo/blue を同じ明るさの紫へ) |
| 設定 | `51-screen-settings.jsx` の `ScreenThemeModal`(タイトル画面の設定とHOMEの設定の両方から) |

- `auto` は**見るたびに**今の時刻で決める(`SCREEN_THEME_HALLOWEEN_UNTIL` = 2026-11-01 00:00 JST)。index.html のタイトル画像の先読みも同じ時刻を持っている
- 来年また使うときは `SCREEN_THEME_HALLOWEEN_UNTIL` を期間ごとの表にする

## 進み具合

| 回 | 中身 | 状態 |
| --- | --- | --- |
| 1 | 土台・設定・メニュー画面・マーケット・神殿(色と飾り) | 済 |
| 2 | マーケットと神殿の飾り。`.mh-app` に敷いた夜空・月・コウモリ・かぼちゃがそのまま出るので専用の飾りは足さない | 済 |
| 3 | バトル(えらび〜バトル中〜リザルト)。`ready:false` を外した。えらび系・リザルトは共通の紫。バトル中は色の置き換えだけで、全面の重ねは置かない(置くと iPhone で重くなり、画面の軽さが自動で下がって敵の待機の動きが止まった。下の注意を参照) | 済 |
| 4 | モンヒロビート(曲えらび・演奏)。`ready:false` を外した。シアンだけオレンジへ寄せる(`RHYTHM_MAP`・`data-mh-theme-category=rhythm` のときだけ)。演奏中のノーツ・判定は class ではなく個別の色なので変えていない | 済 |

全部の種類が出せる状態になった。

## オレンジの強め方(2026-09-30)

- 明るい indigo(200〜700)を、ハロウィンのときだけかぼちゃ色のオレンジへ置き換える(`tools/theme/halloween-theme-css.js` の `PUMPKIN`)。白い文字を載せる500〜700は深いオレンジ。モードごとの色(`style` の色)は意味を持つので置き換えない
- `.mh-app` 自身にも夜空・コウモリ・かぼちゃを敷き、`.mh-screen-shell` を使わないバトル系の画面にも透けて見えるようにした
- `build-tailwind.js` の指紋に `halloween-theme-css.js` を入れた(これが無いと、色の規則を直しても tailwind.css が作り直されない)

## 注意: バトル中に全面の重ねを置かない(2026-09-30)

- 敵の待機の動きは `data-tactics-look="rich"` のときだけ動く。端末が重いと、見張りが画面の軽さを自動で下げ(`calm` になる)、敵の待機の動きが止まる。設定の表示は「動かす」のまま
- 一度、バトル中の戦場の上へ `[data-battle-speed]::after` で全面の飾りを重ねたところ、iPhone でこれが起きた。**バトル中の画面には、全面の飾り・背景の重ね・`isolation` を足さない**

## ホーム画面のクリスマス(2026-11-25・r1125-059)

- `HOME_ART_OPTIONS` の先頭に `xmas`(縦 853×1516 / 横 1671×941 / 正方形 1254×1254 の JPEG・ハロウィンと同じ重さ)。素材は `tools/art-sources/promo/xmas-2026/received/` の `_v2` の3枚(改訂版)
- 出す期間はクリスマスのイベントと同じ(`RAID_XMAS_START_AT` 〜 `RAID_XMAS_EVENT.endAt` = 11/30 10:00 〜 12/31 4:00)。見るたびに時刻で決める(保存しない)
  - 開始前は選択肢に出さない(`homeArtOptionsAt`)。アレンジの窓と画面テーマの窓(ホームの行だけ「クリスマス」の札が増える)の両方
  - おまかせは期間中だけクリスマス、そのあとはクラシック(`resolveHomeArt`)。自分で選んだ人は期間のあとも選んだまま
  - 保存キー `mh_home_art` に値 `'xmas'` が入るだけ。知らない値は `'auto'` に戻る読み方はそのまま。開始前に `'xmas'` が入っていても(時計を戻した等)おまかせと同じに決める
- タイトル画像のクリスマスは下の節(r1125-061)

## タイトル画面のクリスマス(2026-11-25・r1125-061)

- `TITLE_ART_OPTIONS` の先頭に `xmas`(縦 941×1672 / 横 1672×941 / ほぼ正方形 1354×1162 の JPEG・ハロウィンと同じ形)。正方形は原本の上40px・下138pxを切ってから広げた
- 期間・おまかせ・開始前に出さない決まりはホームと同じ(`TITLE_ART_XMAS_FROM`〜`UNTIL`・`titleArtOptionsAt`)。保存キー `mh_title_art` に値 `'xmas'` が入るだけ
- `index.html` の先読み(`TITLE_ARTS`・`TITLE_ARTS_WIDE`・`TITLE_ARTS_SQUARE` とおまかせの時刻)も同じ時刻を持っている。変えるときは両方そろえる

## タイトルとホームのお正月(2026-12-26・r1226-127・132・136)

- `TITLE_ART_OPTIONS`・`HOME_ART_OPTIONS` の先頭に `newyear`「お正月」。いまは縦の絵だけ(タイトル 941×1672 / ホーム 853×1516)。素材は `tools/art-sources/promo/newyear-2027/received/`
- おまかせで出すのは **2027-01-01 0:00 〜 01-08 4:00**(`NEWYEAR_ART_FROM`〜`UNTIL`・タイトルとホームで同じ)。始まる前は選択肢に出さない・自分で選んだ人は終わったあとも選んだまま、はクリスマスと同じ。クリスマスが終わる 12/31 4:00 から 1/1 0:00 まではふだんの絵
- 始まる前の id が保存に入っていた時(時計を戻した等)は、おまかせと同じ絵にする(`titleArtAuto`・`homeArtAuto`)
- `index.html` の先読み(`tools/site-source.html` の `newyearFrom`・`newyearUntil`)も同じ時刻を持っている。食い違いは `node tools/boot/season-art-check.js` が止める
- **横長・四角の画面では、その形の絵が届くまで、タイトルもホームもふだんの絵(クラシック)を出す**(`shapeOnly:true`・先読みは `TITLE_ARTS_SHAPE_ONLY`)。縦の絵を真ん中に置くと両脇がぼかしになって見劣りするため(窓口 2026-12-26)。
  形は画面ごとに決まる: タブレット縦(768×1024)は、タイトルが縦の絵、ホームが四角の絵
- **横長(wide)と四角(square)の絵を足す時**: ①`monster-hero/data/images/` に `title-screen-newyear-wide.jpg`・`-square.jpg`、`home-background-newyear-wide.jpg`・`-square.jpg` を置く ②選択肢の `wideSrc`・`squareSrc` に書く ③タイトルは先読みの `TITLE_ARTS_WIDE`・`TITLE_ARTS_SQUARE` にも書く。
  これだけで、その形の画面でも出る(`shapeOnly` は残しておいてよい)。1枚ずつ足してもよい。題字の下の端がほかの季節の絵と違う時は、扉の CSS に `--logo` を足す
- 縦のぼかし版(`TITLE_THUMBS`)は `node tools/boot/boot-art-thumbs.js` が `index.html` に書くので、その行を `tools/site-source.html` へ写す
- 写真は `SHOT_DIR=<置き場> AT=2027-01-01T10:00:00+09:00 node tools/boot/season-art-shoot.js`
