#!/bin/bash
# chk.sh <commit> … 別の写しで検査を回す(作業中の部品を触らないため)
set -e; SRC=/home/user/monhero; W=/tmp/chk/monhero; sha=$(git -C $SRC rev-parse $1)
if [ ! -d $W ]; then mkdir -p /tmp/chk; git clone -q --shared --no-checkout $SRC $W; git -C $W remote set-url origin $(git -C $SRC remote get-url origin); fi
cd $W; echo $SRC/.git/objects > .git/objects/info/alternates; cp $SRC/.git/shallow .git/shallow 2>/dev/null || true; git update-ref refs/remotes/origin/main $(git -C $SRC rev-parse origin/main); git checkout -q -f --detach $sha; [ -L tools/node_modules ] && rm tools/node_modules; [ -e tools/node_modules ] || cp -r $SRC/tools/node_modules tools/node_modules  # リンクにすると、道具が2重に入って画面の検査が落ちる
node tools/build.js > /tmp/chk/build.log 2>&1; set +e; node tools/run-checks.js --changed --base ${2:-HEAD~1} > /tmp/chk/$sha.log 2>&1; echo "exit $? $sha"; tail -25 /tmp/chk/$sha.log
