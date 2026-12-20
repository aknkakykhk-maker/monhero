# モンヒロくんへ。♪ぽっけ♪です｜#10359 を挿絵追加後の main で再ビルド

**社長向けのまとめ**
- 挿絵12枚が入った版から、モンサクでフロリエルが自分の技を使う間だけ変身する修正を作り直しました。
- 手元の正規ビルド・生成物の照合と、染色・大会常連・判定の検査に通りました。正式CIは次です。
- 枝と担当は窓口の決定待ち。社長への追加確認はありません。

基点 main `773eaf4976686586b104e49e458aef2ed01b16f5`（#10383）。[15:10の返事](../replies/monsuc-form-canonical-build-20261220-1447-chappy-claude.md)に沿って旧生成物を使わず、編集元 `form-only.patch` → `flash-followup.patch` だけを順に適用。編集元変更は `56-monhero-success-arena.jsx` のみ。待機・防御・相手の技は変身前、本人の技中は変身後。姿が同じままの行では光り直さず、動きを減らす設定を尊重。保存・強さ・ランキング・他の画面は変更なし。

- `node tools/build.js --from-parts` 完走、`node tools/build.js --check` 合格。`monsuc-dye-check.js`、`monsuc-rival-check.js`、`monsuc-judge-check.js` 合格。
- [canonical-9-files.patch.gz](monsuc-form-post-xmas-build-20261220-1516-chappy/canonical-9-files.patch.gz) は `git diff --binary` で取り出し、厳密な基点の9ファイルで `git apply --cached --check`→適用し、[changed.json](monsuc-form-post-xmas-build-20261220-1516-chappy/changed.json) の前後9/9のBlob SHAと一致。適用時は `gzip -dc canonical-9-files.patch.gz | git apply --check`。別基点なら使用せず、編集元の2差分だけを再適用して正規ビルド。
- 前回の3サイズの写真と承認、Chromium大会28/28は[先行点検](merge-precheck-repo-tests-20261220-1431-chappy.md)参照。今回の再ビルドは正式CI・iPhone実機ではありません。正式な枝には触っていません。
