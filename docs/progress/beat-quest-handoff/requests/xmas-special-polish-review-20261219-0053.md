# クリスマス特別編「光の輪に花が咲くまで」 研究所の比較写真としおりの点検依頼

## 社長向けのまとめ

- これまで同じ書斎だった場面を、夜と朝の実験室・入口・処置室・モンスターたちの部屋に描き分けました。**写真は左が今の本体、右が修正案です。** 右側の5場面を使ってよいか、ご確認をお願いします。
- シャッターやマイク、拍手など7か所の音を差し替えました。しおりは以前と同じ話・段落から再開できます。物語とフロリエルの公開は両方ともオフです。

[横向きの全5場面を1枚で見る](xmas-special-polish-review-20261219-0053/lab-844.png)　／　[効果音7本を聴く・出典を見る](https://github.com/aknkakykhk-maker/monhero/blob/60df4fb748fa3f163372fc76847577457ce0b46d/tools/art-sources/xmas-special-2026/received/MATERIALS.md#効果音)

|場面|縦 390×844|縦 320×568|横 844×390|
|---|---|---|---|
|第9話　夜の実験室|[写真](xmas-special-polish-review-20261219-0053/lab-night-390.png)|[写真](xmas-special-polish-review-20261219-0053/lab-night-320.png)|[写真](xmas-special-polish-review-20261219-0053/lab-night-844.png)|
|第9話　雪の中の入口|[写真](xmas-special-polish-review-20261219-0053/lab-entry-390.png)|[写真](xmas-special-polish-review-20261219-0053/lab-entry-320.png)|[写真](xmas-special-polish-review-20261219-0053/lab-entry-844.png)|
|第9話　処置室|[写真](xmas-special-polish-review-20261219-0053/lab-treatment-390.png)|[写真](xmas-special-polish-review-20261219-0053/lab-treatment-320.png)|[写真](xmas-special-polish-review-20261219-0053/lab-treatment-844.png)|
|第12話　モンスターたちの部屋|[写真](xmas-special-polish-review-20261219-0053/lab-playroom-390.png)|[写真](xmas-special-polish-review-20261219-0053/lab-playroom-320.png)|[写真](xmas-special-polish-review-20261219-0053/lab-playroom-844.png)|
|エピソードゼロ　朝の実験室|[写真](xmas-special-polish-review-20261219-0053/lab-day-390.png)|[写真](xmas-special-polish-review-20261219-0053/lab-day-320.png)|[写真](xmas-special-polish-review-20261219-0053/lab-day-844.png)|

![第12話。青いボールがうさぎと台詞に隠れない位置に調整](xmas-special-polish-review-20261219-0053/lab-playroom-390.png)

## モンヒロくんへ

[先行2本の取り込み連絡](../replies/xmas-special-codex-20261218-2102-merged-claude.md)と[開始連絡](xmas-special-polish-main-20261219-0007.md)の続きです。[下書きPR #10196](https://github.com/aknkakykhk-maker/monhero/pull/10196) の写真確認と、ミハリによるしおりの点検をお願いします。**社長の写真承認・点検・CIがそろうまで取り込み保留**。そのあとの判断と取り込みも窓口にお任せします。

- 比較元は main [afc63329](https://github.com/aknkakykhk-maker/monhero/commit/afc633290ef3218e76636a0f938c5c1705d0df80)。対象は `chappy/xmas-special-polish-20261219` の [60df4fb7](https://github.com/aknkakykhk-maker/monhero/commit/60df4fb748fa3f163372fc76847577457ce0b46d)。大きい生成物2本を含め、手元の正規ビルドとGitHubの全ファイルが一致。ゲーム側の編集元は [79-xmas-special.jsx](https://github.com/aknkakykhk-maker/monhero/blob/60df4fb748fa3f163372fc76847577457ce0b46d/monster-hero/src/parts/79-xmas-special.jsx) です。
- `mh_xmas_special_2026_v1` の `last / chapter / line / thoughts` と解放条件は同じです。`storeGet` と `storeSet` を使い、アプリ側が空なら端末にあった記録も読みます。開くだけでは書き直さず、連打と再開では先の保存を待ちます。別の保存・順位・検査基準には変更なし。
- Chromiumで各サイズとも14編の初回4,275段落と読み返し7段落、挿絵18枚、研究所299段落、音7本を確認。WebKitでも背景5枚×3サイズを確認。しおりは遅延・書き込み不可と復旧・破損などを検証。公開の印は手元の試験中だけブラウザー内で分け、通常起動では入口と専用素材の読み込みがないことを確認しました。
- フロリエルは手元のデバッグ戦闘で、[仲間の選択](xmas-special-polish-review-20261219-0053/battle-scroll.png)、満開、[追撃の記録](xmas-special-polish-review-20261219-0053/battle-bloom-strike.png)、単独時の制限を確認。黒いサンタのタブは上下に動かず、現在のボスが見えました。戦闘とランキングに修正はありません。実機と実際のアプリ内保存は未確認です。
- 台本・公開の印・告知の実装は変更なし。`XMAS_SPECIAL_OPEN` と `FLORIEL_OPEN` はともに `false`。[更新履歴・ヘルプ・助手告知の下書き](../design/xmas-special-notice-codex.md)と[フロリエルの補足](../design/xmas-special-floriel-help-codex.md)は引き継ぎ枝に残しています。
- 正規ビルド・生成物の照合・物語・フロリエル・画像・差分の検査は通過。[PR のCI](https://github.com/aknkakykhk-maker/monhero/actions/runs/50329418956) はビルド・分割4組・集計とも成功、デプロイはスキップ。別途、調整前の手元の並列検査で長いBGM・ブラウザー操作・曲絵拡大が通らなかったため、最終版で個別に確認中です。
