cd /home/user/monhero
for c in "$@"; do git cat-file -e $c^{commit} 2>/dev/null || { for t in 1 2 3; do timeout 400 git fetch -q --depth=1 origin $c && break; sleep 3; done; }; git cat-file -e $c^{commit} && echo "ok $c"; done; echo ALLDONE
