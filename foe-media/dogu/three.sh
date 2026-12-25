# three.sh <札> <話> <技> <縦の時刻> <横の時刻>: 縦の失敗・縦の成功・横の失敗を同時に撮って並べる
S=__S__; M=Mocchi,Tiger,Suezo; bash $S/mk.sh || exit 1
$S/god.sh $1a $2 $3 bad 390x844 1 $M & $S/god.sh $1b $2 $3 good 390x844 1 $M & $S/god.sh $1c $2 $3 bad 844x390 1 $M & wait
for k in a b; do python3 -I $S/st.py "$S/st/$1$k/$2-$3" $S/$1$k.jpg 8 $4 240; done; python3 -I $S/st.py "$S/st/$1c/$2-$3" $S/$1c.jpg 4 $5 480
