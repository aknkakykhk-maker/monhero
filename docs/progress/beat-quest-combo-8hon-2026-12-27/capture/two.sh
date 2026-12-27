#!/bin/bash
# two.sh id "times-wide" ["times-portrait"]
mkdir -p /tmp/w /tmp/wp; cd /home/user/monhero; S=$(echo docs/progress/beat-quest-combo-8hon-2026-12-27/capture)/shot.sh
O=/tmp/w bash $S $1 $2 --wide & O=/tmp/wp bash $S $1 ${3:-$2} --portrait & wait
