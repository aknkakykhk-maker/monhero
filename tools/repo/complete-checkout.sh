#!/usr/bin/env bash
# 道具の準備中に残りのファイルを取得する。呼び出し元はビルド前に必ず終了値を調べる。
#   complete-checkout.sh                                … 全部のファイル(夜の検査)
#   complete-checkout.sh tools/repo/ci-materials.txt    … 一覧で外した制作資料だけを除く(PR の検査)
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
# 取り寄せの通信が固まると、git はいつまでも待つ(2026-12-27 に約1時間待った末に切れ、検査が1本も走らないまま赤になった)。
# ほとんど届かない状態が続いたら切って、3回まで試す。3回とも駄目なら、そのまま赤にする
take() { git -c http.lowSpeedLimit=1000 -c http.lowSpeedTime="${MH_CHECKOUT_STALL_SEC:-60}" sparse-checkout "$@"; }
for try in 1 2 3; do
  if [ $# -gt 0 ]; then take set --no-cone --stdin < "$1" && break; else take disable && break; fi
  if [ "$try" = 3 ]; then echo "NG: 残りのファイルを3回取り寄せられなかった"; exit 1; fi
  echo "取り寄せが途中で切れた(${try}回目)。もう1度試す"
  sleep "${MH_CHECKOUT_WAIT_SEC:-5}"
done
# 外してよいのは docs と tools/art-sources の画像・音・動画だけ。ほかが1つでも欠けたら止める
git -c core.quotePath=false ls-files -t | awk -v partial="$#" '
  $1 == "S" {
    name = tolower(substr($0, 3))
    if (partial && name ~ /^(docs|tools\/art-sources)\// && name ~ /\.(png|jpe?g|webp|gif|mp3|mp4|mov|m4a|ogg|wav|flac|aif|aiff|zip|pdf|psd)$/) { left++; next }
    if (missing++ < 5) print "取り寄せていない: " substr($0, 3)
  }
  END {
    if (missing || !NR) { print "NG: まだ取り寄せていないファイルがあります", missing; exit 1 }
    print "取得したファイル", NR - left, "件 / 検査が読まない制作資料", left + 0, "件は省略"
  }
'
git diff --quiet --no-renames --diff-filter=D HEAD --
