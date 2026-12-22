from secmp import *
import glob,sys
def met(p):
    x=L.load('../../../'+p.lstrip('/') if p.startswith('/') else '../../../tmp/claude-0/s/714829606722/scratchpad/se/'+p,0,None);I,tp=L.measure(x);m=x.mean(1);e=np.abs(x).max(1)
    w=int(.01*SR);env=np.array([np.sqrt((m[i:i+w]**2).mean()) for i in range(0,max(1,len(m)-w),w)])+1e-7;pk=env.argmax()*10;on=(env>env.max()*.1).argmax()*10;db=20*np.log10(env/env.max());t=len(env)*10-(db[::-1]>-20).argmax()*10
    S=np.abs(np.fft.rfft(m))**2;f=np.fft.rfftfreq(len(m),1/SR);T=S.sum();b=[round(100*S[(f>=a)&(f<c)].sum()/T) for a,c in((0,150),(150,400),(400,2000),(2000,5000),(5000,20000))]
    r=np.array([np.sqrt((m[i:i+int(.25*SR)]**2).mean()) for i in range(0,max(1,len(m)-int(.25*SR)),441)]).max()
    return dict(sec=round(len(m)/SR,2),I=round(I,1),tp=round(tp,1),on=on,pk=pk,t20=t,rms=round(20*np.log10(r+1e-7),1),b=b)
if __name__=='__main__':
    for p in sys.argv[1:]:print(p.split('/')[-1][3:-4].ljust(14),met(p))
