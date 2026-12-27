#!/bin/bash
# two.sh id "times-wide" ["times-portrait"]
mkdir -p /tmp/w /tmp/wp; cd /home/user/monhero; S=$(ls -d docs/progress/beat-quest-combo-$1[bc]-*/capture | tail -1)/shot.sh
O=/tmp/w bash $S $1 $2 --wide & O=/tmp/wp bash $S $1 ${3:-$2} --portrait & wait
