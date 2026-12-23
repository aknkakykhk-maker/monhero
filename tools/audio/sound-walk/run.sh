#!/bin/bash
# run.sh <音量> <出すフォルダ> 検査…   3本ずつ
V=$1; O=$2; shift 2; S=/tmp/claude-0/s/586369567979/scratchpad/snd; mkdir -p $S/$O; cd /home/user/monhero
printf '%s\n' "$@" | xargs -P ${PAR:-3} -I{} bash -c 'n=$(basename {} .js); rm -f '$S/$O'/$n.jsonl; SND_VOL='$V' SND_OUT='$S/$O'/$n.jsonl timeout '${LIM:-100}' node -r '$S'/hook.js {} > '$S/$O'/$n.log 2>&1; echo "$n rc=$? $(grep -c ^ '$S/$O'/$n.jsonl 2>/dev/null)"'
