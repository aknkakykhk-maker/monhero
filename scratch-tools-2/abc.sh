S=/tmp/claude-0/s/666295263158/scratchpad; cd /home/user/monhero; : > $S/abc.txt
n=0; for order in "after before base" "base after before" "before base after" "after base before"; do n=$((n+1)); for v in $order; do B=--boost; H="--hook $S/hook.js"; R=/home/user/monhero
[ $v = before ] && R=$S/before; [ $v = base ] && B= && H=
BQ_ROOT=$R timeout 100 node tools/mode/beat-quest-polish-battle-shoot.js --out $S/m --mode new $B --show --video --perf $H > $S/abc-$v-$n.log 2>&1
node -e '
const L=require("fs").readFileSync(process.argv[1],"utf8").split("\n"),t=JSON.parse(L.find(x=>x.startsWith("[["))||"[]"),J=t.filter(x=>x[0][0]==="長").map(x=>[+x[0].split("@")[1],x[1]]);
console.log(process.argv[2].padEnd(6),"始まり",t.filter(x=>x[0]==="start").map(x=>{const e=x[2];const j=J.find(([s,d])=>e>=s-2&&e<=s+d+2);return j?j[1]:0}).join(" "),"|",(L.find(x=>x.includes("結果の場面"))||"").split("選ぶ")[0],L.some(x=>x.includes("エラー0"))?"":"★エラー")' $S/abc-$v-$n.log $v >> $S/abc.txt; done; done; cat $S/abc.txt
