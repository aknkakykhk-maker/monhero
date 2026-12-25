#!/bin/bash
# save.sh 枝 組 "説明"  写しの場面を、作業場所を触らずに枝へ足す
: "${S:?export S=作業フォルダ をしてから}"; cd /home/user/monhero; B=$1; P0=$(git ls-remote origin refs/heads/$B | cut -f1); P0=${P0:-$(git rev-parse HEAD)}; export GIT_INDEX_FILE=$S/idxs; rm -f $GIT_INDEX_FILE; git read-tree $P0; q=39-beat-quest-combo-s-$2.jsx; git update-index --cacheinfo 100644,$(git hash-object -w $S/w34/monster-hero/src/parts/$q),monster-hero/src/parts/$q
c=$(git commit-tree $(git write-tree) -p $P0 -m "$3

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_0113GBaDWCHLxgRgnXW4VZEd"); unset GIT_INDEX_FILE; git push -q origin $c:refs/heads/$B 2>&1 | grep -v remote; git update-ref refs/remotes/origin/$B $c; git diff --stat $P0 $c | tail -1
