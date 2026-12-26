#!/usr/bin/env bash
# Run from the original checkout. W must be outside it.
set -euo pipefail
KIT=$(cd "$(dirname "$0")" && pwd)
cd "$(git -C "$KIT" rev-parse --show-toplevel)"
export REV=${REV:-9b1b4782f0bec31f72810baa598429706f3e8e5b}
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
    shot|edit)
        if [[ ! -s $OUT/revision ]]; then
            echo 'この W では、先に all で全場面を撮影してください。' >&2
            exit 1
        fi
        if [[ $(cat "$OUT/revision") != "$sha" ]]; then
            echo '前の版の映像を再利用します。版ごとの撮影履歴は out/takes.tsv を確認してください。' >&2
        fi ;;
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
python3 "$KIT/edit.py" all
for name in opening bridge trailer alternate; do
    base="$OUT/$name"
    versions=vh
    case "$name" in opening|bridge) versions=v ;; esac
    args=("$OUT" "$SITE" "$base.json" "$base.wav")
    python3 "$KIT/music.py" "${args[@]}"
    python3 "$KIT/encode.py" "$base.json" "$versions"
    files=("$base-v.mp4")
    if [[ $versions = vh ]]; then files+=("$base-h.mp4"); fi
    python3 "$KIT/check.py" --cuts "$base.json" --out "$W/review" "${files[@]}"
    if [[ $name = trailer || $name = bridge ]]; then
        python3 "$KIT/music.py" "${args[@]}" "${files[@]}"
    fi
done
