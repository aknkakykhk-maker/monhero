# 助手装備の版を往復する検査

[結果・未解決事項](../bq-assistant-gear-roundtrip-20261220-2229-codex10.md)

## 用意したもの

- Node.js 24 とリポジトリの `tools` の依存一式を使用。基点は `e7e6951f17afa2f001e85a5a0f919097bb435642`。以下は Bash で、3個の独立した作業用コピーだけに適用します。Web版、実際の利用者の記録、ログイン、送信先は使いません。
- `GAME` は基点そのまま、`FIRST` は初稿を再現する基点のコピー、`SRC` は保存案を試す基点のコピー。それぞれルートの絶対パスにします。ハードリンクでの共有は避けてください。`P` はこの資料のあるディレクトリの絶対パスです。
- コーデックス7の初稿に含まれる6ファイルを [gear-current.patch](gear-current.patch) に再構成しました。持ち物の一覧の変更に、基点にある13個目以降の画像の遅延読込み処理を残しています。[retention.patch](retention.patch) が今回の追加分です。部品3本と検査2本が対象で、初稿と重なる部品が1本あります。専用の保存・消すキーの検査は、追加する1個を名指しして従来と同じく完全一致を求めます。
- 差分を別のコピーへ順に当て直し、初稿、保存案、最後のビルドに渡した入力10ファイルをバイト単位で照合しました。絵は従来の40枚のZIPをそのまま使用します。

```bash
set -eu
: "${GAME:?}" "${FIRST:?}" "${SRC:?}" "${P:?}"
test "$GAME" != "$SRC" && test "$FIRST" != "$SRC" && test "$GAME" != "$FIRST" || exit 1
A=$(dirname "$P")
S="$A/bq-assistant-gear-20261219-2243-codex7"
V="$A/bq-assistant-gear-rollback-20261219-2257-codex7"
CSV="$A/bq-assistant-gear-assist-card-balance-20261219-chappy/balance.csv"
export GAME SRC NODE_PATH="$SRC/tools/node_modules"
for dir in "$FIRST" "$SRC"; do
  git -C "$dir" apply --check --whitespace=error-all "$P/gear-current.patch"
  git -C "$dir" apply --whitespace=error-all "$P/gear-current.patch"
done
git -C "$SRC" apply --check --whitespace=error-all "$P/retention.patch"
git -C "$SRC" apply --whitespace=error-all "$P/retention.patch"
art="$SRC/monster-hero/images/beat-quest-assistant-gear"
mkdir -p "$art"
unzip -jq "$A/bq-assistant-gear-rank-art-20261219-chappy/rank-icon-assets.zip" '*.webp' -d "$art"
test "$(find "$art" -name '*.webp' | wc -l)" -eq 40
```

## 保存、戦闘、表示の検査

```bash
# 初稿だけ終了値2を期待する（消失の再現）。保存案で同じ検査は0。
rc=0
node "$V/rollback-check.cjs" "$GAME" "$FIRST" || rc=$?
test "$rc" = 2
node "$V/rollback-check.cjs" "$GAME" "$SRC"
node "$P/roundtrip.cjs" "$GAME" "$SRC" "$FIRST" "$CSV"
node "$P/early-check.cjs"
node "$S/gear-check.cjs" "$SRC" "$CSV" "$GAME"
node "$S/gear-ui-check.cjs" "$CSV"
node "$S/effects-check.cjs"
node "$S/compat.cjs" "$GAME" "$SRC"
(
  cd "$SRC"
  export MH_SITE_SOURCE_DATE_EPOCH=1797770640
  node tools/build.js --from-parts
  node tools/build.js --check
  while read -r result file; do
    test "$result" = PASS
    node "$file"
  done < "$P/verified.log"
)
out=$(mktemp -d)
(cd "$out" && OLD="$GAME" GAME="$SRC" CHROME=/usr/bin/chromium node "$P/shots.cjs")
printf '写真 %s/shots\n' "$out"
```

- [roundtrip.cjs](roundtrip.cjs) はコーデックス7の `rollback-check.cjs` の読み込み部を使っています。実際の処理を版ごとに別のVMで動かし、架空の保存だけを渡します。[記録](roundtrip.log)の「保留」は現在の限界を再現する検査です。ファイルとクラウド用の形式はローカルでの収集・符号化・復号・復元までです。
- [early-check.cjs](early-check.cjs) は同担当の比較用検査に、現在のボスの抽選ID対応と独自技数の記録を加えたものです。[比較](early-check.log)の数値はこの編成と戦い方の範囲です。
- [shots.cjs](shots.cjs) と [bench.cjs](bench.cjs) は同担当のローカル画面検査を元に、部品の置き換えを廃止して新旧のビルドをそのまま順に読みます。接続先はループバック限定。個々の幅で使い捨てブラウザーを作り、同一オリジンのまま配信元のフォルダを切り替えます。ログには6品×3幅を記録し、配布資料にはソランドの3幅を添付しています。
- 組み立て時に Browserslist の一覧更新案内が出ました。[ビルド](build.log)と[20本](verified.log)は全て終了値0でした。正式な取り込み前には最新の本体で再ビルド、ミハリの確認とGitHub全検査が別途必要です。
