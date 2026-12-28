# chain.sh <写し> <相棒 Mocchi|Tiger|Suezo> <390x844> <成績 0.6> <置き場> [始めの話 1]: ビートクエストの第1話から第7話まで、保存を引き継いで細工なしで順に通す(1話 1〜3分)
#   第1話の「余計な案内」と第3話の「出ない: ep3-techs」の NG は、--save で先まで進めるために出る物(不具合ではない)
W=$1 P=$2 Z=$3 R=$4 O=$5 F=${6:-1}; mkdir -p $O; cd $W
for e in $(seq $F 7); do st=""; [ $e -gt 1 ] && st="--state $O/s$((e-1)).json"
 timeout 420 node tools/mode/beat-quest-ep1-flow-check.js --pick $P --size $Z --rate $R --ep $e $st --save $O/s$e.json --out $O/ep$e > $O/ep$e.log 2>&1; echo "$P $Z 第$e話 exit $?"; [ -f $O/s$e.json ] || { echo "第$e話を終われない"; break; }; done
