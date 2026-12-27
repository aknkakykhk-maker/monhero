#!/bin/bash
# upd.sh <写し> <先端>: 使い終わった写しを、別の先端へ替えて組み立て直す
set -e; R=/home/user/monhero; cd $1; cp $R/.git/shallow .git/shallow; rm -f tools/boot/first-tap.js; git checkout -q -f --detach $2; git clean -fdq -- docs tools monster-hero/src monster-hero/data
MH_SITE_SOURCE_DATE_EPOCH=1798286400 node tools/build.js 2>&1 | tail -1; rm -f tools/boot/first-tap.js; ln -s $R/tools/boot/first-tap.js tools/boot/first-tap.js; git log -1 --format=%h; echo DONE
