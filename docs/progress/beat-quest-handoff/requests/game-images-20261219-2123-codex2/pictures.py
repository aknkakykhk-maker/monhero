"""Read metadata only. Run at the repository root using Python 3 and Pillow."""
import csv
import hashlib
import json
from collections import defaultdict
from pathlib import Path
from subprocess import check_output
from PIL import Image

root = Path('monster-hero')
out = Path(__file__).resolve().parent
manifest = json.loads((root / 'asset-manifest.json').read_text(encoding='utf-8'))['files']
tree = check_output(['git', 'ls-tree', '-r', '-z', '--name-only', 'HEAD', str(root)]).decode().split('\0')
paths = [Path(n) for n in tree if n.lower().endswith(('.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif'))]
groups = defaultdict(list)
records = []
for path in sorted(paths):
    name = path.relative_to(root).as_posix()
    size = path.stat().st_size
    info = manifest.get(name)
    if info:
        assert size == info['size'], name
    with Image.open(path) as image:
        w, h = image.size
        frames = getattr(image, 'n_frames', 1)
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    groups[digest].append(name)
    # Ratio relative to an uncropped image contained by the viewport, DPR 3.
    ratios = [round(max(w / (3 * x), h / (3 * y)), 3)
              for x, y in [(390, 844), (844, 390), (320, 568)]]
    records.append([name, info['pack'] if info else 'icon', size, w, h, frames,
                    w*h*4, *ratios, digest])
assert {k for k in manifest if k.lower().endswith(('.png','.jpg','.webp'))}.issubset({r[0] for r in records})
ordered = sorted(records, key=lambda row: (-row[6], -row[2], row[0]))
with (out/'pictures.csv').open('w', newline='', encoding='utf-8') as f:
    w = csv.writer(f, lineterminator='\n')
    w.writerow(['path','pack','bytes','width','height','frames','rgba_one_frame_B',
                'contain_ratio_390x844','contain_ratio_844x390','contain_ratio_320x568','sha256','identical_files'])
    for r in ordered:
        w.writerow([*r,len(groups[r[-1]])])
with (out/'identical.csv').open('w', newline='', encoding='utf-8') as f:
    w=csv.writer(f,lineterminator='\n')
    w.writerow(['bytes_each','copies','other_paths_B','first_path','identical_path'])
    for group in sorted((g for g in groups.values() if len(g)>1),key=lambda g:-(root/g[0]).stat().st_size):
        for path in group[1:]:
            size=(root/path).stat().st_size
            w.writerow([size,len(group),size,group[0],path])
dups=[g for g in groups.values() if len(g)>1]
print('images, source B, >1 at all orientations, animated',len(records),sum(r[2] for r in records),sum(min(r[7:10])>1 for r in records),sum(r[5]>1 for r in records))
print('duplicate groups, paths, extra B',len(dups),sum(map(len,dups)),sum((root/g[0]).stat().st_size*(len(g)-1) for g in dups))
for kind in sorted({r[1] for r in records}):
    selected=[r for r in records if r[1]==kind]
    print(kind,len(selected),sum(r[2] for r in selected))
