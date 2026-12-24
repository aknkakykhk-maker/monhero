# 出来た動画の音を2秒ごとに測り、曲の入り・終わりと大きさを確かめる
import subprocess,re,math,sys
for f in sys.argv[1:]:
    o=subprocess.run(['ffmpeg','-nostats','-i',f,'-vn','-af','ebur128=framelog=info:peak=true','-f','null','-'],capture_output=True,text=True).stderr
    m=[(float(x),float(y)) for x,y in re.findall(r't:\s*([\d.]+)\s+TARGET.*?M:\s*(-?[\d.]+)',o)]
    print(f.split('/')[-1],re.findall(r'(\d+x\d+)',o)[:1],'最大',re.findall(r'Peak:\s*(-?[\d.]+)',o)[-1])
    r=[]
    for t in range(0,int(m[-1][0]),2):
        q=[10**(y/10) for x,y in m if t<=x<t+2] or [1e-12];r.append(round(10*math.log10(sum(q)/len(q)+1e-12)))
    print('  ',' '.join(map(str,r)))
