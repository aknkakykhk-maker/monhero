"""Check every decoded pixel; never write to screenshots."""
import hashlib, json
from pathlib import Path
from PIL import Image, ImageChops
d = Path(__file__).resolve().parent
def file_hash(path): return hashlib.sha256(path.read_bytes()).hexdigest()
def read(path): return json.loads(path.read_text())
def assets(run):
    return {v['url'].split('?')[0]:v['bytes'] for v in run['images']}
def compare_one(tag,w,h):
    a,b=[read(d/f'{tag}-{v}.json') for v in ('base','trial')]
    image_paths=[d/'screens'/f'{tag}-{v}.png' for v in ('base','trial')]
    im,other=[Image.open(f).convert('RGBA') for f in image_paths]
    assert im.size==other.size==(w*3,h*3)
    delta=ImageChops.difference(im,other)
    diff_count = 0 if delta.getbbox(alpha_only=False) is None else sum(any(x) for x in delta.getdata())
    print(tag,im.size,'different pixels',diff_count,'/',im.width*im.height,'bbox',delta.getbbox(alpha_only=False))
    for x,p in zip((a,b),image_paths):
        print(x['variant'],file_hash(p),x['files'],x['bytes'],x['readyMs'],x['firstImageMs'],x['elapsedMs'],x['held']['握る絵'])
        assert x['errors']==0 and x['missing']==[] and x['visible']
        assert x['viewport']==[w,h,3]
    print('Only before',[(k,v) for k,v in assets(a).items() if k not in assets(b)])
    print('Only after',[(k,v) for k,v in assets(b).items() if k not in assets(a)])
    assert a['controls']==b['controls'] and len(a['controls'])>4
    assert a['audio']==b['audio'] and a['audioFiles']==b['audioFiles']
    assert a['audio']['levels']['node']['bgm']>0
    print('Audio',a['audio'],a['audioFiles'])
    assert a['now']==b['now']=='2026-12-19T12:10:00.000Z'
    assert a['art']==b['art']
    def target_files(run):
        return {k:v for k,v in assets(run).items() if 'home-background-' in k or 'atsu_normal.' in k}
    def layout(run):
        return [(v['css'],v['native'],v['left'],v['top']) for v in run['shown'] if 'home-background-' in v['src'] or 'atsu_normal.' in v['src']]
    assert layout(a)==layout(b)
    print('Target layout',layout(a))
    print('Target files',target_files(a),target_files(b))
    assert len(target_files(a))==(4 if tag=='landscape' else 3) and len(target_files(b))==2
    delta_bytes=sum(target_files(a).values())-sum(target_files(b).values())
    print('Fewer unique image bytes for those paths',delta_bytes)
    assert delta_bytes==(429179 if tag=='landscape' else 34656)
    assert diff_count==0
if __name__=='__main__':
    for s,w,h in [('portrait',390,844),('landscape',844,390),('compact',320,568)]:compare_one(s,w,h)
