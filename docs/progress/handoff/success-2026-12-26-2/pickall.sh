B=9d9318da8; S=/tmp/claude-0/s/907835589505/scratchpad
for c in $(git rev-list --reverse $B..claude/success-omakase-pts-preview-20261226) $(git rev-list --reverse $B..claude/success-explain-fix-preview-20261226) $(git rev-list --reverse $B..claude/success-lost-resume-preview-20261226); do
 if ! git cherry-pick $c >/dev/null 2>&1; then echo "当たり: $(git log -1 --format=%s $c | cut -c1-40)"; python3 -I $S/resolve.py $c && git -c core.editor=true cherry-pick --continue >/dev/null 2>&1 || { echo 止まった; exit 1; }; fi
 node --check monster-hero/data/changelog.js >/dev/null 2>&1 && node --check monster-hero/data/help.js > /dev/null 2>&1 || { echo "壊れた $c"; exit 1; }; done; echo 全部当てた
