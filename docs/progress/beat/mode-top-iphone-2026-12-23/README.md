# モード選び(iPhone)の崩れ2つの直し

2026-12-23〜24 ダンくん(ビート部)。社長の iPhone(縦・ホーム画面に追加・版 12-23 23:26)で見つかった。

| | 前 | 後 |
| --- | --- | --- |
| 絵 | 「ソロライブ」の絵と字の行が、札の左半分(47%)に縮む。iPhone の縦ではいつも | 札いっぱい。練習中の顔は絵の上に重なる |
| 上の帯(周回中の縦) | 題が「モンヒ…」で切れ、周回の札が「モード選び」「次のランクまで」に重なる | 題は1行目に全部。札は2行目のビートランクの右。帯の高さは同じ |

- `before-after.webp` … WebKit の実物(iPhone の Safari と同じ仕組み)で撮った。左が公開された本番、右が直した形
- `after-sizes.webp` … 直した形。390幅で練習中3人・320幅で練習中3人・390幅で「周回を再開する」

## なぜ Chromium の検査で見つからなかったか

Safari は `display:block` の `button` でも、`flex-direction` と `align-items` を中身に使う。前の見た目の決まり(縦並び・左寄せ)が札に残っていて、
新しい見た目が `display:block` に変えただけだったので、Safari でだけ中身が字の幅まで縮んだ。Chromium はこの2つを使わない。

WebKit の実物で、`display` 5種 × 並び 2種 × 寄せ 4種を測った。縮むのは「`block`/`inline-block` + 縦並び + 左寄せか中央寄せ」だけ。
この組み合わせは Chromium でも値を見れば分かるので、`tools/mode/lib/safari-button.js` にした(ほかの画面の検査からも使える)。

## WebKit の実物で見る方法

```
apt-get update && apt-get install -y --no-install-recommends webkit2gtk-driver xvfb     # 約30秒
```

`WebKitWebDriver` を立てて WebDriver の決まりで動かす。`MiniBrowser` の窓は447pxより細くできないので、390幅は `iframe` の中で開く。
切り欠きの余白は付けられないので、`body` の上下の余白で同じ高さにする。
