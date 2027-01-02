S=${HEAT_TMP:-/tmp/heat}; mkdir -p $S/old; h=$1; d=$S/old/$h; cd /home/user/monhero
[ -d $d ] || git worktree add --no-checkout --detach $d $h >/dev/null 2>&1; cd $d
git sparse-checkout set --no-cone '/*' '!/monster-hero/images/' '!/monster-hero/audio/' '!/monster-hero/movies/' '!/docs/' '!/tools/art-sources/' '!/monster-hero/novel-ed/' '!/tools/out/' '!/tools/mode/authoring/' ; git checkout -q 2>&1 | tail -2
for x in images audio movies novel-ed; do rm -rf monster-hero/$x; ln -s /home/user/monhero/monster-hero/$x monster-hero/$x; done
ln -sfn /home/user/monhero/tools/node_modules tools/node_modules
node tools/build.js 2>&1 | tail -6; ls monster-hero/game | wc -l
