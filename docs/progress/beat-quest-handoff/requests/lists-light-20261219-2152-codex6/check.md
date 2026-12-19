# 比較方法

## 写真と動作

- 対象は main の `d4c0306` と、同じ版の編集元に [4本の差分](patches/) を合わせたもの。配信用ファイルは書き換えず、部品を tools/harness.js と同じ順番でつないで Babel の変換結果をメモリ上で差し替えた。初期状態はリポジトリの第3章検査にある架空のデータを利用。
- Playwright 1.62.1、WebKit 26.5、iPhone 13 のタッチ設定、端末倍率1、日本語。日本時間の2026年12月19日21時45分に固定。乱数の初期値も揃えた。フォントと画面内の画像を待ち、撮影時だけアニメーションを同じ3秒の位置に揃えた。最初の試行で時計の分が変わり幅390の履歴に41画素の差が出たため、全サイズを同じ時刻で撮り直した。画像の切り取り、加工、比較からの除外範囲はなし。
- フォントや機種で結果が変わるため、写真は同一環境内の前後で比較する。ページ例外と不足ファイルはともに0。各画面の文字、ボタンの表示と状態、要素数、スクロール領域の高さも比較した。バトル設定、ヘルプの新着、更新履歴の既読、音量や消音に関係するローカル保存の値はハッシュで比較した。
- [バトル設定の操作](settings.cjs) は別のページで13項目を順に1回ずつ変更。毎回ほかの選択が変わらず、表示が mh_battle_fx_v1 と一致することを確認。ページを読み直して再び設定を開き、全選択が復元された。[変更前](base/settings.json)と[試作](trial/settings.json)で同じ。
- 音は再生中のメディアと音量・消音状態、Web Audio の正のゲイン値、再生開始時に捕捉した音声バッファのサンプルレート・チャンネル数・長さ・先頭最大1秒のピークと実効値を比較。全曲の録音比較、遅延の計測、実機での聴き取りは未実施。
- 外部への通信を遮断してランキングには検査用50人を使用。rankings と breeder_levels への取得5回の順番・メソッド・パス・並び・件数・開始位置を照合。いずれもGET。実サーバーへの点数送信はしていない。

## 追加で通した既存の検査

編集元や検査用の変換結果を読み込ませて次の15本が成功。配信ビルドとCI全体は未実施。履歴順の検査は浅い履歴のためコミット時刻の照合が0件。

- ヘルプは help-guide、help-render、help-coverage、help-bubble-fold、boot/help-new-badge。
- 設定は auto-settings、battle/battle-fx-lint。
- 履歴は boot/changelog-order、changelog/changelog-group、changelog/seen-across-tabs、changelog/event-tab、changelog/collapsed-detail、changelog/type-badge。
- ランキングは ranking/profile-frame、ranking/breeder-ranking-paging。503件を分けて読み込む既存の試験も9項目とも成功。

## 同封の写真を再検査する

Python 3 と Pillow を使い、この資料のフォルダで実行する。30行のハッシュが出て終了すれば一致。元の写真を上書きする必要はない。

```sh
python3 verify.py
```

## 再撮影する

検査用に同じ版の作業コピーを2つ用意し、BASE と TRIAL に各ルートの絶対パスを、REPORT にこの資料のフォルダの絶対パスを指定する。各 tools の依存関係と Playwright の WebKit、同じ日本語フォントを使用する。WebKit の場所を指定する場合は WK に実行ファイルのパスを渡す。片方だけに差分を当て、ローカルの検査サーバーを起動する。

```sh
cd "$TRIAL"
git apply --check "$REPORT"/patches/*.patch
git apply "$REPORT"/patches/*.patch
node "$REPORT/assemble.cjs" "$BASE" "$TRIAL"
```

ready が出たら別の端末で同じ BASE と REPORT を指定して実行する。新しい一時フォルダに結果を保存する。

```sh
set -e
cd "$BASE"
export NODE_PATH="$BASE/tools/node_modules"
OUTDIR=$(mktemp -d)
mkdir -p "$OUTDIR/base" "$OUTDIR/trial"
for w in 390 844 320
do
  for v in base trial
  do
    OUT="$OUTDIR/$v" node "$REPORT/measure.cjs" "$v" "$w"
  done
done
for v in base trial
do
  node "$REPORT/settings.cjs" "$v" > "$OUTDIR/$v/settings.json"
done
cd "$OUTDIR"
python3 "$REPORT/verify.py"
```
