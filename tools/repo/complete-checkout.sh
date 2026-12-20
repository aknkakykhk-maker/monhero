#!/usr/bin/env bash
# GitHubで道具の準備や再生成の間に残りを取り寄せる。呼ぶ側は検査の前にこの処理の成功を確かめる。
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
git diff --quiet --no-renames --diff-filter=D
