{
# ship.sh "<見出し>" : 正本をコミット → 部品へ書き出し → ビルド → 検査 → コミット → push → 正本の枝へ戻る
#   使い方(リポジトリの根で・枝 claude/battle-se-layers): WORK=<作業用の置き場> TRAILER="<コミットの終わりに付ける行>" bash tools/art-sources/battle-se/ship.sh "<見出し>"
#   NG が出たら部品の枝に居たまま止まる。その時は: git add -A monster-hero && git reset -q --hard HEAD && git checkout -q claude/battle-se-layers で戻って直す
set -e; cd "$(git rev-parse --show-toplevel)"; S=${WORK:?}
T=$'\n\n'"${TRAILER:?}"
[ "$(git branch --show-current)" = claude/battle-se-layers ]
rm -rf tools/art-sources/battle-se/__pycache__ tools/art-sources/battle-se/measure/__pycache__
git add -A tools/art-sources/battle-se docs/progress/battle-se-2026-12-23; git commit -q -m "モンサクの試合: $1$T"; git push -q origin claude/battle-se-layers; echo 正本 $(git rev-parse --short HEAD)
rm -rf $S/bse; cp -r tools/art-sources/battle-se $S/bse; cp tools/art-sources/battle-se/ship.sh $S/ship-running.sh; git checkout -q claude/monsuc-bout-se
python3 $S/bse/export-game.py $S/ex-se monster-hero | cut -c1-300
node tools/build.js 2>&1 | grep 起動時; node tools/check-syntax.js 2>&1 | tail -1 & node tools/success/monsuc-bout-se-check.js > $S/chk.txt; wait; grep "NG\|すべてOK" $S/chk.txt
if grep -q NG $S/chk.txt; then echo 止めた; exit 1; fi
git add -A monster-hero tools/success/monsuc-bout-se-check.js; git commit -q -m "モンサクの試合の音: $1"$'\n\n公開の印は切のまま。'"$T"; git push -q origin claude/monsuc-bout-se; echo 部品 $(git rev-parse --short HEAD); git status -sb | head -2; git checkout -q claude/battle-se-layers
}; exit
