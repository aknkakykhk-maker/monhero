"""base/ と trial/ のあるディレクトリで実行する。全画素・表示項目・対象の記録と音を比較する。"""
from pathlib import Path
from PIL import Image
import json,hashlib
screens=['settings-top','songs-top','songs-mid','levels-top','levels-mid','history-top','history-detail','history-seen','rank-top','rank-end']
for w,h in [(390,844),(844,390),(320,568)]:
    a,b=[json.loads(Path(v,f'{w}.json').read_text()) for v in ('base','trial')]
    assert a['ranks']==b['ranks']==50
    assert not a['errors'] and not a['missing'] and a['stats']['diff']==0
    assert a['sounds'] and a['rankRequests'] and all(q[0]=='GET' for q in a['rankRequests'])
    for k in ['rankRequests','stats','version','errors','missing','sounds']:
        assert a[k]==b[k],(w,k)
    for k in ['rhythmDemoSongList','rhythmDifficultySpread']:
        left,right=a['table'][k],b['table'][k]
        assert left['hash']==right['hash'] and left['n']==right['n']
        assert min(left['counts'])>0 and right['counts']==[0]*6
    for k in screens:
        left,right=[Image.open(Path(v,f'{k}-{w}.png')).convert('RGBA') for v in ('base','trial')]
        assert left.size==right.size==(w,h)
        assert left.tobytes()==right.tobytes(),(w,k,'pixels')
        x,y=a['screens'][k],b['screens'][k]
        assert x.keys()==y.keys()
        for z in x:
            if z!='builds':
                assert x[z]==y[z],(w,k,z)
        print(w,k,hashlib.sha256(left.tobytes()).hexdigest())
    assert len(a['rankRequests'])==5
    assert a['stats']['links']==a['ranks'] and a['stats']['charts']==678
    for k,n in [('rhythmDemoSongList',113),('rhythmDifficultySpread',6)]:
        assert a['table'][k]['n']==n and a['table'][k]['counts']==[725]*6
    for k in ['songs','levels']:
        assert a[k]['builds']==725 and b[k]['builds']==0
fx,changed=[json.loads(Path(v,'settings.json').read_text()) for v in ('base','trial')]
assert fx==changed and fx['restored'] and len(fx['before'])==13
assert all(fx['after'][k]!=x for k,x in fx['before'].items())
