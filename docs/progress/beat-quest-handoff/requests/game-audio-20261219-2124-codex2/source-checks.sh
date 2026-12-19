#!/usr/bin/env bash
# d8363a4 のリポジトリ直下から実行。指定の作業用コピーだけを書き換える。
set -euo pipefail
d=$(cd "$(dirname "$0")" && pwd)
s=monster-hero/src/parts/14-audio.jsx
map=${1:-docs/progress/main-sound-map.md}
test -s "$map"
patch --dry-run --batch --silent --fuzz=0 -p1 < "$d/audio.patch"
tmp=$(mktemp -d)
printf '検査用のコピー %s\n' "$tmp"
mkdir -p "$tmp/monster-hero/src" "$tmp/tools/audio" "$tmp/tools/mode" "$tmp/docs/progress"
cp -R monster-hero/src/parts "$tmp/monster-hero/src/"
cp "$map" "$tmp/docs/progress/main-sound-map.md"
ln -s "$PWD/monster-hero/data" "$tmp/monster-hero/data"
ln -s "$PWD/monster-hero/game-system.compiled.js" "$tmp/monster-hero/game-system.compiled.js"
cp tools/audio/{main-sound-map,rhythm-output-latency,song-preview-loop}-check.js "$tmp/tools/audio/"
cp tools/mode/{rhythm-touch-diag,rhythm-timing-diag-check}.js "$tmp/tools/mode/"
for stage in base trial; do
  echo "$stage"
  if [[ "$stage" == trial ]]; then
    patch --batch --silent --fuzz=0 -p1 -d "$tmp" < "$d/audio.patch"
    node --check < "$tmp/$s"
    node "$d/check.cjs" < "$tmp/$s"
  fi
  for file in "$tmp"/tools/{audio,mode}/*-check.js; do
    echo "${file##*/}"
    node "$file"
  done
done
