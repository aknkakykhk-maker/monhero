#!/bin/bash
# put.sh 枝 元(続きの時は x) "説明" 手元のファイル=枝の中の場所 …   作業場所を触らずに枝へ足して送る(強制はしない)
S=/tmp/claude-0/s/840182544235/scratchpad; cd /home/user/monhero; B=$1; base=$2; m=$3; shift 3
P0=$(git ls-remote origin refs/heads/$B | cut -f1); [ -n "$P0" ] && [ "$base" != x ] && { echo "同じ名前の枝がもうある: $B"; exit 1; }
if [ -n "$P0" ]; then git cat-file -e $P0 2>/dev/null || git fetch -q --depth=1 origin $B; else P0=$(git rev-parse $base); fi
export GIT_INDEX_FILE=$S/idx-$$; git read-tree $P0; for p in "$@"; do git update-index --add --cacheinfo 100644,$(git hash-object -w "${p%%=*}"),"${p#*=}"; done
c=$(printf '%s\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_0113GBaE1q1JdtuiA3WS7qEF\n' "$m" | git commit-tree $(git write-tree) -p $P0); rm -f $GIT_INDEX_FILE; unset GIT_INDEX_FILE
git push -q origin $c:refs/heads/$B 2>&1 | grep -v remote; git update-ref refs/remotes/origin/$B $c; echo "$B $c"; git diff --stat $P0 $c | tail -4
