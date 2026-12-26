#!/usr/bin/env bash
set -euo pipefail
: "${SITE:?}" "${REV:=HEAD}"
test ! -e "$SITE" || { echo "撮影先が既にあります: $SITE"; exit 1; }
sha=$(git rev-parse --verify "$REV^{commit}")
epoch=$(git log -1 --format=%ct "$sha")
mkdir -p "$SITE"
git archive "$sha" -- . ':!docs/promo' ':!docs/progress' ':!docs/reference' ':!tools/art-sources' | tar -x -C "$SITE"
git archive "$sha" tools/art-sources/beat-quest-trial/received | tar -x -C "$SITE"
cd "$SITE"
if [ -d "${DEPS:-$PWD/../node_modules}" ]; then ln -s "${DEPS:-$PWD/../node_modules}" tools/node_modules; fi
MH_SITE_SOURCE_DATE_EPOCH=$epoch node tools/build.js
for k in RELEASE TRIAL_NOTICE_RELEASE WIELD_RELEASE; do
  mapfile -t files < <(grep -rl "const BEAT_QUEST_$k = false" monster-hero/game monster-hero/game-system.compiled.js)
  test "${#files[@]}" -ge 2 || { echo "確認が必要: $k"; exit 1; }
  sed -i "s/const BEAT_QUEST_$k = false/const BEAT_QUEST_$k = true/g" "${files[@]}"
  echo "$k 撮影用のみON"
done
echo "$sha" > source-revision
