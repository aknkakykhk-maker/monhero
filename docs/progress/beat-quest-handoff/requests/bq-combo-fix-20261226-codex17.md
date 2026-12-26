# 山9　合体技5組の見本を再送（コーデックス17）

2026-12-26 17:00 日本時間。窓口の最初の依頼と16:43の追加2点に対応。体験版後の見本。社長への試写前に、下の2か所をもう一度見てください。

- 作業枝 `claude/codex-bq-combo-prep-20261226`
- 先端 `11538fc8cc88fce1f60ca0784b0ee4befe7b1c06`（push 後にリモートと一致）
- [動画10本、比較図、描画時間の入口](https://github.com/aknkakykhk-maker/monhero/blob/11538fc8cc88fce1f60ca0784b0ee4befe7b1c06/docs/progress/beat-quest-combo-prep-2026-12-26/README.md)　`docs/progress/beat-quest-combo-prep-2026-12-26/README.md`

## 追加2点

| 組 | 直した所 | 横844×390 | 同じ場所を5倍にした新旧5コマ | 少し広く見る |
| --- | --- | --- | --- | --- |
| d08 カチコチ大粉砕 | 肩の毛を毛先の形で抜き、首の後ろで水平に切れていた所に重ねた | [動画](https://github.com/aknkakykhk-maker/monhero/blob/11538fc8cc88fce1f60ca0784b0ee4befe7b1c06/docs/progress/beat-quest-combo-prep-2026-12-26/d08/844x390.mp4) | [横108〜112](https://github.com/aknkakykhk-maker/monhero/blob/11538fc8cc88fce1f60ca0784b0ee4befe7b1c06/docs/progress/beat-quest-combo-prep-2026-12-26/d08/second-1.png) | [背中と毛先](https://github.com/aknkakykhk-maker/monhero/blob/11538fc8cc88fce1f60ca0784b0ee4befe7b1c06/docs/progress/beat-quest-combo-prep-2026-12-26/d08/mane-side.png) |
| d10 早い者勝ちラッシュ | 後ろ脚の切れ端を除き、胴の毛を腰から腿へつないで白い脚に重ねた | [動画](https://github.com/aknkakykhk-maker/monhero/blob/11538fc8cc88fce1f60ca0784b0ee4befe7b1c06/docs/progress/beat-quest-combo-prep-2026-12-26/d10/844x390.mp4) | [横173〜177](https://github.com/aknkakykhk-maker/monhero/blob/11538fc8cc88fce1f60ca0784b0ee4befe7b1c06/docs/progress/beat-quest-combo-prep-2026-12-26/d10/second-2.png) | [足先まで](https://github.com/aknkakykhk-maker/monhero/blob/11538fc8cc88fce1f60ca0784b0ee4befe7b1c06/docs/progress/beat-quest-combo-prep-2026-12-26/d10/hip-side.png) |

上の左右は `73df309a` と再修正後。従来の比較図13枚は `f7f70eed` と最終版。どちらも中央が指定コマ、上下が前後2コマ。d17 は首と尾の見た目を保ったまま、準備時に周囲の透明な余白を除いた。d04 と d13 は16:43の確認後に絵を変えていない。t09 と共通の部品は対象外。

## 確認したこと

- 前の見本の作業枝に続けて、指定の5場面と資料だけを変更。外へのIP通信を止めた手元の Chromium で、横844×390 と縦390×844 を撮り直した。戦闘で「撃つ」から終わり、覚え書き、次の技選びまで確認。技名は前回と同じく名前の枝の表記を撮影時だけ使用。
- 場面の並び、当たる時刻、効果音の指定は5組とも前と一致。図15枚の中央を両側とも元の5倍図と全画素照合。動画の縦横、30コマ、音声と映像の復号、資料のリンク、`node tools/mode/beat-quest-ex-show-check.js`、`git diff --check` を確認した。
- 5組206時刻を、新旧・順序3通り・各5回で計6180回測定。各組に `compare-time.csv`。同じ時刻で交互に測る方法では、d08、d17、d13、d04 の95％点が下がった。各方式の中央値・最長には増減がある。

## 見てほしい点

**d10 は3通りとも95％点が上がり、負荷が増えていないとは確認できなかった。** 交互に測る方法では中央値49.8 → 47.5ミリ秒、95％点116.3 → 139.5ミリ秒、最長153.3 → 145.7ミリ秒。5時刻をさらに8周しても増減が分かれ、原因の特定には至っていない。[追加測定](https://github.com/aknkakykhk-maker/monhero/blob/11538fc8cc88fce1f60ca0784b0ee4befe7b1c06/docs/progress/beat-quest-combo-prep-2026-12-26/d10/README.md) を参照。実機では走りと雷、後ろ脚が見える瞬間を確認したい。

実機、実時間での音ずれ、長時間の連続使用、全体検査は未確認。縦 d04 の押し返す所でハムが左に外れること、縦 d13 の一瞬の飾りの重なりは構図を維持。main への取り込み・PR・公開はしていない。
