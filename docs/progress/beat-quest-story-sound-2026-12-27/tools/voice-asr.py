import sys,json,subprocess,numpy as np
from faster_whisper import WhisperModel
m=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=1); A='/home/user/monhero/monster-hero/audio/'
for f in sys.argv[1:]:
    raw=subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-i',A+f,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout
    y=np.frombuffer(raw,np.float32); n=len(y)/16000; a=max(0,min(n*0.35,n-28)); out=[]
    segs,i=m.transcribe(y[int(a*16000):int((a+28)*16000)],beam_size=1,condition_on_previous_text=False,vad_filter=False,temperature=0)
    for s in segs: out.append((round(s.no_speech_prob,2),round(s.avg_logprob,2),s.text.strip()[:40]))
    print(json.dumps({'f':f,'lang':i.language,'lp':round(i.language_probability,2),'at':round(a),'seg':out[:6]},ensure_ascii=False),flush=True)
