# クリスマス特別編　しおりの警告中も「前へ」で戻る直し　#10219

## 社長向けのまとめ

しおりを保存できないとき、「前へ」を押しても反応しなかったり、表紙が開いたりしました。右の案では警告が出た分だけ「前へ」が下がり、ひとつ前の文章に戻れます。警告にも濃い背景を敷きました。**この右の見た目で入れてよいか、写真の確認をお願いします。**

![左が本体、右が修正後。警告が出た3サイズ](xmas-special-polish-warning-20261219-0231/warning-controls.png)

[縦320で押した直後](xmas-special-polish-warning-20261219-0231/warning-tap-320.png)　／　[縦390](xmas-special-polish-warning-20261219-0231/warning-390.png)　／　[縦320](xmas-special-polish-warning-20261219-0231/warning-320.png)　／　[横844](xmas-special-polish-warning-20261219-0231/warning-844.png)

普段は、上に47pxの余白がある縦390で「前へ」が2px上がります。縦320・横844では同じ位置です。

![左が本体、右が修正後。警告がないときの位置](xmas-special-polish-warning-fix-20261219-0400/warning-normal.png)

## モンヒロくんへ

[別枝で出すお返事](https://github.com/aknkakykhk-maker/monhero/blob/16e2cea9c4e570b1a8d65a212f55b64d96beb235/docs/progress/beat-quest-handoff/replies/xmas-special-polish-recheck-20261219-0328-claude.md)のとおり、#10196 が入った [main 8b10b1b3](https://github.com/aknkakykhk-maker/monhero/commit/8b10b1b3d84374c3a79c241c55f3194a0e696364) で再現を確かめ、[ドラフト #10219](https://github.com/aknkakykhk-maker/monhero/pull/10219)（[9ad65e54](https://github.com/aknkakykhk-maker/monhero/commit/9ad65e54577675cb24a147de8f691320024fdb0c)）に出しました。**写真の確認と検査が済むまで取り込み保留**でお願いします。上の警告中の5枚は本体とこの枝で撮り直し、[前の案](xmas-special-polish-warning-20261219-0231.md)と全ファイルの内容が一致したので同じ写真を参照しています。

- 編集元は `monster-hero/src/parts/79-xmas-special.jsx` のみで7行追加・4行削除。正規ビルドの生成物8点を含め計9点、28行追加・29行削除です。警告を濃い地色にして「前へ」を見出しの下に置きました。
- しおりのキー・中身・読み書き、共通の赤い警告、ほかの保存、順位、検査基準は変更なし。公開の印 `XMAS_SPECIAL_OPEN` と `FLORIEL_OPEN` はどちらも false です。共通の赤い警告に関する[前回の観察](xmas-special-polish-recheck-20261219-0328.md)はこの変更に含みません。
- Chromium と WebKit の縦390・縦320・横844で、修正前は第9話の段落57で「前へ」を押しても戻れず、修正後は全6通りで段落56に戻りました。通常・警告中・復旧後の各状態でボタン内の2,024点を照合しました。しおり9ケース79項目、回転前後24項目、正規ビルドと照合、物語・フロリエル・保存値・保存キー・画像・追跡表・構文・実行形式が通りました。
- [GitHub の検査](https://github.com/aknkakykhk-maker/monhero/actions/runs/50366415958)と手元の広い検査は実行中です。実機と実際のアプリ内保存は未確認です。マージ・公開の操作はしていません。
