# batch.sh <束の枝> <束の先端> <main> <入れた先端>…: 枝が届くのを待ち(30分まで)、足し算だけかを照合する
cd /home/user/monhero; R=$1 T=$2 M=$3; shift 3
for i in $(seq 1 90); do [ "$(git ls-remote origin refs/heads/$R | cut -f1)" = "$T" ] && break; sleep 20; done
git fetch -q --depth=60 origin $R || { echo 届いていない; exit 1; }
git cat-file -e $T || { echo "先端が違う: $(git ls-remote origin refs/heads/$R)"; exit 1; }
git log --oneline $M..$T | cat; : > /tmp/bf.$$
for P in "$@"; do git merge-base --is-ancestor $P $T && echo "入っている $P" || echo "入っていない $P"; for f in $(git diff --name-only $M...$P); do echo $f >> /tmp/bf.$$; git diff --quiet $P $T -- $f && echo -n . || echo "違 $P $f"; done; echo; done
sort -u /tmp/bf.$$ > /tmp/bg.$$; git diff --name-only $M $T | sort | comm -13 /tmp/bg.$$ - | sed 's/^/ほかのファイル: /'; rm -f /tmp/bf.$$ /tmp/bg.$$
for c in $(git log --merges --format=%h $M..$T); do echo "$c 手で解いた差 $(git show --remerge-diff --format= $c | wc -l) 行"; done
