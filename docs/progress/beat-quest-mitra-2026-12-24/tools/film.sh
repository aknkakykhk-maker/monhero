#!/bin/bash
# film.sh 組 枝 敵 … 元の作業場所をその枝の中身にして、組み立てて、台詞ごと通しの縦の動画を撮る(約6分・後ろで回す)
# 例: BQ_TMP=<一時フォルダ> bash film.sh d05 claude/beat-quest-combo-d05-3-20261225 Golem
# 別の場所(git worktree)に node_modules をつないで撮ると、道具が2重に読まれて失敗する。必ず元の作業場所で。撮っている間、元の作業場所の中身を変えない
# 枝は手元の枝の名前で渡す(--detach にすると、その後のコミットが枝に乗らない)
R=/home/user/monhero; S=${BQ_TMP:?一時フォルダを BQ_TMP で渡す}; cd $R; git checkout -q $2 || exit 1; echo "中身 $(git log -1 --format='%h %s')"; mkdir -p "$S/film-$1"
node tools/build.js > "$S/build-$1.log" 2>&1 || { tail -5 "$S/build-$1.log"; exit 1; }
node tools/mode/beat-quest-ex-shots.js --scene $1 --size 390x844 --foe $3 --film --out "$S/film-$1" > "$S/film-$1.log" 2>&1; tail -1 "$S/film-$1.log"
node tools/mode/beat-quest-scene-video.js "$S/film-$1" $1-390x844 "$S/$1-tate.mp4" 2>&1 | tail -1
