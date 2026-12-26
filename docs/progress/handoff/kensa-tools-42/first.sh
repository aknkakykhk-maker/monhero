#!/bin/bash
# first.sh <新しい置き場> <先端の番号40字>: 1つ目の写し。先に git fetch --depth=1 で先端を取っておく(worktree は使わない)
set -e; R=/home/user/monhero; mkdir -p "$1"; git -C $R archive "$2" | tar x -C "$1"; cd "$1"; git init -q .
echo $R/.git/objects > .git/objects/info/alternates; cp $R/.git/shallow .git/shallow
git update-ref --no-deref HEAD "$2"; git read-tree HEAD; ln -s $R/tools/node_modules tools/node_modules
MH_SITE_SOURCE_DATE_EPOCH=1798286400 node tools/build.js 2>&1 | tail -1
rm -f tools/boot/first-tap.js; ln -s $R/tools/boot/first-tap.js tools/boot/first-tap.js
