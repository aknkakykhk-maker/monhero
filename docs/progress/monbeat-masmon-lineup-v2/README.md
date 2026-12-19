# モンヒロビート｜マスモン設定 V2
以前の見せ方を現在のゲームソースへ移植。編成の枠と出番を先に見せて、マスモンの既存の絵と能力をそばに置く。前後、入れ替え、外すを見分けやすくし、候補一覧では選べない理由が名前と重ならないようにした。横では枠と候補を2列に。編成対象・最大4体・曲の約20/40/60/80%・能力・保存値や出番を決める処理は変えない。
- 元main 1326c28721f19e7aa75a600fcc3092ceb0b216ec。変更ファイルは monster-hero/src/parts/58-screen-rhythm.jsx の RhythmMonstersScreen 周辺だけ。元blob 0f94600859c6a27f7581dc3f49647e4a98fc4a23、候補 f9eea249588f13192a5d87750133d446df21defd、元配信58番 3b38655e4f095b1f013c4936ec40a1e2a24d9cb2。
- 12/18の試作ZIP SHA-256 2b2c1064a71c127749d9c05141d4a83c52b386c71fef7db27b8f6fd7f308a44a のCSSを専用画面だけで読み込む。共用部品のデバッグ、ビークエの相棒、M/B管理、図鑑、音・演奏・成績・ランキング・公開は同じ。既存ハンドラ・文言・値は変更なし。パッチ SHA-256 fece95a8d3ea5e94a2b59246f31a0f201715f91050aedf10b9e93fabb6e752f1。
## 検査
- PC Chromiumで320×568、390×844、844×390の旧新を別々のテストセーブで起動。トップ→モンヒロビート→モード選び→マスモン設定の実際の入口を使用。アカウントなし。サービスワーカーと外部転送を止め、Supabaseは偽データ。ランキングへの書込はなし。
- 枠と能力の文言・状態・候補7体の内容が一致。ランダムに変わる既存の助手台詞は文言比較の対象外で、助言自体は表示される。曲の途中の目安順は20/40/60/80%。すでに編成中の個体・同種を選べない。
- 候補を開いて選ばず閉じると保存値不変。追加→前へ→2枠目だけ差し替え→4枠目まで入れる→戻る→再起動・再読込し全4枠復元→外す。旧新で保存したIDが完全一致。個体データ値も不変。従来どおり選んだ時に反映され、確認・明示保存ボタンは追加しない。
- 画面の横はみ出し・描画エラーなし。候補の「閉じる」が画面内に収まる。実iPhone/Android、全個体、強制横ボタン、公式CIおよび本番は未確認。軽量化を評価した試験ではない。
- 公式の専用検査スクリプト rhythm-monster-slots-check.js を候補の局所生成コピーに対して実行。71件通過（slots-check.log）。公式CI全体は未実行。
- メインの候補差分とマスモン設定を先／後で同じになることを確認。29/30/58/60/77/80とモード画像が一致。単体の逆適用も一致。具体候補はcompat.txtを参照。
## 再現
```sh
export GAME_REPO=/absolute/path/to/monhero
export MONHERO_ROOT="$GAME_REPO" CHROMIUM=/absolute/path/to/chromium
export OUT="$PWD/run"
mkdir -p "$OUT/isolated" src/monster-hero/src/parts
cp "$GAME_REPO/monster-hero/src/parts/58-screen-rhythm.jsx" src/monster-hero/src/parts/
(cd src && git apply --check ../monbeat-masmon-lineup-v2.patch && git apply ../monbeat-masmon-lineup-v2.patch)
node build-lineup.cjs src "$OUT/isolated"
VARIANT=before node verify-lineup.cjs
VARIANT=after node verify-lineup.cjs
```
必要: 通常のリポジトリの素材、Playwright、Babel/preset-react、Chromium。正式取り込みは最新mainで配信分を通常ビルドし、標準の検査を通す。素材の追加は不要。
