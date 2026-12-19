"""Run at repo root with Python 3 and ffprobe. No audio files are modified."""
import csv
import hashlib
import json
from pathlib import Path
from subprocess import check_output
from collections import Counter

root = Path('monster-hero')
out = Path(__file__).resolve().parent
files = json.loads((root/'asset-manifest.json').read_text(encoding='utf-8'))['files']
tree = check_output(['git','ls-tree','-r','-z','--name-only','HEAD',str(root)]).decode().split('\0')
paths = [Path(n) for n in tree if n.lower().endswith(('.mp3','.wav','.ogg','.flac','.m4a','.aac'))]
assert {p.relative_to(root).as_posix() for p in paths} == {k for k in files if k.startswith('audio/')}
rows=[]
for p in sorted(paths):
    name = p.relative_to(root).as_posix()
    size = p.stat().st_size
    assert size == files[name]['size']
    a = json.loads(check_output(['ffprobe','-v','error','-select_streams','a:0','-show_entries',
       'stream=codec_name,sample_rate,channels,duration,bit_rate','-of','json',str(p)]))['streams'][0]
    sec = float(a['duration'])
    category = p.stem.split('-')[0] if '-' in p.stem else 'other'
    digest = hashlib.sha256(p.read_bytes()).hexdigest()
    rows.append([name,files[name]['pack'],category,size,a['codec_name'],int(a['sample_rate']),a['channels'],round(sec,4),
                 int(a.get('bit_rate',0)),round(4*int(a['sample_rate'])*a['channels']*sec),digest])
count = Counter(r[-1] for r in rows)
with (out/'sounds.csv').open('w', newline='', encoding='utf-8') as f:
    w=csv.writer(f,lineterminator='\n')
    w.writerow(['path','pack','category','bytes','codec','Hz','channels','seconds','bps','approx_full_pcm_f32_B','sha256','identical_files'])
    for r in sorted(rows,key=lambda r:(-r[3],r[0])):
        w.writerow([*r,count[r[-1]]])
for k in [*sorted({r[2] for r in rows}),'total']:
    group = [r for r in rows if r[2]==k or k=='total']
    print(k,len(group),sum(r[3] for r in group),sum(r[9] for r in group),max(group,key=lambda r:r[3])[:5])
print('duplicate groups',sum(v>1 for v in count.values()))
