#!/bin/bash
# いまの配信物の写しを tools/out/perf-base/<名前> に置く(作り直す物だけ実体にする)
cd "$(git rev-parse --show-toplevel)" || exit 1; B=tools/out/perf-base/$1; rm -rf $B; mkdir -p $B/tools/mode; cp -al monster-hero $B/monster-hero
for f in asset-manifest.json game-system.compiled.js index.html tailwind.css version.json data/assistant-chat-digest.json data/rhythm-list.js data/rhythm-mode.js data/changelog.js; do [ -f monster-hero/$f ] && rm -f $B/monster-hero/$f && cp monster-hero/$f $B/monster-hero/$f; done
rm -rf $B/monster-hero/game && cp -r monster-hero/game $B/monster-hero/game
for x in playbot node_modules site-revision.js boot lib; do [ -e tools/$x ] && ln -sfn "$PWD/tools/$x" $B/tools/$x; done
cp tools/mode/rhythm-start-mem.js $B/tools/mode/; mkdir -p $B/tools/run; cp tools/run/repeat-memory-measure.js $B/tools/run/; echo "$B"
