#!/bin/bash
# chk.sh <commit> <比べ先> … 別の写しで検査を回す(作業中の部品を触らないため)。本番へつながない道具は、写しの run-checks.js が自分の分を読む。会話の node が読む分も重ねると、起動の1回目を押す部品が2重になり、画面の検査が落ちるので外す
set -e; SRC=/home/user/monhero; W=/tmp/chk/monhero; sha=$(git -C $SRC rev-parse $1); export NODE_OPTIONS=$(echo "$NODE_OPTIONS" | sed -E 's/--require=[^ ]*monhero-no-production\.cjs//')
if [ ! -d $W ]; then mkdir -p /tmp/chk; git clone -q --shared --no-checkout $SRC $W; git -C $W remote set-url origin $(git -C $SRC remote get-url origin); fi
cd $W; echo $SRC/.git/objects > .git/objects/info/alternates; cp $SRC/.git/shallow .git/shallow 2>/dev/null || true; git update-ref refs/remotes/origin/main $(git -C $SRC rev-parse origin/main); git checkout -q -f --detach $sha; [ -L tools/node_modules ] && rm tools/node_modules; [ -e tools/node_modules ] || cp -r $SRC/tools/node_modules tools/node_modules  # リンクにすると、道具が2重に入って画面の検査が落ちる
node tools/build.js > /tmp/chk/build.log 2>&1; set +e; node tools/run-checks.js --changed --base ${2:-HEAD~1} > /tmp/chk/$sha.log 2>&1; echo "exit $? $sha"; grep -E "^\[1本で回し直し\] NG|^--- NG|^    NG" /tmp/chk/$sha.log | cut -c1-300 | head -60
