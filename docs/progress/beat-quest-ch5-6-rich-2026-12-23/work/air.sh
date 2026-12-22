# air.sh <章> <場面> <明るさ,彩度> <CT> <赤,緑,青> <霧の量> <霧の色> <高さ>
cd /tmp/claude-0/s/734829422156/scratchpad/kit; mkdir -p A$1; v/bin/python /tmp/claude-0/s/734829422156/scratchpad/art/air.py F$1/$2-k.png A$1/$2-k.png F$1/$2-m.png $5 $6 $7 $8 && DET=1 CT=$4 v/bin/python /tmp/claude-0/s/734829422156/scratchpad/art/paint.py A$1/$2-k.png F$1/$2-n.png A$1/$2.webp .42 1 $3 F$1/$2-m.png | tail -1
