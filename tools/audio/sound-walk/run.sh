#!/bin/bash
# run.sh <名前> <曲> <難易度> <am|human> <音量>
O=${O:-/tmp/claude-0/s/616969902707/scratchpad/snd}; cd "$(dirname "$0")"; rm -f $O/$1.jsonl
SND_VOL=$5 SND_OUT=$O/$1.jsonl timeout 330 node -r ./hook.js beat.js $1,$2,$3,$4 > $O/$1.log 2>&1; echo "$1 rc=$?"
