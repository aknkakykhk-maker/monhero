cd /home/user/monhero; O=/tmp/claude-0/s/180983153146/scratchpad/fx
export SHOT_DSF=1
for x in gift buy disc level bond phase-train phase-ally phase-skill first; do timeout 700 node tools/ui/reward-fx-sample.js shoot new $x $O/rw-$x; done
