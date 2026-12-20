#!/usr/bin/env bash
# ./run-isolated.sh <monhero checkout> [empty scratch parent]
set -eu
here=$(cd "$(dirname "$0")" && pwd)
repo=$(cd "${1:?Usage: run-isolated.sh path/to/monhero [tmpdir]}" && pwd)
tmp=$(mktemp -d "${2:-${TMPDIR:-/tmp}}/xmas-ichika-XXXXXX")
ref=7cd365384c19a5ce04fce1b69aa2861641372e1c
p=monster-hero/src/parts/79-xmas-special.jsx
mkdir -p "$tmp/base/$(dirname "$p")" "$tmp/next/$(dirname "$p")" "$tmp/qa" "$tmp/out/shots"
git -C "$repo" show "$ref:$p" >"$tmp/base/$p"
cp "$tmp/base/$p" "$tmp/next/$p"
(cd "$tmp/next" && git apply "$here/../illustrations.patch")
cp "$here/"{index.html,verify.cjs,anchors.cjs} "$tmp/qa/"
cp "$here/../illustration-candidates-ja.md" "$tmp/out/"
git -C "$repo" show "$ref:monster-hero/index.html" >"$tmp/qa/original.html"
for f in vendor/react.production.min.js vendor/react-dom.production.min.js data/xmas-special-2026.json images/xmas-special-2026/{g01,t01,halo,worry,joy}.webp images/story-bg/xmas_snowfield_dawn.jpg tailwind.css; do
  mkdir -p "$tmp/assets/$(dirname "$f")"
  git -C "$repo" show "$ref:monster-hero/$f" >"$tmp/assets/$f"
done
cd "$tmp/qa"
python3 - <<'PY'
from pathlib import Path
from PIL import Image
import re
s=Path("original.html").read_text()
Path("index.css").write_text("\n".join(re.findall(r"<style\b[^>]*>([\s\S]*?)</style>",s,re.I)))
im=Image.open("../assets/images/xmas-special-2026/g01.webp")
im.thumbnail((960,960)); im.save("ep02-r0216.webp",quality=82,method=6)
PY
# Supply NODE_PATH to an existing matching environment, or install dev-only test deps here:
# npm install --no-audit --no-fund --ignore-scripts @babel/core@7.28.4 @babel/preset-react@7.27.1 playwright@1.56.0
# npx playwright install chromium (or set CHROMIUM_PATH to your local Chromium executable)
node verify.cjs
node anchors.cjs > "$tmp/out/anchors.json"
printf 'Pictures and JSON: %s/out\n' "$tmp"

