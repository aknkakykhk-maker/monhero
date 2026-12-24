#!/bin/bash
# one.sh <engine> <pass> <name> <cmd...>  %O = 置き場
T=$(cd $(dirname $0) && pwd); cd ${MH_ROOT:-/home/user/monhero}; W=${WK_DIR:?置き場を WK_DIR で渡す}; e=$1; N=$2; n=$3; shift 3
O=$W/v/$N/$e/$n; rm -rf $O; mkdir -p $O/out; c="${*//%O/$O/out}"
s=$(date +%s)
for try in $(seq ${TRY:-3}); do rm -rf $O/rec $O/out/*; mkdir -p $O/out
env -u HTTPS_PROXY -u https_proxy -u HTTP_PROXY -u http_proxy -u ALL_PROXY -u all_proxy ENGINE=$e RECDIR=$O/rec SHOT_DIR=$O/out unshare -n bash -c "python3 $T/lo.py; timeout ${TMO:-600} env NODE_OPTIONS='-r $T/shim.js' $c" > $O/log 2>&1
rc=$?; grep -qE "Page crashed|Target crashed" $O/log || break; done
echo "$N $e $n rc=$rc 回$try $(( $(date +%s)-s ))s $(ls $O/rec 2>/dev/null | grep -c png)枚" >> $W/done.log
