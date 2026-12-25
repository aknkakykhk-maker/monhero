S=__S__; cd $S; T=泣きびっくりドクロ; D=6-$T; M=Mocchi,Tiger,Suezo
bash go.sh n1 6 $T bad 844x390 2 $M & bash go.sh n2 6 $T good 844x390 1 $M & bash go.sh n3 6 $T bad 390x844 1 $M & bash go.sh n5 6 $T bad 844x390 1 Mocchi & wait
python3 ita.py n1.jpg 380 5 "失敗3体|st/n1/$D|-700,-550,-300,-200,-60,30,150,210,280,360,450,600,700,740,790,860,980,1060,1150,1260" "成功3体|st/n2/$D|60,360,790,860,1040" "失敗1体|st/n5/$D|60,360,700,790,1100"; python3 ita.py n3.jpg 190 10 "縦|st/n3/$D|-700,-420,-200,30,210,360,700,790,900,1150"
