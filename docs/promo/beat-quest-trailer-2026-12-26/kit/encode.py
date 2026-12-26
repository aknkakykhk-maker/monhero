"""Frame-indexed conform. Join with a single AAC encode per delivery."""
from pathlib import Path
import os,subprocess,json,sys,hashlib
import cv2
from design import Layout,source_frame

cv2.setNumThreads(1)
out=Path(os.environ['OUT'])
cache=out/'renders'
cache.mkdir(exist_ok=True)
profiles={'v':(1080,1920),'h':(1920,1080)}
ff=['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-y']
def draw(c,versions):
    folder=out/c['src']
    key=json.dumps([os.getenv("SITE"),os.getenv("PRESET"),c,os.getenv('SOON','1') if c['src']=='poster' else '',
                    os.getenv('GOTHIC'),os.getenv('MINCHO'),Path(__file__).stat().st_mtime,
                    Path(__file__).with_name('design.py').stat().st_mtime,Path(__file__).with_name('wings.py').stat().st_mtime,
                    (folder.stat().st_mtime if folder.exists() else 0)])
    stem=hashlib.sha256(key.encode()).hexdigest()[:18]
    dest={v:cache/(stem+v+'.mp4') for v in versions}
    jobs={}
    for v,p in dest.items():
        if p.exists():continue
        w,h=profiles[v]
        proc=subprocess.Popen(ff+['-f','rawvideo','-s',f'{w}x{h}','-pix_fmt','bgr24','-r','60','-i','-',
             '-filter_threads','1','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
             '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
             '-c:v','libx264','-threads','3','-preset',os.getenv('PRESET','veryfast'),
             '-crf','17','-maxrate','5050k','-bufsize','5500k','-g','120','-bf','2',
             '-video_track_timescale','60000',str(p.with_suffix('.part.mp4'))],stdin=subprocess.PIPE)
        jobs[v]=(Layout(c,v),proc)
    if jobs:
        print('合成',c['src'],c['in'],c['n'],','.join(jobs),flush=True)
        for i in range(c['n']):
            a=None
            if c['src']!='poster':
                f=folder/('f%05d.jpg'%source_frame(c,i))
                a=cv2.imread(str(f))
                if a is None:raise FileNotFoundError(f)
            for layout,proc in jobs.values():
                img=layout.render(a,i)
                proc.stdin.write(memoryview(img))
        for v,(_,proc) in jobs.items():
            proc.stdin.close()
            if proc.wait():raise RuntimeError('ffmpeg failed')
            dest[v].with_suffix('.part.mp4').replace(dest[v])
    return dest

def make(edit,versions):
    parts=[draw(c,versions) for c in json.loads(edit.read_text())]
    for v in versions:
        prefix=edit.parent/(edit.stem+'-'+v)
        index=prefix.with_suffix('.txt')
        index.write_text(''.join("file '"+str(p[v]).replace("'","'\\''")+"'\n" for p in parts))
        movie=prefix.with_suffix('.mp4')
        subprocess.run(ff+['-f','concat','-safe','0','-i',str(index),'-i',str(edit.with_suffix('.wav')),
             '-c:v','copy','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart',str(movie)],check=True)
        print(movie,movie.stat().st_size,flush=True)
        if movie.stat().st_size>99000000:raise ValueError('99MB超過')
if __name__=='__main__':make(Path(sys.argv[1]),sys.argv[2] if len(sys.argv)>2 else 'vh')
