"""UVR-MDX-NET-Voc_FT. No model or source audio is distributed by this checker."""
from pathlib import Path
import hashlib,subprocess as sp,sys,time,re,json,os,argparse
import numpy as np
from scipy import fft
import onnxruntime as ort
RATE=44100; HOP=1024; FFT=7680; FREQ=3072; FRAMES=256
LENGTH=HOP*(FRAMES-1)
WINDOW=np.hanning(FFT+1).astype('float32')[:-1]
MODEL_HASH="534b2070fcc7df514b13ef660dc8cbb328679c2374d04354a5c42bb14ecce111"
TRIM=RATE//2
PROBES=8
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def audio(p):
 return np.frombuffer(sp.check_output(['ffmpeg','-v','error','-threads','1','-i',str(p),'-f','f32le','-ar',str(RATE),'-ac','2','-']),dtype='<f4').reshape(-1,2).T.copy()
def to_net(chunk):
 assert chunk.shape==(2,LENGTH)
 f=np.lib.stride_tricks.sliding_window_view(np.pad(chunk,((0,0),(FFT//2,FFT//2)),mode='reflect'),FFT,axis=1)[:,::HOP,:]
 z=fft.rfft(f*WINDOW,axis=-1,workers=1).transpose(0,2,1)[:,:FREQ]
 inp=np.stack([z.real,z.imag],axis=1).reshape(1,4,FREQ,FRAMES)
 inp[:,:,:3,:]=0
 return np.ascontiguousarray(inp,dtype=np.float32)
def from_net(x):
 a=x.reshape(2,2,FREQ,FRAMES)
 z=(a[:,0]+1j*a[:,1]).transpose(0,2,1)
 seg=fft.irfft(z,n=FFT,axis=-1,workers=1)*WINDOW
 out=np.zeros((2,LENGTH+FFT),dtype=np.float32);norm=np.zeros(out.shape[1],dtype=np.float32)
 for j in range(FRAMES):
  k=j*HOP
  out[:,k:k+FFT]+=seg[:,j]
  norm[k:k+FFT]+=WINDOW**2
 return out[:,FFT//2:-FFT//2]/norm[None,FFT//2:-FFT//2]
def ratio(track,net,start):
 chunk=track[:,start:start+LENGTH]
 after=net.run(['output'],{'input':to_net(chunk)})[0]
 vocal=from_net(after)[:,TRIM:-TRIM]*1.021
 original=chunk[:,TRIM:-TRIM]
 energy=np.mean(original**2,dtype=np.float64)
 assert energy>1e-11
 return dict(start=round(start/RATE,4),rmsRatio=round(float(np.sqrt(np.mean(vocal**2,dtype=np.float64)/energy)),6),levelRMS=round(float(10*np.log10(energy)),3))
def music_measure(track):
 y=track.mean(0)
 N=8192
 x=np.lib.stride_tricks.sliding_window_view(y,N)[::4096]
 p=abs(fft.rfft(x*np.hanning(N+1)[:-1].astype('float32'),workers=1))
 freqs=fft.rfftfreq(N,1/RATE)
 sumx=np.maximum(p.sum(1),1e-9)
 active=sumx>np.percentile(sumx,80)*.065
 c=(p[active]*freqs).sum(1)/sumx[active]
 # per-frame pitch-class energy, downweight very low rumble, very high partials and loud onsets
 band=(freqs>65)&(freqs<880)
 chroma=np.round(69+12*np.log2(freqs[band]/440)).astype(int)%12
 pc=np.stack([np.sum(p[active][:,band][:,chroma==k]**1.5,axis=1) for k in range(12)],axis=1)
 pc=(pc/np.maximum(pc.sum(1,keepdims=True),1e-10)).mean(0)
 ma=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88]
 mi=[6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17]
 def key(t):return max(np.corrcoef(pc,np.roll(t,i))[0,1] for i in range(12))
 return dict(bandCentroidHz=int(round(np.median(c))),majorCorrelation=round(float(key(ma)),3),minorCorrelation=round(float(key(mi)),3),above3kHzPercent=round(float(np.median(p[active][:,freqs>=3000].sum(1)/sumx[active])*100),2))
def tracks(base):
 rows={}
 for name in ['13-bgm-and-rhythm-settings','79-screen-xmas-novel']:
  s=(base/'src/parts'/(name+'.jsx')).read_text()
  for m in re.finditer(r"""\{\s*id:\s*'([^']+)',\s*name:\s*'([^']+)'.{0,170}?src:\s*'(audio/bgm-[^']+[.]mp3)'""",s):
   k,n,src=m.groups();rows[k]=dict(id=k,name=n,src=src)
 return rows
def main():
 p=argparse.ArgumentParser()
 p.add_argument('--game',type=Path,default=Path('monster-hero'))
 p.add_argument('--model',type=Path,default=Path('UVR-MDX-NET-Voc_FT.onnx'))
 p.add_argument('--out',type=Path,default=Path('analysis'))
 p.add_argument('--threads',type=int,default=3)
 p.add_argument('--full',action='store_true')
 p.add_argument('ids',nargs='+')
 opt=p.parse_args()
 out=opt.out;out.mkdir(exist_ok=True,parents=True)
 assert digest(opt.model)==MODEL_HASH
 opts=ort.SessionOptions();opts.intra_op_num_threads=opt.threads;opts.inter_op_num_threads=1
 session=ort.InferenceSession(str(opt.model),sess_options=opts,providers=['CPUExecutionProvider'])
 assert session.get_inputs()[0].shape[1:]==[4,FREQ,FRAMES]
 rows=tracks(opt.game)
 assert not set(opt.ids)-set(rows),set(opt.ids)-set(rows)
 for k in opt.ids:
  item=rows[k].copy()
  song=opt.game/item['src']; v=digest(song)
  file=out/(k+'.json')
  if file.exists():
   prev=json.loads(file.read_text())
   if prev.get('sha256')==v and prev.get('checker')==digest(Path(__file__)) and prev.get('full')==opt.full:
    print('cached',k,prev['max'],flush=True);continue
  t=time.monotonic()
  track=audio(song)
  duration=track.shape[1]/RATE
  assert duration>6
  if opt.full:
   starts=list(range(0,track.shape[1]-LENGTH,LENGTH-2*TRIM))+[track.shape[1]-LENGTH]
  else:
   starts=np.linspace(0,track.shape[1]-LENGTH,PROBES).round().astype(int).tolist()
  probes=[]
  for start in starts:
   probes.append(ratio(track,session,start))
  a=[q['rmsRatio'] for q in probes]
  item.update(full=opt.full,seconds=round(duration,4),sha256=v,checker=digest(Path(__file__)),vocalModel=MODEL_HASH,runtime=ort.__version__,count=len(a),mean=round(sum(a)/len(a),6),max=max(a),underLimit=max(a)<=.05,probes=probes,**music_measure(track))
  file.write_text(json.dumps(item,ensure_ascii=False,indent=2)+'\n')
  print('PASS' if item['underLimit'] else 'EXCLUDE',k,round(duration,1),item['mean'],item['max'],item['bandCentroidHz'],round(item['majorCorrelation']-item['minorCorrelation'],3),round(time.monotonic()-t,2),flush=True)
if __name__=='__main__':main()
