#!/bin/bash
# $1 = ポート・$2 = 画面・$3 = 大きさ・$4 = 回数。本番 → A → B を交互に
for i in $(seq 1 $4); do for k in now a b; do sk=""; [ $k != now ] && sk=",\"skin\":\"$(cd "$(dirname "$0")" && pwd)/$k.js\""; echo "$k $(curl -s localhost:$1/shot -d "{\"weigh\":1,\"page\":\"$2\",\"size\":\"$3\",\"state\":\"record\"$sk}")"; done; done
