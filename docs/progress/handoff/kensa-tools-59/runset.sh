#!/bin/bash
# runset.sh <写し> <記録> <並べる数> <1本の秒> <検査の名前(tools からの道)…>: 裏で回し、結果を <記録>/result へ
cd $1; o=$2; p=$3; t=$4; shift 4; mkdir -p $o; printf '%s\n' "$@" | xargs -P $p -I{} bash -c 'l=$(echo {}|tr "/ " __); timeout '$t' node {} > '$o'/$l.log 2>&1; e=$?; echo "$e {}" >> '$o'/result'; echo NBFIN >> $o/result
