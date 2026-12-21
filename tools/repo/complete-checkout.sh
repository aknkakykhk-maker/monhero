#!/usr/bin/env bash
# 道具の準備中に残りのファイルを取得する。呼び出し元はビルド前に必ず終了値を調べる。
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
git sparse-checkout disable
git ls-files -t | awk '
  $1 == "S" { missing++ }
  END {
    if (missing || !NR) { print "NG: まだ取り寄せていないファイルがあります"; exit 1 }
    print "取得したファイル", NR, "件"
  }
'
git diff --quiet --no-renames --diff-filter=D HEAD --
