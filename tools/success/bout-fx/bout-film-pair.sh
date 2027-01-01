#!/bin/bash
# 前と後のコマを、本物の試合の画面で撮る(20技で約2分)。先に node tools/build.js
#   bash bout-film-pair.sh <種族> <出す先の頭> <前の技のファイル(名前は undine.js のまま)> <前の音の表> 0-4 5-9 10-14 15-19
#   出る物: <頭>-n-0-4(後)・<頭>-o-0-4(前)。動画は bout-pair-film.py、写真は bout-pair-atari.py へ
SP=$1; O=$2; F=$3; E=$4; shift 4; cd "$(dirname "$0")/../../.." || exit 1; AT=$(python3 -c "print(' '+','.join(str(round(-950+i*1000/30)) for i in range(84)))")
for g in "$@"; do node tools/success/bout-fx/bout-shoot.js "$O-n-$g" --techs "$SP:$g" --at "$AT" --dpr 1.5 & done; wait
for g in "$@"; do node tools/success/bout-fx/bout-shoot.js "$O-o-$g" --techs "$SP:$g" --at "$AT" --dpr 1.5 --old "$F" --old-se "$E" & done; wait
