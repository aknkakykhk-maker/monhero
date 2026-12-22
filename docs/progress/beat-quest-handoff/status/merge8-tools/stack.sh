#!/bin/bash
# 使い方: stack.sh <ref>...  … いまの枝へ順に重ねる(更新履歴のぶつかりだけ解く。ほかは戻して飛ばす)
cd /home/user/monhero; S=/tmp/claude-0/s/804598963059/scratchpad
for b in "$@"; do
 out=$(timeout 300 node tools/merge-main.js --base $b 2>&1)
 if test -f .git/MERGE_HEAD; then
   u=$(git diff --name-only --diff-filter=U | tr '\n' ' ')
   if [ "$u" = "monster-hero/data/changelog.js " ] && python3 -I -c "exec(open('$S/m8/cl.py').read())" >$S/cl.out 2>$S/cl.err && git add monster-hero/data/changelog.js && timeout 300 node tools/merge-main.js --continue --base $b >/dev/null 2>&1 && ! test -f .git/MERGE_HEAD; then echo "$b OK(更新履歴)"; grep 消 $S/cl.out; else echo "$b 止まった: $u $(tail -1 $S/cl.err)"; exit 1; fi
 else echo "$b $(echo "$out" | grep -E '^OK|止め|すでに' | cut -c1-40)"; fi
done
