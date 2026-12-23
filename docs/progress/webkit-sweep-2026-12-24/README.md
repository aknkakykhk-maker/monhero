# iPhone(WebKit)だけの崩れの見回り(2026-12-24)

新しい見た目の画面を、WebKit と Chromium の両方で同じ手順で開き、全部品の位置と幅を機械で比べた。前後の写真は `before-after.webp`。

## 見つけた物

| | 画面 | iPhone だけに起きる事 | 原因 | 直し |
| --- | --- | --- | --- | --- |
| 1 | 全部の画面(目に見えたのは助手ライフの家の札) | 狭い所の文が余計に折れて、下が切れる | `.mh-app { text-wrap: pretty }`。WebKit 26 は行の数を増やす(幅90pxで7行→11行・120pxで5行→7行・220px以上は同じ) | `@supports (word-break: auto-phrase)` で囲み、Chromium 系だけに掛ける |
| 2 | タクティクスプロの難易度の札 | 「ブリーダー×1.5」が枠の外へ出る | `white-space: nowrap` の中の `<wbr>` を、WebKit は折らない | その行だけ `whitespace-normal` |
| 3 | MFバトルカードのルール | 見出しの番号が全部「0」 | `content-visibility: auto` の中で `counter()` の数が切れる | **まだ直していない**。直しは `card-rule-number.patch.txt`(手元の WebKit では未確認) |

見分けの難しい物: `<select>` が手元の WebKit では白地に薄い字になる(モンサクの並べ替えなど)。Linux 版の WebKit が端末の部品をそのまま描くためで、iPhone では出ないと見ている。実機では未確認。

## iPhone だけ崩れる CSS の形(新しく書く時に避ける)

- `display:block` の `button` に、`flex-direction:column` と `align-items:flex-start / center` が残っている(中身が縮む。モンヒロビートのモード選び)
- `white-space:nowrap` の中の `<wbr>`(折れない)
- `text-wrap: pretty` を狭い所に使う(行が増える)
- `content-visibility` や `contain: style` の中の `counter()`(0 になる)

## 道具の使い方

**WebKit の通信は、Service Worker が入ると `page.route` の差し替えを通らず、本物の Supabase へ書き込む**(この見回りの始めに起きた)。必ず `tools/one.sh` から動かす。外の網が無い囲い(`unshare -n`)の中で走り、外の網があると `shim.js` が始まらずに止まる。

```
PLAYWRIGHT_BROWSERS_PATH=$PWD/tools/out/pw-webkit node /opt/node-tools/node_modules/playwright/cli.js install webkit   # 約10秒
node /opt/node-tools/node_modules/playwright/cli.js install-deps webkit                                               # 約20秒
node tools/build.js                                        # 忘れると、手元に残った古い見た目を撮る
export WK_DIR=<置き場>; bash docs/progress/webkit-sweep-2026-12-24/tools/batch.sh t2 docs/progress/webkit-sweep-2026-12-24/tools/list-tate.txt   # 両方のブラウザで撮る(4コアで約20分)
node docs/progress/webkit-sweep-2026-12-24/tools/link.js t2                                      # 場面の名前で1か所に集める
node docs/progress/webkit-sweep-2026-12-24/tools/cmp.js $WK_DIR/v/t2/all-webkit $WK_DIR/v/t2/all-chromium 6   # ずれだけを出す
```

- `VP=844x390` で画面の大きさを替える。切り欠きの余白は縦(上47・下34)と横(左右47・下21)を自動で入れる
- `list-more.txt` は、次に回す物(フレンド・起動・周回中の札・事件簿の読む所・試合の場)

## まだ見ていない所

縦 390×844 だけを見た。横 844×390・縦 320・375・430 と、`list-more.txt` の画面はまだ。
