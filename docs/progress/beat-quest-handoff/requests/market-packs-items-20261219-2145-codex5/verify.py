"""Run on the paired screenshots, JSON summaries and the fixed-clock storage check."""
from pathlib import Path
from hashlib import sha256
from statistics import median
from PIL import Image, ImageChops
import json

def load(name):
    return json.loads(Path(name+'.json').read_text())

def check(a, b, label):
    if a != b:
        raise ValueError(f'{label}: {a!r} != {b!r}')

scenes = ['market','marketEnd','items','itemsEnd','packs','contents','rates','packsEnd']
hashes = []
for w,h,dpr in [(390,844,3),(844,390,3),(320,568,2)]:
    names = [f'shots2/{v}{w}' for v in ('now','fix')]
    a,b = map(load, names)
    for key in ['errors','missing']:
        for run in (a,b):
            check(run[key], [], key)
    for scene in scenes:
        files = [Path(name+scene+'.png') for name in names]
        images = [Image.open(f).convert('RGBA') for f in files]
        for f,im in zip(files,images):
            check(im.size, (w*dpr,h*dpr), f)
            hashes.append((str(f),sha256(f.read_bytes()).hexdigest()))
        check(list(ImageChops.difference(*images).getextrema()), [(0,0)]*4, scene)
        for key in ['list','text','buttons','rows','sound','audio']:
            check(a[scene][key], b[scene][key], (w,scene,key))
        if scene.startswith(('market','items')):
            check(a[scene]['saved'], b[scene]['saved'], (w,scene,'save'))
        elif scene != 'packs':
            for run in [a,b]:
                check(run[scene]['saved'],run['packs']['saved'], (w,scene,'save within shop'))
    for scene in ['market','items','packs']:
        print(w,scene,*[median(run[scene]['repeat']['times']) for run in [a,b]])
        for run in (a,b):
            print(run[scene]['repeat']['calls'])
print(len(hashes)//2, 'matched pairs')
for f,digest in hashes:
    print(digest, f)
a,b = load('nowtime'),load('fixtime')
for k in ['packs','end','probe','errors','missing']:
    check(a[k],b[k],k)
for run in [a,b]:
    check(run['packs'],run['end'],'pack list')
    check(run['errors']+run['missing'],[],'errors')
print('Fixed-clock check passed')
