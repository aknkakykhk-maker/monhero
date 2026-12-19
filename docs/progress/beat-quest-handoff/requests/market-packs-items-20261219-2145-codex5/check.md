# 一覧の検査方法

1. main の `d4c0306c2a3843bab3bf6e72cd85f98d7992b8eb` を用意し、この資料を別の場所へ展開。下の `d` はこのファイルがあるフォルダの絶対パス。配信用ファイルは変更せず、手元のブラウザに返す内容だけで試します。
2. Node、tools の Babel と Playwright（確認時1.62.1）、WebKit、Python 3 と Pillow を使用。手元の WebKit を指定するときは環境変数 WK に実行ファイルを設定。外部宛てのリクエストは代替応答にし、WebSocket とサービスワーカーを止めます。
3. 次を現行のリポジトリ直下で実行。作業用の写しには編集元3点だけを置きます。出力先 shots2 と JSON は空の検査場所で使ってください。

```bash
set -eu
export NODE_PATH="$PWD/tools/node_modules${NODE_PATH:+:$NODE_PATH}"
export TRIAL="$(mktemp -d)"
mkdir -p "$TRIAL/monster-hero/src/parts" shots2
cp monster-hero/src/parts/{54-screen-item-inventory,55-screen-breeder-market,87-card-deck-edit}.jsx "$TRIAL/monster-hero/src/parts/"
(cd "$TRIAL" && git apply --check --whitespace=error "$d"/*.patch && git apply "$d"/*.patch)
for width in 390 844 320; do
  for variant in now fix; do node "$d/compare.cjs" "$variant" "$width"; done
done
for variant in now fix; do
  node "$d/extra.cjs" "$variant"
  FIXED=1 node "$d/extra.cjs" "$variant"
done
python "$d/verify.py"
```

- [起動](local.cjs)・[一覧を撮る](compare.cjs)・[所持数の切り替えと保存の照合](extra.cjs)・[比較](verify.py)。写真検査では8場面ごとに外部通信を使わず、撮影時に繰り返しアニメーションを開始から550msで停止。所持品は検査用に1〜10個ずつ。HOME表示後の乱数を0.37に固定し、抽選・購入は行いません。照合用の保存値とボタン一覧はハッシュで記録。端末識別情報や実データは含みません。
- 実時刻と固定時刻の保存確認は別の検査で、幅390で実行。固定時刻はカード画面へ入る直前から日本時間2026年12月19日21:40。開閉前後に所持品・残高などの保存に差がないことを確認します。
- 差分3本を当てた別の写しで、下の既存検査もすべて合格。全8弾の表示順・カード・確率・抽選、ガチャポイントとカタログ19件、アイコンのまとまり、購入数と残高の処理を含みます。

```bash
for test in market/icon-group monster/market-icon card/card-pack-display-order card/card-gacha market/market-bulk-purchase boot/market-item-quantity-purchase; do
  node "tools/$test-check.js" || exit 1
done
```
