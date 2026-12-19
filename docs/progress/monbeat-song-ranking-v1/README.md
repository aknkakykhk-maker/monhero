# モンヒロビート｜全国ランキング「この曲」
前の試作を実ソースへ。一人ずつ分かれていた札を一続きの順位表にし、選択した難易度と更新、押せる判定内訳を見分ける。曲名・順位・表示点・ランク・判定の数値と順番は元のまま。
- 見た目を出す条件は本体が使う `songTab`（総合・週間・イベント表示ではない時）。さらに曲別の印を付けたmain以下だけに絞る。総合・週間・イベント、集計やデータ取得・引数・送信、記録と保存、ほかの画面は変更していない。画像や外部CSSは足さない。
- 編集ファイルは `monster-hero/src/parts/58-screen-rhythm.jsx` 一枚。照合先main `1326c28721f19e7aa75a600fcc3092ceb0b216ec`・元JSX blob `0f94600859c6a27f7581dc3f49647e4a98fc4a23`・元配信blob `3b38655e4f095b1f013c4936ec40a1e2a24d9cb2`。最新mainの読み込みを使って、同じ表示上で曲別CSSだけを無効・有効にして比較。
- 320×568、390×844、844×390のPC版Chromiumで、曲選び→Sheriruthの全国ランキング。模擬6件の順・点・難易度・ランク・判定内訳は一致。操作は詳細→閉じる→HARD空→更新で失敗→同じHARDを更新して復帰→EASY→元の曲選び。高さ44px以上、横はみ出し0、画面例外0、保護した設定・記録の差0。
- ランキングは固定の架空行を返す読み取り専用モック、更新・スコア送信などは許さない。ブラウザのHTTPをすべて捕まえてゲームと模擬サービスを配る。外部DNSを遮断し、サービスワーカーと外部WebSocketを使わない。実ランキングへのアクセス、通信、書き込み試行は0。写真の名前・点はデモ。
- 選曲・遊びかた／ノーツ図鑑（同じ58の別の位置）・リザルト・オプション・モード選び・一時停止の先行候補との順序違いで結果一致。別ハンク。
- 未確認: スマホ実機、正式CI、本番、総合／週間／イベントの動作（変更対象外）。
## 再現
```sh
export GAME_REPO=/absolute/path/to/monhero
export MONHERO_ROOT="$GAME_REPO" CHROMIUM_PATH=/absolute/path/to/chromium OUT="$PWD/run"
mkdir -p src/monster-hero/src/parts "$OUT/isolated"
cp "$GAME_REPO/monster-hero/src/parts/58-screen-rhythm.jsx" src/monster-hero/src/parts/
(cd src && git apply --check ../monbeat-song-ranking-view.patch && git apply ../monbeat-song-ranking-view.patch)
node build-song-ranking.cjs "$PWD/src" "$OUT/isolated"
for wh in "320 568" "390 844" "844 390"; do set -- $wh; W=$1 H=$2 node verify-ranking.cjs || exit 1; done
```
試験用の生成物は公開しない。取り込みは正規の生成手順・CIを使う。
