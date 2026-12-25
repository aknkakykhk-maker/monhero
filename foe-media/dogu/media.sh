# media.sh <コミットの言葉> <手元のファイル>=<枝の中の道> …: 手元のファイルを動かさずに、動画の枝へ足して送る
cd /home/user/monhero; S=__S__; B=claude/beat-quest-foe-media-20261225; MSG="$1"; shift; git fetch -q --depth=3 origin $B:refs/remotes/origin/$B; export GIT_INDEX_FILE=$S/media.idx; git read-tree origin/$B
for p in "$@"; do git update-index --add --cacheinfo 100644,$(git hash-object -w "${p%%=*}"),"foe-media/${p#*=}"; done
T=$(git write-tree); unset GIT_INDEX_FILE; C=$(git commit-tree $T -p origin/$B -m "$MSG

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_0113GBaD8ihyXNxA9QaU1Qpd"); git push origin $C:refs/heads/$B 2>&1 | tail -1; git update-ref refs/remotes/origin/$B $C
