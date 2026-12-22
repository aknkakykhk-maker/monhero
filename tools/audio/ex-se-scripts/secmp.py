import sys,re,json,subprocess,importlib.util
import numpy as np
sp=importlib.util.spec_from_file_location('x','/tmp/claude-0/s/714829606722/scratchpad/se/run2.py');X=importlib.util.module_from_spec(sp);sp.loader.exec_module(X);L=X.L;SR=44100
js=subprocess.run(['node','-e','global.window={};let s=require("fs").readFileSync("excut-shows.js","utf8");const a=s.indexOf("const SE = {");const t=s.slice(a);const e=t.indexOf("};")+2;eval(t.slice(0,e).replace("const SE","var SE")+";console.log(JSON.stringify(SE))")'],capture_output=True,text=True);SE=json.loads(js.stdout)
def proto(k):
    y=np.zeros((int(2.7*SR),2),np.float32)
    for t,n,g in [[0,'ms-cut-rise',.7],*SE[k],[1440,'bt-magic-cast',.5]]:
        x=L.load('monster-hero/audio/se-%s.mp3'%n,0,1.9)*g;a=int(t*SR/1000);m=min(len(x),len(y)-a);y[a:a+m]+=x[:m]
    return y
def info(x):
    I,TP=L.measure(x);ph=L.ff_filter(x,'highpass=f=350,highpass=f=350');Ip,_=L.measure(ph)
    m=x.mean(1);P=np.abs(np.fft.rfft(m))**2;F=np.fft.rfftfreq(len(m),1/SR);T=P.sum()
    return 'LUFS %6.1f 最大 %5.1f | 低<150 %4.1f%% 150-500 %4.1f%% 500-4k %4.1f%% 4k< %4.1f%% | 小さいスピーカー %6.1f'%(I,TP,*[100*P[(F>=a)&(F<b)].sum()/T for a,b in((0,150),(150,500),(500,4000),(4000,3e4))],Ip)
if __name__=='__main__':
    live=np.frombuffer(open('live.f32','rb').read(),np.float32).reshape(-1,2).copy();print('本番(32個共通)',info(live))
    for k,s in(('allin','flame'),('blade','blade'),('ring','ring'),('shield','shield')):
        n=L.load('/'.join(['..']*6)+'/tmp/claude-0/s/714829606722/scratchpad/se/new/se-ex-%s.mp3'%k,0,None)
        print(k,'45動画',info(proto(s)));print(k,'新しい ',info(n))
