# 土1 画面の大きさと向き — 決まり(2026-12-27)

持つ人: 高さ=クロオビくん / 回した横=ゴホウビくん(次の担当へ引き継ぎ)。
**新しい計算を画面ごとに作らない。今ある名前を使い、値は1か所で直す。**

## 使う物

| ほしい物 | CSS | JS |
| --- | --- | --- |
| 画面の高さ | `var(--mh-vh)` | `window.innerHeight`(回した横も見るなら `viewSize().h`) |
| 画面の幅 | `100%`(回した横は `var(--mh-vw)`) | `window.innerWidth`(同 `viewSize().w`) |
| 切り欠き・下の線の余白 | `var(--mh-sa-top)` `-bottom` `-left` `-right`(回した横の中では、右のほかは0。器が取る) | 読まない |
| 画面いっぱいの重ね | `position:fixed; inset:0` | - |
| 回した横の、押した点・箱 | - | `RHYTHM_VIEW_ROTATION.point` / `unpoint` / `rectOf`(`viewRectOf(el)`) |
| 回した横の `@media` | `ViewCss` で囲む | - |

`viewSize` `viewRectOf` `ViewCss` は `28-view-turn.jsx`(枝 `claude/gohoubi-turned-view`)。

## してはいけない事

- `100svh` `100dvh` `100vh` `screen.height` `visualViewport.height` `documentElement.clientHeight` を、画面の側で自分で読む(キーボードの出入りを見る所だけは別)
- 「下が黒いから」と、その画面だけ `bottom:-47px` や余白で直す
- 下の余白を、器と画面の両方で引く。ふつうの画面(`.mh-app` の中)は器が下の余白を取っている。自分で取るのは `fixed` の重ねだけ

## 黒い帯の原因

iPhone(iOS 26 から)でアイコンから開くと、`innerHeight`・`100svh`・`100dvh`・`fixed` の下の端が、時計の帯のぶん短く返る。`100lvh` と `screen.height` は正しい。

| 390×844 の端末 | 計算 | 帯 |
| --- | --- | --- |
| ふつうの画面 | 844 − 47(短い分) − 34(下の余白) = 763 で終わる | **81** |
| 回した横・重ねの画面 | 844 − 47 = 797 で終わる | **47** |

窓口が社長の写真(iOS 27.2.1)から測った81と47に、どちらも一致した。上の47は「短い分」と「`body` の上の余白」で2回引かれていた。

外の報告(実測): [LivingSparks10](https://livingsparks10.github.io/ios-pwa-status-bar-gap/)(起動直後 `innerHeight` 873・`100lvh` 932)、[WebKit 301994](https://bugs.webkit.org/show_bug.cgi?id=301994)(27 でも再発の報告・未解決)。どちらも検索の要約で読んだ物で、元のページの全文は読んでいない。

## 直し(枝 `claude/screen-fill-ios-1227`・既定は切)

- 配る HTML の `__mhFill`: `--mh-vh` を `min(100lvh, 100svh + 上の余白)` にし、`innerHeight` が短い時は `body` の高さを返す。`body` を重ねの基準にする
- 下の余白は `body` でなく `.mh-app` の直下の器が持つ。画面の地の色と、下の案内の帯が、下の端まで続く
- 効くのは「iPhone のアイコンから」かつ「デバッグの『画面を下まで使う』が入」の時だけ。Android・PC・ブラウザの中は入でも変わらない
- 検査: `tools/boot/screen-fill-check.js`(短く返る・正しく返る・途中で変わる・大きい iPhone・切り欠き無し・古いアイコン・ブラウザの中・Android)

## `@media` の高さの境目

`@media` は短いままの高さで決まり、直しても変わらない。797〜844・873〜932 の間で形が替わる縦の `@media` は無い(12/27 に全部の部品を数えた)。
高さ812の端末だけは 768 と返るので、`max-height:780px` の詰めた形になる(切れはしない)。**縦の高さの境目を新しく作る時は 780 より上に置かない。** 器の大きさで替えるなら `@container` を使う(正しい高さで決まる)。

## まだ分からない事

- 短く返した所の外が、社長の iPhone で本当に描かれ、押せるか。手元の Chromium では分からない。入にして「画面の高さを測る」の写真1枚で分かる

## 回した横の右の端(下の線の34)

社長の決め(2026-11-12「端に何も描かれていない帯ができて小さく見える」)のとおり、器は端まで描く。押す物だけが線を避ける。
直しが入の時は、回した中の `--mh-sa-right` に下の線の余白が入る(元の値は `frameStyle` の `--mh-foot-right`)。
**右の端に押す物を置く画面は `padding-right: var(--mh-sa-right)` を足す。** 背景は端まで敷いたままにする。演奏・曲えらび・ランキング・モード選び・ビートクエストの戦いと相棒選びは、押す物が線に入らない事を測った。それ以外の回した画面は測っていない。

## 写真(再現した物。実機ではない)

写真は枝 `claude/screen-fill-ios-1227` の `docs/progress/screen-fill-2026-12-27/` にある。`1-tate` `2-tate` `3-tate`(縦・390×844・上47・下34・797と短く返る形)/ `4-mawashita-yoko`(縦のまま横画面ボタンで回した形)
