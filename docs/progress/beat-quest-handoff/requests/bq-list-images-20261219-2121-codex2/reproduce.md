# 再現と読み方

対象は `main d8363a4581e37228e26c950fc4a1e24c2ef1e344`。作業用の別コピーを使い、そのルートで実行する。Node.js、`tools` またはルートから読める Playwright と WebKit、画像を含む元のゲーム一式が必要。次の `D` はこの資料のディレクトリ。標準の Playwright WebKit を使う場合は `WK` 未指定でよい。実行結果は一時ディレクトリに書く。

```bash
D=/absolute/path/to/this-directory
OUT=$(mktemp -d)
node "$D/check.cjs"
for width in 390 844; do
  for variant in base trial; do
    node "$D/measure.cjs" "$variant" "$width" 8000 > "$OUT/$variant-$width.json" || exit 1
  done
done
node "$D/compare.cjs" "$OUT"
```

添付結果の再照合だけなら `node "$D/compare.cjs"`。試作は独立した3本。各差分は元の JSX を対象にしている。`check.cjs` は差分を行単位で読み、`variants.cjs` の JSX 置換と照合。地図の初期状態・読取失敗・章選択など5条件、監視の登録・解除・例外時の即時読込など3条件、元絵の有無・Bitmap の有無・染め分け・描画失敗の16条件をテストする。後者は代役の Canvas で、元絵・染め絵・型の順序と Bitmap の解放を確認する。

## 比較条件

- 各条件で WebKit を起動し直す。iPhone 13 の設定を使用。縦390×844、横844×390、DPR 3、ja-JP、日本時間。各1走。iPhone 実機での確認は別途必要。
- 配信済み JS をローカルで読み、試作時だけメモリ上の応答に同じ変更を当てる。起動部分を両条件とも同じ試験用呼び出しに替え、実際の `BeatQuestMapScreen`、`BeatQuestPickSheet`、`BeatQuestGearScreen` を順次マウント。CSS と素材は元のまま。ゲーム起動からの経路、通信待ち、他画面との同時動作は含まない。
- `https://sky.test/` 宛てはローカル応答、Supabase はリポジトリの代役、外部通信・WebSocket・Service Worker は遮断。第3話まで進んだ試験データを一時環境だけに置く。保存・編成変更・点の送信は試さない。製品側のセーブ、ランキング、公開範囲、配信ファイルを変更しない。
- 通常の地図を開き、修行と第4話の切替を確認。次に既存の撮影ツールと同じ `window.__mhBeatQuestAllChapters` を隔離ページ内だけで立て、5章分を選べる状態で同じ進行の地図を再度開く。第5章へ移り、第1章へ戻ったあとに解除。第1章の画像は通常条件で既出のため、2度目の初出には含まれない。
- 酒場は隊員3体と控え15体。元絵の範囲が定義済みの未染色の種族を使用。前後ページ、詳細、名簿への戻りを確認。装備は `beatQuestNormalizeGear` を通した別絵60品。付け替え画面を表示後に「持ち物」を開き、最大スクロール量の33%、66%、末尾、先頭へ動かしてから種類別と「全部」を確認。合成した負荷条件で、所有数や絵の重複によって効果は変わる。
- 地図と酒場はマウント、装備は「持ち物」押下から8秒。操作の検査と画素の照合は計測のあと。装備スクロールは各750 msを別収録。照合では各状態の文字・順序と画像の座標・寸法・画素の SHA-256 を比較。地図と酒場は対象パネルの全画像、装備は一覧の上下端にかかる品の画像。スクリーン全体の合成や高速移動中の一瞬の空白、タッチの反応速度は判定対象外。

## 数字の定義

- `first` はその走行で初めて要求された画像パスの件数とファイル長の合計 B。クエリを除いて同一パスを1回数える。WebKit の実転送量やデコード回数は測っていない。Blob・埋込画像は初出 B に含まれない。装備のうち防具画像は `armor` に分ける。第5章を明示的に開いた後の追加分は `onChapterPick`、一覧スクロールの追加分は `scroll`。
- `images / ready / unique` は測定終了時の DOM の画像要素数・読込済み数・読込済み URL 数。`rgbaBytes` は URL ごとに原寸幅×高さ×4 B を足した単純な目安。画面外に残る画像も含む。`heldImages` はゲームの `MEM_HELD` が数える「握る絵」の MiB、`mb` は各項目が0.1 MiB 単位の合計。`cache` は `beatQuestArtDone` の完成 URL 件数。OS の使用量は測っていない。
- `calls` は `_loadDyeArtImage` の呼び出し回数。`lastImgMs` は DOM の画像の最後の load イベントまでの時間。`frames` は requestAnimationFrame ごとの performance.now() の差。95パーセンタイルは小さい順の ⌈0.95n⌉ 番目。最大値、34 ms を超えた件数、全間隔数を併記する。
