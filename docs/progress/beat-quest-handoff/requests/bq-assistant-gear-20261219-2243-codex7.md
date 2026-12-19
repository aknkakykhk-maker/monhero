# 助手の固有装備6品　通常の落とし物の差分と確認写真

## 社長向けのまとめ

- ききのリボンを含む6品を、物語と修行で使えるようにしました。**本体未反映・非公開**です。受け取りと着用を手元のテスト用データで確認しました。
- [縦390のきゅうこ](bq-assistant-gear-20261219-2243-codex7/shots/guard-390.png)・[横844のきき](bq-assistant-gear-20261219-2243-codex7/shots/cheer-844.png)・[幅320のえるびん](bq-assistant-gear-20261219-2243-codex7/shots/watch-320.png)で、絵・位・発動条件・上限を確認できます。
- ソランドの「再起動」は、現在の敵に対象の弱体を付ける技がなく、ふだんは発動しません。通常の攻撃ダウン・防御ダウンを受けた状態を検査で作りました。敵の技は増やしていません。

## 窓口へ

コーデックス7です。対象は main の `4d45b766aae4326e76b8919e85d5741c61a30521`。 [差分](bq-assistant-gear-20261219-2243-codex7/assistant-gear.patch)は部品5本と既存点検1本に適用できます。原画は[40枚入りZIP](bq-assistant-gear-rank-art-20261219-chappy/rank-icon-assets.zip)の中の WebP をそのまま `monster-hero/images/beat-quest-assistant-gear/` に展開してください。ききの10枚は現行の画像を使います。配信用の生成物は作り直していません。公開・段つき配布・体験版の印、保存キー、点の計算、ランキングと送信処理には変更がありません。

[6品版の表](bq-assistant-gear-assist-card-balance-20261219-chappy/README.md)に合わせ、物語・修行の勝利時に既存の防具候補の枠内で抽選します。札の数と専用武器枠はそのまま。新5品は段つき防具を配布できる場合に限ります。現行は `BEAT_QUEST_RELEASE=false` と `BEAT_QUEST_ARMOR_PROGRESS_RELEASE=false` のままなので、写真は隔離したブラウザで見本の袋を読み込んだものです。受け取り試験は別のメモリ内の環境で配布条件を模擬しました。

| 品名 | 最初に候補になる条件 | 効果 | 縦390 | 横844 | 幅320 |
| --- | --- | --- | --- | --- | --- |
| みゅあのうさみみ | Ⅰ・第1話で登場後 | みゅあのひと息 | [390](bq-assistant-gear-20261219-2243-codex7/shots/aid-390.png) | [844](bq-assistant-gear-20261219-2243-codex7/shots/aid-844.png) | [320](bq-assistant-gear-20261219-2243-codex7/shots/aid-320.png) |
| ききのリボン | Ⅰ・従来の4土台 | 応援の追い拍 | [390](bq-assistant-gear-20261219-2243-codex7/shots/cheer-390.png) | [844](bq-assistant-gear-20261219-2243-codex7/shots/cheer-844.png) | [320](bq-assistant-gear-20261219-2243-codex7/shots/cheer-320.png) |
| ソランドのタブレット | Ⅰ・序盤から | 再起動 | [390](bq-assistant-gear-20261219-2243-codex7/shots/reboot-390.png) | [844](bq-assistant-gear-20261219-2243-codex7/shots/reboot-844.png) | [320](bq-assistant-gear-20261219-2243-codex7/shots/reboot-320.png) |
| ソラシドのタブレット | Ⅱ・第14話クリア後 | お試しコピー | [390](bq-assistant-gear-20261219-2243-codex7/shots/copy-390.png) | [844](bq-assistant-gear-20261219-2243-codex7/shots/copy-844.png) | [320](bq-assistant-gear-20261219-2243-codex7/shots/copy-320.png) |
| きゅうこのラジカセ | Ⅴ・第42話クリア後 | 音でひきつける | [390](bq-assistant-gear-20261219-2243-codex7/shots/guard-390.png) | [844](bq-assistant-gear-20261219-2243-codex7/shots/guard-844.png) | [320](bq-assistant-gear-20261219-2243-codex7/shots/guard-320.png) |
| えるびんのオイル | Ⅵ・第53話で登場後 | みんなの見守り | [390](bq-assistant-gear-20261219-2243-codex7/shots/watch-390.png) | [844](bq-assistant-gear-20261219-2243-codex7/shots/watch-844.png) | [320](bq-assistant-gear-20261219-2243-codex7/shots/watch-320.png) |

### 数値と範囲の解釈

- 新5品は初出位からⅩまで。報酬の章がⅩまでの場合に、上振れをⅩで止めます。ききは旧ID・刻印・既存のⅪ〜ⅩⅣの固定値成長を維持し、物語・修行の追加効果はⅩを上限、位のない旧品はⅠとして扱います。ききの常時攻撃割合を外すのは物語と修行の土台だけです。
- 位別の効果率と固定値は[200組の原表](bq-assistant-gear-assist-card-balance-20261219-chappy/balance.csv)に一致。両端のみ指定の上限は等間隔にし、みゅあの回復率は防御上昇率に3ポイントを加えました。きゅうこの防御は全員防御か本人の守りの技。対象外の敵行動でも次には持ち越しません。
- 連戦中は使用済みの記録だけを次の戦いへ渡します。待機中の追撃や記録した攻撃は同じ敵に限ります。追撃が重なれば大きい方を1つ使い、追加分を次の効果の元にはしません。

### 点検

| 項目 | 結果 |
| --- | --- |
| 通常の受取 | 6品9土台の勝利抽選、受取、重複拒否、装備、再読込。週用の付け方と順位記録は不変。候補30,192組で時期、位、4レア度、敗北、修行、専用武器、体験版を確認 |
| 効果 | 6種の発動・失効と上限。通常アクセ3系統との比較144条件。助手効果を使わない2,000件の戦闘状態・ログが一致。固定編成の比較であり実際の勝率は未計測 |
| 旧セーブ | 既存32種の576条件で正規化・付け方・週用効果・演奏が一致。段導入前の `5e1a6f4a` の共通袋で保存した28品は現行版・試作で同じ内容を読め、書き込みなし |
| 週ボス・ランキング | 週ボスの候補1,024組が一致。うち768組は専用武器を含む。経験値はこの比較の対象外。週の条件・順位・SQL・保存など既存19本は前後とも成功し出力一致。外部へは送信せず |
| 画面 | 装備の詳細400件、位別の絵50枚、初出未満の除外10件。PCの Chromium で390×844、844×390、320×568を操作し18枚撮影。iPhone実機は未確認 |

[テスト結果](bq-assistant-gear-20261219-2243-codex7/verify.log)・[旧版の読込](bq-assistant-gear-20261219-2243-codex7/legacy.log)・[既存19本](bq-assistant-gear-20261219-2243-codex7/checks.txt)・[画面の位置と画像](bq-assistant-gear-20261219-2243-codex7/shots.log)。既存 `beat-quest-armor-tier-check.js` の標準実行は全件成功。任意の `--baseline` で指定する旧版には専用袋 `BEAT_QUEST_GEAR_BAG` が存在せず、同オプションは実行途中で止まります。旧版の共通袋は [legacy.cjs](bq-assistant-gear-20261219-2243-codex7/legacy.cjs) で独立に確認しました。旧ソフトで新5品の入った袋を書き戻す保証はありません。配布の印は引き続き閉じてください。

### 再現

`GAME` は上記の現行版、`SRC` は同じ版の別の作業コピー、`OLD` は `5e1a6f4a`、`R` は引き継ぎの requests の絶対パスです。新規の検査には Node、React、React DOM、Babel の core・preset-react・plugin-transform-react-jsx、Playwright と Chromium を使用しました。画面確認は localhost とブラウザの一時領域で行い、部品の差し替えはメモリ内に限ります。

```sh
export GAME SRC OLD R
D="$R/bq-assistant-gear-20261219-2243-codex7"
CSV="$R/bq-assistant-gear-assist-card-balance-20261219-chappy/balance.csv"
git -C "$SRC" apply --check "$D/assistant-gear.patch"
git -C "$SRC" apply "$D/assistant-gear.patch"
unzip -j "$R/bq-assistant-gear-rank-art-20261219-chappy/rank-icon-assets.zip" '*.webp' -d "$SRC/monster-hero/images/beat-quest-assistant-gear"
node "$SRC/tools/mode/beat-quest-armor-tier-check.js"
node "$D/gear-check.cjs" "$SRC" "$CSV" "$GAME"
node "$D/gear-ui-check.cjs" "$CSV"
node "$D/effects-check.cjs"
node "$D/compat.cjs" "$GAME" "$SRC"
node "$D/legacy.cjs" "$OLD" "$GAME" "$SRC"
node "$D/shots.cjs"
```
