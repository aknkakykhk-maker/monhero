#!/usr/bin/env bash
# 取り込みの前に単独で点検する。通常は編集元7点の写しだけを使い、実装枝に書き込まない。
# bash "$d/order.sh" [--apply]   d はこの資料のフォルダ
set -euo pipefail
d=$(cd "$(dirname "$0")" && pwd)
r=$(dirname "$d")
root=$(git rev-parse --show-toplevel)
cd "$root"
paths=(monster-hero/data/assistants.js monster-hero/src/parts/{39-beat-quest-battle,39-beat-quest-turn,60-app,70-bootstrap,80-screen-rhythm-quest}.jsx tools/mode/beat-quest-train-check.js)
items=(
  bq-ch6-20261219-2051-codex3/06-sand.patch
  bq-ch6-20261219-2051-codex3/07-08-after-06.patch
  bq-ch9-20261219-2052-codex3/09-mist.patch
  bq-series-20261219-2058-codex3/10.patch
  bq-series-20261219-2058-codex3/11.patch
  bq-apply-order-20261219-2117-codex3/12-main.patch
  bq-apply-order-20261219-2117-codex3/12-words-main.patch
  bq-apply-order-20261219-2117-codex3/118-watch-main.patch
  bq-endings-20261219-2054-codex3/endings.patch
)
case "${1:-}" in
  "") ;;
  --apply)
    branch=$(git branch --show-current)
    case "$branch" in ""|main|chappy/beat-quest-handoff) echo '取り込み用の枝で実行してください' >&2; exit 1;; esac
    git diff --exit-code --quiet -- "${paths[@]}"
    git diff --cached --exit-code --quiet -- "${paths[@]}"
    ;;
  *) exit 2;;
esac
printf '対象 %s\n' "$(git rev-parse HEAD)"
check=$(mktemp -d)
trap 'rm -rf -- "$check"' EXIT
for p in "${paths[@]}"; do
  mkdir -p "$check/$(dirname "$p")"
  cp "$p" "$check/$p"
done
git -C "$check" init -q
(
  cd "$check"
  git add -- "${paths[@]}"
  for c in 3 4 5; do
    grep -q "const BEAT_QUEST_STORY_CH$c =" monster-hero/data/assistants.js
  done
  if grep -Eq 'const BEAT_QUEST_STORY_CH(6|7|8|9|10|11|12) =' monster-hero/data/assistants.js; then
    echo '第6章以降がすでにあります。未反映の箇所を個別に確認してください' >&2
    exit 1
  fi
  while read -r h p; do test "$(git hash-object "$r/$p")" = "$h" || { echo "$p 差分が更新されています" >&2; exit 1; }; done < "$d/patches.txt"
  for item in "${items[@]}"; do
    git apply --check --whitespace=error "$r/$item"
    git apply --whitespace=error "$r/$item"
    echo "検査と仮適用 OK  $item"
  done
  git diff --check
  git diff --stat
  git diff --binary --no-ext-diff > "$check/combined.patch"
)
git apply --check --whitespace=error "$check/combined.patch"
if test "${1:-}" = --apply; then
  git apply --whitespace=error "$check/combined.patch"
  git diff --check -- "${paths[@]}"
  for p in "${paths[@]}"; do cmp "$p" "$check/$p"; done
  echo '編集元に適用し、点検用の写しと一致しました。'
else
  echo '点検完了。編集元は変更していません。'
fi
