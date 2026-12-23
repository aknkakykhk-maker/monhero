# 一定の高さで鳴り続ける音(機械っぽく聞こえる元)が、どれだけ残っているか。0% = 風や水・打撃だけ / 100% = ずっと同じ高さの音だけ
#   from steady import steady / WORK=… python3 measure/steady.py [音の名前…](無ければ 349 の技を数える)
#   見方: 0.1秒以上、同じ高さ(±約10Hz)に細い山が残っている所の強さの割合。80Hz〜9kHz を、人の耳に近い重みで
import os,sys,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));SR=44100
def med(a,k,ax):
    p=[(0,0),(0,0)];p[ax]=(k//2,k//2);return np.median(np.lib.stride_tricks.sliding_window_view(np.pad(a,p,mode='edge'),k,axis=ax),axis=-1)
def parts(x):
    N=4096;H=441
    x=np.pad(np.asarray(x,float),(N//2,N//2));i=np.arange(0,max(1,len(x)-N),H);X=np.abs(np.fft.rfft(x[i[:,None]+np.arange(N)]*np.hanning(N),axis=1)).T   # 高さ × 時間
    f=np.fft.rfftfreq(N,1/SR);b=(f>80)&(f<9000);w=(f[b]**2/(f[b]**2+300**2))[:,None];X=X[b];T=med(X,11,1);F=med(X,31,0)   # T = 時間で変わらない分・F = まわりの高さの並み
    P=(X*w)**2;return P[T>3.2*F].sum(),P.sum(),((P*(T>3.2*F)).sum(0),P.sum(0))
def steady(x):a,b,_=parts(x);return 100*a/(b+1e-12)
if __name__=='__main__':
    import all_techs as A,json
    if len(sys.argv)>1:
        for n in sys.argv[1:]:print(n,'%.0f%%'%steady(A.ld(A.F[n])))
        sys.exit()
    r=np.random.default_rng(1);t=np.arange(SR)/SR;print('ものさし: 雑音 %.0f%% / 同じ高さの音 %.0f%% / 音が滑る %.0f%%'%(steady(r.normal(size=SR)),steady(np.sin(2*np.pi*400*t)),steady(np.sin(2*np.pi*(300*t+400*t*t)))))
    O=[]
    for n,e in A.T.items():
        x,I,M,an=A.render(e);x=x[:np.nonzero(np.abs(x)>1e-3)[0][-1]];O.append((steady(x),n))
    O.sort(reverse=True);v=np.array([o[0] for o in O]);print('技',len(O),'/ 50%以上',(v>=50).sum(),'/ 35〜50%',((v>=35)&(v<50)).sum(),'/ 20〜35%',((v>=20)&(v<35)).sum(),'/ 20%未満',(v<20).sum())
    json.dump(O,open(os.environ['WORK']+'/ms/steady.json','w'),ensure_ascii=False);print([(n,round(a)) for a,n in O[:60]])
