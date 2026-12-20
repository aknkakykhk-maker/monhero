#!/bin/bash
# From game root. Serve the built main on 8911 and the comparison build on 8912.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
out="${OUT:-$here/trials}"
for w in ${WIDTHS:-320 390 844}; do
  for stage in ${STAGES:-finished unlocked first}; do
    for pre in ${BUILDS:-current proposal}; do
      flag=1
      port=${CURRENT_PORT:-8911}
      if [[ $pre == proposal ]]; then
        port=${PROPOSAL_PORT:-8912}
        [[ $stage == unlocked ]] || flag=0
      fi
      stop= first=
      if [[ $stage == unlocked ]];then stop=1;fi
      if [[ $stage == first ]];then first=1;fi
      dir="$out/$pre-$stage"
      mkdir -p "$dir"
      echo "$w $pre $stage NEW=$flag"
      OUT="$dir" W="$w" SMOKE_URL="http://127.0.0.1:$port/monster-hero/index.html" SEED_EPILOGUE=1 EXPECT_NEW=$flag STOP_13=$stop ENTER_FIRST=$first MODE=complete node "$here/reader.cjs" > "$dir/$w.log" 2>&1 || { tail -8 "$dir/$w.log";exit 1; }
    done
  done
done
