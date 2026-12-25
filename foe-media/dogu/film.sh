# film.sh <技> <話> <出力>
cd /home/user/monhero; S=__S__; P=Mocchi:hammer,Tiger:sword,Suezo:whip; rm -rf $S/film
(timeout 115 node $S/wield.js --out $S/film/miss --party $P --ep $2 --film foe --own $1 --miss 2>&1 | tail -1 & timeout 115 node $S/wield.js --out $S/film/good --party $P --ep $2 --film foe --own $1 2>&1 | tail -1 & wait)
python3 tools/mode/beat-quest-wield-film.py $S/$3 "$S/film/miss|foe=防げなかった時" "$S/film/good|foe=みごとに防いだ時"
python3 -I - <<E
import json
from PIL import Image
for k in ('miss','good'):
    d='$S/film/'+k;h=json.load(open(d+'/segs.json'))[0]['hit'];L=[-7,-2,1,4,8,10,12,15,18,20,24,30]
    w=320;im=[Image.open(f'{d}/{h+v:05d}.jpg') for v in L];H=int(im[0].height*w/im[0].width);o=Image.new('RGB',(w*6,H*2))
    for n,x in enumerate(im):o.paste(x.resize((w,H),1),((n%6)*w,n//6*H))
    o.save(f'$S/v-{k}.jpg',quality=86)
E
