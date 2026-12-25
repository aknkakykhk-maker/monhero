#!/bin/bash
# save.sh 枝 親(枝が無い時の元) "説明" 組…  写し(w34)の場面を、作業場所を触らずに枝へ足して送る
S=/tmp/claude-0/s/068148109163/scratchpad; cd /home/user/monhero; B=$1; base=$2; m=$3; shift 3
P0=$(git ls-remote origin refs/heads/$B | cut -f1); [ -n "$P0" ] && [ "$base" != x ] && { echo "同じ名前の枝がもうある: $B"; exit 1; }; P0=${P0:-$(git rev-parse $base)}; export GIT_INDEX_FILE=$S/idxs; rm -f $GIT_INDEX_FILE; git read-tree $P0
for c in "$@"; do q=39-beat-quest-combo-s-$c.jsx; git update-index --cacheinfo 100644,$(git hash-object -w $S/w34/monster-hero/src/parts/$q),monster-hero/src/parts/$q; done
c=$(printf '%s\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_0113GBaE3RFU7XpsJ4Jwg6JU\n' "$m" | git commit-tree $(git write-tree) -p $P0); unset GIT_INDEX_FILE; git push -q origin $c:refs/heads/$B 2>&1 | grep -v remote; git update-ref refs/remotes/origin/$B $c; echo $B $c; git diff --stat $P0 $c | tail -3
