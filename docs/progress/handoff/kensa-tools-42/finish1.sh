#!/bin/bash
# 途中の写しを仕上げる: 足りないファイルだけ書き、全部を照合する
set -e; R=/home/user/monhero; cd "$1"; git init -q . ; echo $R/.git/objects > .git/objects/info/alternates; cp $R/.git/shallow .git/shallow
git update-ref --no-deref HEAD "$2"; git read-tree HEAD; git checkout-index -a -q || true; git update-index -q --refresh || true
git diff --name-only | head; git diff --name-only | wc -l; git checkout -q -f HEAD -- .
[ -e tools/node_modules ] || ln -s $R/tools/node_modules tools/node_modules
MH_SITE_SOURCE_DATE_EPOCH=1798286400 node tools/build.js 2>&1 | tail -1
rm -f tools/boot/first-tap.js; ln -s $R/tools/boot/first-tap.js tools/boot/first-tap.js; echo DONE
