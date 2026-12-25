# media.sh <説明> <手元のファイル>=<枝の中の場所> …   絵の枝へ足す(作業場所は触らない)
cd /home/user/monhero; M=claude/beat-quest-combo-d10-20261224-media; m="$1"; shift; timeout 60 git fetch -q --depth=1 origin $M:refs/remotes/origin/$M; export GIT_INDEX_FILE=/tmp/claude-0/s/589761684859/scratchpad/midx; rm -f $GIT_INDEX_FILE; git read-tree origin/$M
for a in "$@"; do git update-index --add --cacheinfo 100644,$(git hash-object -w "${a%%=*}"),"${a#*=}" || exit 1; done
c=$(printf '%s\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_0113GBaBwVVXjpe6rU1NjvmT\n' "$m" | git commit-tree $(git write-tree) -p origin/$M); unset GIT_INDEX_FILE; timeout 100 git push -q origin $c:refs/heads/$M 2>&1 | grep -v remote; git ls-remote origin refs/heads/$M
