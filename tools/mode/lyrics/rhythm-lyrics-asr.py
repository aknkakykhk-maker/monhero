import sys, json, time
from faster_whisper import WhisperModel
src, out, model_name = sys.argv[1], sys.argv[2], (sys.argv[3] if len(sys.argv)>3 else 'large-v3')
prompt = open(sys.argv[4], encoding='utf-8').read() if len(sys.argv)>4 else None
t=time.time()
m = WhisperModel(model_name, device='cpu', compute_type='int8', cpu_threads=4)
import subprocess, numpy as np
pcm=subprocess.run(['ffmpeg','-nostdin','-i',src,'-f','s16le','-ac','1','-ar','16000','-'],capture_output=True,check=True).stdout
audio=np.frombuffer(pcm,np.int16).astype(np.float32)/32768.0
segs, info = m.transcribe(audio, language='ja', word_timestamps=True, vad_filter=False, initial_prompt=prompt, condition_on_previous_text=False, beam_size=5)
res=[]
for s in segs:
    res.append({'start':s.start,'end':s.end,'text':s.text,'words':[{'s':w.start,'e':w.end,'w':w.word,'p':w.probability} for w in (s.words or [])]})
json.dump(res, open(out,'w',encoding='utf-8'), ensure_ascii=False, indent=1)
print('done', round(time.time()-t), 's', len(res), 'segs')
