f=$1; b=$(basename $f .js); shift; timeout 200 node $f "$@" > ../q_$b 2>&1; echo "$b exit $? | $(grep -vE '通信を止め' ../q_$b|tail -1|cut -c1-130)"
