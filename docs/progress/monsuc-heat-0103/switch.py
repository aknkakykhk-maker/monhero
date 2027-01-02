import json,sys,subprocess,numpy as np
for d in sys.argv[1:]:
    r=json.load(open(d+'/r.json')); x,y,w,h=r['B']
    raw=subprocess.run(['ffmpeg','-v','error','-sseof',str(-r['sec']),'-i',r['video'],'-vf',f'crop={w}:{h}:{x}:{y}','-f','rawvideo','-pix_fmt','gray','-'],capture_output=True).stdout
    f=np.frombuffer(raw,np.uint8).reshape(-1,h,w).astype(float); b=f.std((1,2))<12; runs=[];k=0
    for v in list(b)+[False]:
        if v:k+=1
        elif k:runs.append(k);k=0
    print(d.split('/')[-1],r['sp'],'切り替わり',r['n'],'動画のコマ',len(f),'消えた回数',len(runs),'割合 %.1f%%'%(100*len(runs)/max(1,r['n'])),'続いたコマの最大',max(runs or [0]),'消えていたコマ %d(%.1f%%)'%(sum(runs),100*sum(runs)/len(f)))
