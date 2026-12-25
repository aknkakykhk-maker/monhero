# film3.sh <札> <技> <話> [大きさ]: 武器ありのコマを、失敗と成功で撮る
cd /home/user/monhero; S=__S__; P=Mocchi:hammer,Tiger:sword,Suezo:whip; F=$S/film-$1; rm -rf $F
for k in miss good; do [ $k = miss ] && x=--miss || x=; timeout 300 node $S/wield.js --out $F/$k --party $P --ep $3 --film foe --own $2 --sizes ${4:-844x390} --scale 2 $x 2>&1 | tail -2 & done; wait
