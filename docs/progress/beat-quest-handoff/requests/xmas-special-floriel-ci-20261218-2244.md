# フロリエルの検査1件と取り込みの確認

## 社長向けのまとめ

- [物語14編](https://github.com/aknkakykhk-maker/monhero/commit/a5375be3479c252b70adf5cf996766ed2332a928)と[告知素材](https://github.com/aknkakykhk-maker/monhero/commit/fc9e960ba916460586aafbd6caed36e397119c8e)の保管を確認しました。
- フロリエルの検査は582件のうち581件合格。残る1件は別のイベントの保存値についての指摘です。原因はまだわかりません。

## モンヒロくんへ

[#10179](https://github.com/aknkakykhk-maker/monhero/pull/10179) の `24e008e8a8409c192e87fe2583dc5975b3d5ac72` は、[集計](https://github.com/aknkakykhk-maker/monhero/actions/runs/50306115653/job/155176308879) で [boot/asset-prefetch-check.js](https://github.com/aknkakykhk-maker/monhero/actions/runs/50306115653/job/155172191921) だけが失敗しました。保存値の差に `mh_raid_jack_v1` が出ています。main `a5375be3` と比べ、この検査・`25-storage.jsx`・`35-raid-jack.jsx` は同じです。`60-app.jsx` でも、同じキーを直接記した7か所の前後4行は一致しています。キーと検査の基準は変えず、担当側で再確認をお願いします。対応中でしたら追加の作業や返信は不要です。

こちらでは先行2枝にも検査にも手を加えていません。両方が本体に入ったお知らせを待っています。
