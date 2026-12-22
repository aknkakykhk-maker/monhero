cd /home/user/monhero; S=/tmp/claude-0/s/180983153146/scratchpad; O=$S/fx/video; mkdir -p $O
while pgrep -f fx-rite.sh >/dev/null || pgrep -f fx-reward.sh >/dev/null; do sleep 5; done
export NODE_OPTIONS="--require $S/flag-hook.js"
timeout 400 node tools/battle/battle-fx-renew-video.js; cp docs/progress/battle-fx-renew-2026-12-05/video/[1-9]*.mp4 $O/
timeout 400 node tools/card/card-motion-video.js $O/card-motion.mp4
timeout 400 node tools/battle/battle-feel-filmstrip.js after; cp docs/progress/battle-feel/clip-after.mp4 $O/battle-feel.mp4; cp docs/progress/battle-feel/strip-after.jpg $O/
git checkout -q -- docs/progress; git status --short | head
echo done
