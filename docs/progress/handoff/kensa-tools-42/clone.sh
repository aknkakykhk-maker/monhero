#!/bin/bash
# clone.sh <元の写し> <新しい置き場> <先端>: 中身を借りて写し、違う物だけ入れ替えて組み立てる
set -e; cp -al "$1" "$2"; cd "$2"; rm -rf .git; cp -r "$1/.git" .git; cp /home/user/monhero/.git/shallow .git/shallow
for d in monster-hero monster-hero/game; do find $d -maxdepth 1 -type f -exec sh -c 'cp -p "$1" "$1.t" && mv -f "$1.t" "$1"' _ {} \; ; done
git ls-files -o -i --exclude-standard -- monster-hero tools ':!tools/node_modules' | while read -r f; do if [ -f "$f" ] && [ ! -L "$f" ]; then cp -p "$f" "$f.t" && mv -f "$f.t" "$f"; fi; done
rm -f tools/boot/first-tap.js
git checkout -q -f --detach "$3"; git log -1 --format='%h %s'
MH_SITE_SOURCE_DATE_EPOCH=1798286400 node tools/build.js 2>&1 | tail -1
rm -f tools/boot/first-tap.js; ln -s /home/user/monhero/tools/boot/first-tap.js tools/boot/first-tap.js
