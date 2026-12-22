#!/usr/bin/env bash
# 道具の準備中に残りのファイルを取得する。呼び出し元はビルド前に必ず終了値を調べる。
#   complete-checkout.sh                                … 全部のファイル(夜の検査)
#   complete-checkout.sh tools/repo/ci-materials.txt    … 一覧で外した制作資料だけを除く(PR の検査)
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
if [ $# -gt 0 ]; then
  git sparse-checkout set --no-cone --stdin < "$1"
else
  git sparse-checkout disable
fi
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
