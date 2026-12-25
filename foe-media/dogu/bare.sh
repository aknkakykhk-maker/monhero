cd /home/user/monhero; S=__S__; F=monster-hero/data/bout-moves/beat-quest-foes.js; cp $F $S/keep.js; python3 - <<'E'
p='/home/user/monhero/monster-hero/data/bout-moves/beat-quest-foes.js';s=open(p).read()
a=", w]); if (q < 0) return;";assert s.count(a)==1;s=s.replace(a,", w]); return;")
a="      b: (c, S, q) => { const nt = msxEnv(q, -860, 1370,";assert s.count(a)==1;s=s.replace(a,"      b: (c, S, q) => { return; const nt = msxEnv(q, -860, 1370,")
i=s.rindex("})();");s=s[:i]+"  MSX_FX_GUARD.bq.draw = () => {};\n"+s[i:];open(p,'w').write(s)
E
$S/go.sh bare 7 どんどこ連打 bad 390x844 2 Mocchi,Tiger,Suezo; cp $S/keep.js $F
python3 -I - <<E
import json
from PIL import Image
d='$S/st/bare/7-どんどこ連打';H=json.load(open(d+'/info.json'))['hit'];o=Image.new('RGB',(2000,1000))
for i,(n,x,y) in enumerate(((4,330,870),(28,260,960),(29,260,960),(34,300,960),(42,300,960),(51,230,820),(57,280,900),(58,280,900))):
    im=Image.open(f'{d}/{n:05d}.jpg').crop((x-125,y-125,x+125,y+125));o.paste(im.resize((500,500),3),((i%4)*500,i//4*500))
o.save('$S/bare2.jpg')
E
