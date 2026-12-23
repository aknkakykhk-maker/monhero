#!/bin/bash
# 公開の印を、手元の作業場だけで真にして組む(★コミット・push しない)。 flip-flags.sh <作業場>
cd "$1" || exit 1; F="monster-hero/data/ally-monsters.js monster-hero/src/parts/17-release-changelog-login-missions.jsx"
sed -i -E 's/^(var DYE_V2_OPEN = )false/\1true/; s/^(const (BATTLE_FX_BOOST_PUBLIC_RELEASE|HOME_REFRESH_PUBLIC_RELEASE|RHYTHM_HUD_LOOK_RELEASE|RHYTHM_LIGHT_RELEASE|RHYTHM_SCENE_LIGHT_RELEASE) = )false/\1true/; s/^(  (monsucBeta4|monsucBoutNew): )false/\1true/' $F
sed -i -E 's/(const RHYTHM_(SINGULARITY|CLEAR_VIEW)_RELEASE=)false/\1true/' $(grep -rlE "const RHYTHM_(SINGULARITY|CLEAR_VIEW)_RELEASE=false" tools/mode/song-files)
git diff --stat | cat; node tools/build.js 2>&1 | tail -2
