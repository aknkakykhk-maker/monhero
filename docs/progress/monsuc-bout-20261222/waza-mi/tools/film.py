# film.py <コマの場所> <出す> <技,技…> <始めms> <コマ刻み> <数>: 1技1行のこま送り
import sys,glob,os,json
from PIL import Image,ImageDraw,ImageFont
D,O,N,a,st,n=sys.argv[1:7];N=N.split('、');st=int(st);n=int(n);I={x['name']:x for f in glob.glob(D+'/info-*.json') for x in json.load(open(f))};safe=lambda n:''.join(c if c.isalnum() or c in 'ー・' else '_' for c in n);w=190;R=None
for r,k in enumerate(N):
    P=sorted(glob.glob([p for p in glob.glob(D+'/*') if os.path.isdir(p) and os.path.basename(p).split('-',1)[1]==safe(k)][0]+'/*.jpg'));s=round((I[k]['hit']-I[k]['cut']+int(a))*.03)
    for j in range(n):
        m=Image.open(P[max(0,min(len(P)-1,s+j*st))]);h=m.height*w//m.width
        if R is None:R=Image.new('RGB',(n*(w+2),len(N)*(h+2)))
        R.paste(m.resize((w,h),Image.LANCZOS),(j*(w+2),r*(h+2)))
R.save(O,quality=88);print(R.size)
