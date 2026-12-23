# 作業用の置き場を用意する(新しい会話で1回)。bash tools/art-sources/battle-se/setup-work.sh <置き場>
set -e; cd "$(git rev-parse --show-toplevel)"; W=${1:?}; mkdir -p $W/kit/bt2 $W/ms
git fetch -q --depth=1 origin claude/ex-se-samples; git archive FETCH_HEAD tools/art-sources/ex-se | tar -x -C $W; rm -rf $W/ex-se; mv $W/tools/art-sources/ex-se $W/ex-se; rm -r $W/tools
for f in $W/ex-se/se-bt2-*.mp3; do b=$(basename $f); cp $f $W/kit/bt2/${b#se-bt2-}; done
for f in $W/ex-se/se-su-*.mp3 $W/ex-se/se-cb-*.mp3; do b=$(basename $f); cp $f $W/kit/bt2/${b#se-}; done
echo 用意した $(ls $W/kit/bt2 | wc -l) 本
