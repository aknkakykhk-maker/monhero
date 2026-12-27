#!/bin/bash
# big.sh out cols files...
o=$1; c=$2; shift 2; a=(); f=""; n=$#; i=0; for x in "$@"; do a+=(-i "$x"); f="$f[$i]"; i=$((i+1)); done
r=$(( (n+c-1)/c )); l=""; for ((k=0;k<n;k++)); do [ $k -gt 0 ] && l="$l|"; X=0; Y=0; for ((j=0;j<k%c;j++)); do X="$X+w0"; done; for ((j=0;j<k/c;j++)); do Y="$Y+h0"; done; l="$l$X"_"$Y"; done
ffmpeg -v error -y "${a[@]}" -filter_complex "${f}xstack=inputs=$n:layout=$l:fill=black,scale=${S:-2000}:-2" -q:v 3 $o
