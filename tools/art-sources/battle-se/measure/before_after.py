# 技の音の聞き比べ動画(前 → 新)。WORK=… python3 measure/before_after.py <前の battle-se のフォルダ> <新しい battle-se のフォルダ> <出す mp4> '[["技の名前","説明"],…]'
import sys,json,subprocess,os,numpy as np
A0,A1,OUT,L=sys.argv[1],sys.argv[2],sys.argv[3],json.loads(sys.argv[4]);SR=44100;F='/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf'
R='import sys,json,numpy as np;sys.path.insert(0,sys.argv[1]+"/measure");import all_techs as A\nD=json.load(open(A.TP))\nfor n in json.loads(sys.argv[2]):\n x=A.render(A.T[n])[0]*10**((D["techDb"].get(n,0)+D["master"]+2)/20);sys.stdout.buffer.write(x.astype(np.float32).tobytes())'
N=[n for n,_ in L];X=[np.frombuffer(subprocess.run([sys.executable,'-c',R,d,json.dumps(N)],capture_output=True,check=True).stdout,np.float32).reshape(len(N),-1) for d in(A0,A1)]
t=.4;out=[np.zeros(int(.4*SR))];v=[]
def tx(s,y,z,c,a,b):v.append(f"drawtext=expansion=none:fontfile={F}:text='{s}':x=(w-tw)/2:y={y}:fontsize={z}:fontcolor={c}:enable='between(t,{a:.3f},{b-.001:.3f})'")
for i,(n,w) in enumerate(L):
    t0=t
    for k in(0,1):
        d=2.0 if k==0 else 2.5;x=X[k][i][:int(d*SR)].copy();x[-4000:]*=np.linspace(1,0,4000);out.append(x);tx(('前の音','新しい音')[k],270,64,('0x9a94a8','0xffe08a')[k],t,t+d);t+=d
    tx(n,120,56,'white',t0,t);tx(w,205,28,'0xc9c4d6',t0,t);tx(f'{i+1} / {len(L)}',385,26,'0x777777',t0,t)
y=np.concatenate(out)*10**(1.5/20);print('長さ %.1f 山 %.2f'%(len(y)/SR,np.abs(y).max()));y=np.clip(y,-1,1)
subprocess.run(['ffmpeg','-v','error','-y','-f','lavfi','-i',f'color=0x14121c:s=720x440:r=30:d={len(y)/SR:.3f}','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-vf',','.join(v)+',format=yuv420p','-c:v','libx264','-crf','24','-preset','fast','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',OUT],input=y.astype(np.float32).tobytes(),check=True)
