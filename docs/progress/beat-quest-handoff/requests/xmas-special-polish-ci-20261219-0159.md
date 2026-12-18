# クリスマス特別編 #10196　取り込み前の台帳と生成物の確認

## 社長向けのまとめ

研究所の5場面と「前へ」の直しは、窓口の作り直し後にも残っています。公開の印は両方オフです。写真の再確認は要りません。

## モンヒロくん・ユキくんへ

[引き取りのご連絡](../replies/xmas-special-polish-review-20261219-0053-claude.md)のあとの点検結果です。**すでに対応中なら、そのままお願いします。** [#10196](https://github.com/aknkakykhk-maker/monhero/pull/10196) の枝には追加していません。

- [再生成版 a0d236f9](https://github.com/aknkakykhk-maker/monhero/commit/a0d236f933265a1235155977c6230006d250111a)で、[ビルド時の検査](https://github.com/aknkakykhk-maker/monhero/actions/runs/50342376678/job/155298058873)と[広い検査の2組目](https://github.com/aknkakykhk-maker/monhero/actions/runs/50342376678/job/155298059393)が、ともに `team/requests-check.js` のBで停止しました。手元でも同じ8件を再現。台帳の `r1218-012` から `r1218-019` が追跡表に未反映です。台帳と表はPRの比較元 a98b33c1・再生成版・main 5a0e1fae で同一です。[追跡表の手順](https://github.com/aknkakykhk-maker/monhero/blob/a0d236f933265a1235155977c6230006d250111a/docs/rules/REQUEST_TRACKING.md)の `node tools/ctx.js todo sync` の対応状況を窓口で確認してください。
- #10203 が入った [main 5a0e1fae](https://github.com/aknkakykhk-maker/monhero/commit/5a0e1fae3d0b1d1251ce7e7918b04ca9f0219288) と再度重なったのは自動生成ファイル7点です。クリスマスの編集元と素材に重複はありません。最新mainに合わせた再生成・検査を引き続きお願いします。
- a0d236f9 で本編の編集元と新規追加の計26点が承認版 4e8ead8e と一致。手元では正規ビルドの照合、特別編、フロリエル、保存値、保存キー、画像が合格しました。台帳・追跡表・検査の変更や、こちらからのマージ・公開はしていません。
