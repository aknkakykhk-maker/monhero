#!/usr/bin/env bash
# リポジトリの根元から実行する。W は作業ツリーの外に置く。縦(1080×1920)の1本を書き出す
set -euo pipefail
KIT=$(cd "$(dirname "$0")" && pwd)
cd "$(git -C "$KIT" rev-parse --show-toplevel)"
export REV=${REV:-00aa3c5e9ad18aed28ef1db094d4419ad699d39d}
export W=${W:-"$(dirname "$PWD")/beat-work"}
mkdir -p "$W"
W=$(cd "$W" && pwd)
export OUT="$W/out" DEPS=${DEPS:-"$PWD/tools/node_modules"}
export NODE_PATH="$DEPS${NODE_PATH:+:$NODE_PATH}" OPENBLAS_NUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1
sha=$(git rev-parse "$REV^{commit}")
export SITE="$W/site-$sha"
mode=${1:-all}
shift || :
case "$mode" in
    all) ;;
    shot|edit) [[ -s $OUT/revision ]] || { echo 'この W では、先に all で全場面を撮影してください。' >&2; exit 1; } ;;
    *) echo 'all | shot <場面名>... | edit'; exit 2 ;;
esac
if [[ ! -e $SITE/source-revision ]]; then bash "$KIT/prepare.sh"; fi
test "$(cat "$SITE/source-revision")" = "$sha"
case "$mode" in
    all) python3 "$KIT/shoot.py" ;;
    shot) test "$#" -gt 0; python3 "$KIT/shoot.py" "$@" ;;
esac
if [[ $mode != edit ]]; then
    printf '%s\t%s\t%s\n' "$sha" "$mode" "$*" >> "$OUT/takes.tsv"
    echo "$sha" > "$OUT/revision"
fi
# 出だし・比べ・最後の字を絵にする → 編集表 → 音 → 合成 → 検査
python3 "$KIT/intro.py" frames
python3 "$KIT/extra.py" frames cmp1 cmp3 last
python3 "$KIT/edit.py"
cp "$OUT/trailer.json" "$KIT/cuts.json"                 # soon.py が使う場面の切れ目
base="$OUT/trailer"
python3 "$KIT/music.py" "$OUT" "$SITE" "$base.json" "$base.wav"
python3 "$KIT/prerender.py" "$base.json" v
python3 "$KIT/encode.py" "$base.json" v
python3 "$KIT/check.py" --cuts "$base.json" --out "$W/review" "$base-v.mp4"
python3 "$KIT/music.py" "$OUT" "$SITE" "$base.json" "$base.wav" "$base-v.mp4"
python3 "$KIT/flash.py" "$base-v.mp4"
