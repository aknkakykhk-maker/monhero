n=$1; r=$2; nm=$3; P=$4; side=$5
echo "P$P $side $(PW=$P node cell.js $n $r $nm 16 "" $side | cut -c1-140)"
