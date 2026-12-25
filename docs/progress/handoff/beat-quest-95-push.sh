#!/bin/bash
# push.sh <枝> "<説明>" <手元>=<枝の中の場所> …   作業場所を触らずに、枝へ1コミット足して送る(強制なし)
cd /home/user/monhero; B=$1; m="$2"; shift 2; S=/tmp/claude-0/s/641551301482/scratchpad
[ -n "$NOFETCH" ] || timeout 90 git fetch -q --depth=1 origin +refs/heads/$B:refs/remotes/origin/$B
export GIT_INDEX_FILE=$S/idx.$$; git read-tree origin/$B || exit 1
for a in "$@"; do git update-index --add --cacheinfo 100644,$(git hash-object -w "${a%%=*}"),"${a#*=}" || exit 1; done
c=$(printf '%s\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_0113GBaDYvF8BEmQjMRBehY7\n' "$m" | git commit-tree $(git write-tree) -p origin/$B); rm -f $GIT_INDEX_FILE; unset GIT_INDEX_FILE
timeout 100 git push -q origin $c:refs/heads/$B 2>&1 | grep -v "^remote"; git update-ref refs/remotes/origin/$B $c; echo "$B $(git rev-parse --short=9 $c) / 遠く $(git ls-remote origin refs/heads/$B | cut -c1-9)"; git show --stat --format=%s $c | cat | tail -8
