#!/bin/bash
# spy.sh <写し> <秒> <検査…>: 見張りをかぶせて3本ずつ回し、1行ずつ出す
R=$1; T=$2; shift 2; cd $R; one(){ n=$(basename $1 .js); o=$OUT/spy-$n.txt; rm -f $o; SPY_OUT=$o NODE_OPTIONS="--max-old-space-size=3500 --require $SPY" timeout $T node $1 > $OUT/log-$n.txt 2>&1; e=$?; python3 -I - $o $n $e <<'P'
import sys,json,os
o,n,e=sys.argv[1:];r=[json.loads(l) for l in open(o)] if os.path.exists(o) else []
w=[x for x in r if x.get('w') and not x.get('seeded')];bad=[x for x in r if x.get('bad') and not x.get('seeded')]
print(f"{n} 終わり{e} 入れた{sum('in' in x for x in r)} 書き込み{len(w)} 動いた物 {sorted(set(c for x in w for c in x['ch']))[:8]} おかしい{len(bad)}",bad[:2])
P
}; export -f one; export T; printf '%s\n' "$@" | xargs -P 3 -I{} bash -c 'one {}'
