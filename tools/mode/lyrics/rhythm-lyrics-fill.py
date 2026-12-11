# 手がかりなしの認識で拾えなかった区間(6秒以上の空き)だけを切り出して、歌詞を手がかりに認識し直す。
# 使い方: python3 fill.py <音源> <手がかりなしの認識.json> <歌詞.txt> <出力.json>
import sys, json, subprocess, numpy as np
from faster_whisper import WhisperModel
src, raw, lyr, out = sys.argv[1:5]
segs=json.load(open(raw,encoding='utf-8'))
pcm=subprocess.run(['ffmpeg','-nostdin','-i',src,'-f','s16le','-ac','1','-ar','16000','-'],capture_output=True,check=True).stdout
audio=np.frombuffer(pcm,np.int16).astype(np.float32)/32768.0
dur=len(audio)/16000
text=' '.join(l.strip() for l in open(lyr,encoding='utf-8') if l.strip())
gaps=[]; prev=0.0
for s in segs:
    if s['start']-prev>=6: gaps.append((max(0,prev-1),s['start']+1))
    prev=max(prev,s['end'])
if dur-prev>=6: gaps.append((max(0,prev-1),dur))
m=WhisperModel('large-v3',device='cpu',compute_type='int8',cpu_threads=4)
res=[]
for a,b in gaps:
    seg=audio[int(a*16000):int(b*16000)]
    ss,_=m.transcribe(seg,language='ja',word_timestamps=True,initial_prompt=text,condition_on_previous_text=False,beam_size=5,vad_filter=True)
    for s in ss:
        res.append({'start':s.start+a,'end':s.end+a,'text':s.text,'words':[{'s':w.start+a,'e':w.end+a,'w':w.word,'p':w.probability} for w in (s.words or [])]})
json.dump(res,open(out,'w',encoding='utf-8'),ensure_ascii=False,indent=1)
print('gaps',[(round(a,1),round(b,1)) for a,b in gaps]); [print(round(s['start'],1),s['text']) for s in res]
