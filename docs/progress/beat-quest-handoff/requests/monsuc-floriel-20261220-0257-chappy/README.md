# モンサクでフロリエルを育成・大会に使う

基準 main [809bc13a](https://github.com/aknkakykhk-maker/monhero/commit/809bc13aea0e25fad5014f059ca741c8bcdaad21)。[編集元7ファイルの差分](source.patch) · [育成の前後比較](BALANCE.md) · [ズカンくん2との分担](STATUS.md)。

## 入れた範囲
- 所持している公開済みのフロリエルが、育成開始・図鑑・マスモンボックスと記録の既存経路に乗る。先行販売・未所持の解放、ダイヤへの追加、既存の公開設定は変更しない。
- モンサクの正式名を通常9・固有9に対応。共用マスモン技表を変えない。以前からある17技はID・学習条件・能力を維持。18枠目の通常n3は公式名「六花よ星を連れて降れ」で、既存の中距離かしこさ技の性能と学習条件を使う。公式データにないカード戦→育成数値の換算はせず、主血統の既存育成値を流用。フロリエル自身の間合いは公式D/A/A/B。
- 大会表示と計算は同じ育成表を参照。既存104人、王者、無名CPU候補の抽選は変更しない。フロリエルの固定常連は増やしていない。フレンド・助手の既存ライバル経路は利用できる。
- 既存の専用4コマ・SE18組を参照する。演出中に使う立ち絵は既存の描画に委ねる。この差分で新しい絵を足さず、フロリエルが待機時に小動物・攻撃時だけ花束姿になる切替自体はズカンくん2の全戦闘共通作業を接続して確認する。公式の既存モンサク6色の保存・表示契約を維持（本編限定の7枠目やランキングの契約に変更なし）。
- 保存キーとランキング・点の送信コードは触っていない。確認はローカルの架空データのみ。公式CI・実iPhone・配信は未実施。

## 写真
| 幅×高さ | 育成 | 大会 | 技の演出 | 図鑑 |
|---|---|---|---|---|
| 390×844 | [育成](training-390x844.webp) | [大会](cup-390x844.webp) | [着弾](motion-390x844.webp) | [図鑑](dex-390x844.webp) |
| 320×568 | [育成](training-320x568.webp) | [大会](cup-320x568.webp) | [着弾](motion-320x568.webp) | [図鑑](dex-320x568.webp) |
| 844×390 | [スマホを横にした時の既存案内](landscape-official-guide-844x390.webp) | [大会部品・参考](landscape-fixture-cup-844x390.webp) | [着弾部品・参考](landscape-fixture-motion-844x390.webp) | — |

育成・図鑑はゲームの正規画面。大会と技の写真は実際の大会エンジン結果を同じ表示部品へ渡して撮影。横の部品画像は別途ローカルで表示したものであり、製品の横対応にはしていません。幅320の製品側の既存スクロール条件も変更していません。

## 確かめ方と結果
1. 一時 checkout の `809bc13a` に `git apply --check source.patch` → `git apply source.patch`。全7編集元のBabel／Node [構文確認](syntax.txt)と `git diff --check` は合格。
2. `node verify-roster.cjs <候補のrepo>` と `node tournament-check.cjs <候補のrepo> baseline.json`。依存する既存の `tools/success` と `tools/masmon-battle` を含むチェックアウトが必要。既存30種の育成・旧セーブ、既存30×30種の合体候補、固定常連104名、旧大会の624候補を照合。追加した通常n3は合体画面の芯でも継承でき、再読込後に同じ技ID・熟練を保持。タイミングなどの詳細と、序盤24シードの育成表は [BALANCE.md](BALANCE.md)・[育成の実測](roster-result.json)・[大会の実測](after.json)。
3. 配信用のJSは各自のコピーで `node tools/build.js --from-parts`。この引き継ぎに生成物は含めていません。ブラウザの再現コードは [browser-check.cjs](browser-check.cjs) と [lifecycle.cjs](lifecycle.cjs)。Nodeからplaywright-coreを解決できる環境で、`SP=Floriel MONHERO_WEBROOT=/path/to/repo/monster-hero CHROME=/path/to/chromium node browser-check.cjs`（一時ポート18581、外部通信はルートで遮断）。公式の成果物の編集ではなく、架空の所持個体と別プロファイルでだけ実行する。
4. PC Chromium [縦390](browser-390.json)・[幅320](browser-320.json)・[横844](browser-844.json)。未所持のときは育成対象に出ない、所持時は図鑑から開始・再読込、デビュー戦、引退時にボックス・種別自己ベスト・記録帳へ1件、引退の再試行で重複なし。[大会から引退までの実エンジン通し](lifecycle.json)も確認。ランキング送信は架空検証内で停止。
5. 大会の実ログ18技すべてで [着弾・正式名・効果音・ランク](integrated-browser-results.json) を確認。既存ファイル照合は [素材表](ASSET-CHECK.md)、[画像・SEのデコードと消音](browser-audio-check.json) も確認。PCの結果であり、iPhoneでの聴感は別。
