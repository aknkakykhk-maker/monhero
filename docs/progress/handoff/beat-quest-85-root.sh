#!/bin/bash
# root.sh 名  $S/名 に、いまの版の写しを作る
: "${S:?export S=作業フォルダ をしてから}"; cd /home/user/monhero; O=$S/$1; mkdir -p $O && git archive HEAD monster-hero/src tools/mode | tar x -C $O
for d in monster-hero tools; do for x in $(ls $d); do [ $d/$x = monster-hero/src ] || [ $d/$x = tools/mode ] || ln -sfn $PWD/$d/$x $O/$d/$x; done; done; [ -e node_modules ] && ln -sfn $PWD/node_modules $O/node_modules; echo $O
