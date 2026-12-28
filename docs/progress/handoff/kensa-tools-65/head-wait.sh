# 枝の先端が替わるのを待つ: head-wait.sh <枝> <今の先端>
while :; do h=$(git -C /home/user/monhero ls-remote origin refs/heads/$1 | cut -f1); [ -n "$h" ] && [ "$h" != "$2" ] && { echo "先端が替わった $1 $h"; exit; }; sleep 60; done
