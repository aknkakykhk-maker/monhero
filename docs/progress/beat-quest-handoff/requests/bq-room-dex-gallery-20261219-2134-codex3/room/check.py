"""第1引数は48b5f488のリポジトリ、第2引数は結果を置く別の場所。"""
import os,sys,json,hashlib,tempfile,subprocess as sp,statistics,io,re,math,struct
from pathlib import Path
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright
here=Path(__file__).resolve().parent
repo=Path(sys.argv[1]).resolve()
dest=Path(sys.argv[2]).resolve()
dest.mkdir(parents=True,exist_ok=True)
root=repo/'monster-hero'
source='monster-hero/src/parts/56-assistant-life-roomedit.jsx'
assets={f.removeprefix('monster-hero/'):(repo/f).read_bytes() for f in (here/'assets.txt').read_text().splitlines()}
for file in ('vendor/react.production.min.js','vendor/react-dom.production.min.js'):
    assets[file]=(root/file).read_bytes()
def digest(b):
    return hashlib.sha256(b).hexdigest()
def part(name):
    return (root/'src/parts'/(name+'.jsx')).read_text()
def lines(src,i,j):
    return '\n'.join(src.splitlines()[i-1:j])+'\n'
def diff():
    with tempfile.TemporaryDirectory(dir=dest) as temp:
        f=Path(temp)/source
        f.parent.mkdir(parents=True)
        old=(repo/source).read_text()
        f.write_text(old)
        sp.run(['git','init','-q'],cwd=temp,check=True)
        for args in [['--check','--whitespace=error'],[]]:
            sp.run(['git','apply',*args,here/'room.patch'],cwd=temp,check=True)
        return [old,f.read_text()]
versions=diff()
assistant=(root/'data/assistants.js').read_text()
house=part('56-assistant-life-house')
gifts=part('56-assistant-life-gifts')
people={}
for key,name,prefix,color in re.findall(r"^    id: '([a-z]+)',.*?^    name: '([^']+)',.*?^    imagePrefix: '([a-z]+)',.*?^    accent: '(#\w+)'",lines(assistant,57,254),re.M|re.S):
    people[key]=dict(id=key,name=name,imagePrefix=prefix,accent=color)
assert len(people)==8
market=lines((root/'data/breeder.js').read_text(),623,858)
# 商品の並びは維持し、他の商品の画像の定義は不要なので参照する列を残す。
products=[]
for row in market.splitlines():
    mid=re.search(r"^\s*\{\s*id:\s*['\"]([^'\"]+)['\"]",row)
    if not mid: continue
    item=dict(id=mid[1])
    if mid[1].startswith('furn_'):
        for k in ['name','emoji']:
            item[k]=re.search(r"\b"+k+r":\s*['\"]([^'\"]+)['\"]",row)[1]
    products.append(item)
assert len([x for x in products if x['id'].startswith('furn_')])==20
offers=lines((root/'data/rhythm-event.js').read_text(),585,643)
def script(edit):
    jsx='\n'.join([
        'const peopleData='+json.dumps(people)+';const BREEDER_MARKET_ITEMS='+json.dumps(products)+';',
        lines(assistant,19981,20003),offers,
        lines(house,8,48),lines(house,221,221),lines(house,286,294),lines(house,300,627),lines(house,964,1083),
        lines(part('21-assistant'),224,243),lines(gifts,784,828),lines(gifts,946,951),
        lines(edit,9,43),lines(edit,90,93),edit[edit.index('const assistantLifeLayoutPx ='):edit.index('// ----- 模様替えの画面 -----')],
        part('56-assistant-life-roomview'),(here/'sample.jsx').read_text()])
    # 呼び出し数だけ数える。各版で同じ1行を加える。
    tag='const assistantLifeFurnOf = (key) => {'
    assert jsx.count(tag)==1
    jsx=jsx.replace(tag,tag+' used++;')
    return sp.check_output(['node','-e',"""const ts=require('typescript');
const a=ts.transpileModule(require('fs').readFileSync(0,'utf8'),{compilerOptions:{jsx:ts.JsxEmit.React,target:ts.ScriptTarget.ES2020},fileName:'test.tsx',reportDiagnostics:true});
if(a.diagnostics.length){console.error(a.diagnostics.map(d=>[d.file.getLineAndCharacterOfPosition(d.start),d.messageText,d.file.text.slice(d.start-80,d.start+80)]));process.exit(1)}
process.stdout.write(a.outputText);"""],input=jsx,text=True)
programs=list(map(script,versions))
music='audio/bgm-kaze-ga-soyogu-basho.mp3'
def sound(edit):
    # 音の参照が変更部分に無いこと、実際の曲と音量の式も照合。
    assert not re.search(r"(?i)audio|bgm|playsound|playse|volume|soundmanager", edit)
    a=part('14-audio')
    bg=part('13-bgm-and-rhythm-settings')
    key=re.search(r"const ASSISTANT_LIFE_BGM_TRACK = '([^']+)'",house)[1]
    assert key=='kaze_ga_soyogu'
    track=next(row.strip().rstrip(',') for row in bg.splitlines() if "{ id:'"+key+"'" in row)
    assert music in track
    body='\n'.join(['const track='+track+';', 'let nvVol=null,bgmVolumePct=0,seVolumePct=0,bgmGain={gain:{}};',
        lines(a,433,441), next(l for l in a.splitlines() if 'const nvScale =' in l),lines(a,635,637),
        'const g=Array.from({length:101},(_,p)=>{bgmVolumePct=seVolumePct=p;applyTrackGain(track);return [bgmGain.gain.value,nvSeBase()]});console.log(JSON.stringify(g))'])
    pcm=sp.check_output(['ffmpeg','-loglevel','error','-ss','10','-t','3','-i',root/music,'-f','f32le','-ar','48000','-ac','2','-'])
    samples=memoryview(pcm).cast('f')
    g=json.loads(sp.check_output(['node','-e',body],text=True))
    assert g[0]==[0,0] and g[100]==[0.55,1]
    rows=[]
    for p in [0,25,50,75,100]:
        amp=g[p][0]
        peak=max(abs(s*amp) for s in samples)
        rms=math.sqrt(sum((s*amp)**2 for s in samples)/len(samples))
        rows.append([p,amp,peak,rms])
    return {'bgm':key,'source':digest(assets[music]),'settings':digest(bg.encode()),'audio':digest(a.encode()),'gainBgmSe':g,'pcmSha256':digest(pcm),'peakRms':rows}
html="""<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/tailwind.css"><style>body{margin:0;background:#202038}#root{display:flex;align-items:center;justify-content:center;width:100vw;height:100vh}</style><div id="root"></div></html>"""
def serve(route):
    name=route.request.url.split('local.test/')[1]
    if not name:return route.fulfill(status=200,body=html,content_type='text/html; charset=utf-8')
    assert name in assets,name
    ext=name.rsplit('.',1)[-1].lower()
    return route.fulfill(status=200,body=assets[name],content_type={'jpg':'image/jpeg','webp':'image/webp','png':'image/png','css':'text/css','js':'text/javascript'}[ext])
def photo(page,which,w,k):
    m=page.evaluate('(x)=>probe.ready(x,6)',which)
    assert len(m['nodes'])==(48 if which=='house' else 6),len(m['nodes'])
    assert len(m['images'])==(16 if which=='house' else 2),m['images']
    image=Image.open(io.BytesIO(page.screenshot())).convert('RGB')
    image.save(dest/(str(w)+'-'+which+['-before','-after'][k]+'.webp'),lossless=True,method=3)
    doc=page.locator('#root').inner_html()
    controls=page.evaluate('x=>probe.test(x)',which)
    assert controls['steps'][-1][0]==0 and controls['steps'][-2][0]==(160 if which=='house' else 20)
    assert controls['steps'][-3][0]==(42 if which=='house' else 0)
    if which=='house': assert len(controls['openLog'])==9
    else:
        assert controls['openLog']==['press-mua','back']
        assert 'くま' in controls['steps'][1]
    return image,{'photo':digest(image.tobytes()),'dom':digest(doc.encode()),'furniture':digest(json.dumps(m).encode()),'controls':controls}
def retest(pages,w):
    # 初回は横の家具0個だけ時間が長くなったため、回数を増やして全サイズで再確認。
    # 家具を押して名前の表示を切り替える場合も測る。
    for condition in ['empty','six','tip']:
        n=150 if condition!='tip' else 90
        count=0 if condition=='empty' else 6
        for page in pages:page.evaluate('c=>probe.ready("room",c)',count)
        rows=[]
        for j in range(-3,24):
            pair=[None,None]
            for k in ([0,1] if j%2==0 else [1,0]):
                r=pages[k].evaluate('n=>probe.tips(n)' if condition=='tip' else 'n=>probe.batch("room",n)',n)
                assert r['used']==(0 if k else n*count),r
                pair[k]=r['elapsed']/n
            if j>=0:rows.append(pair)
        med=[statistics.median(x) for x in zip(*rows)]
        wins=sum(v<u for u,v in rows)
        print(w,condition,med,wins,flush=True)
        results['tests'].append(dict(width=w,condition=condition,n=n,ms=rows,median=med,wins=wins))

def run(p,b,w,h):
    pages=[]
    for program in programs:
        dev=p.devices['iPhone 13'].copy()
        dev.update(screen={'width':w,'height':h},viewport={'width':w,'height':h},device_scale_factor=3)
        page=b.new_page(**dev)
        page.on('pageerror',lambda e: print('JSエラー',e,e.stack,flush=True))
        page.route('**/*',serve)
        page.goto('https://local.test/')
        for path in ['vendor/react.production.min.js','vendor/react-dom.production.min.js']:
            page.add_script_tag(content=assets[path].decode())
        page.add_script_tag(content=program)
        assert page.evaluate('typeof probe')=='object'
        assert page.evaluate('[innerWidth, innerHeight, devicePixelRatio]')==[w,h,3]
        pages.append(page)
    if '--events' in sys.argv:
        retest(pages,w)
        for page in pages:page.context.close()
        return
    for which in ['house','room']:
        (before,a),(after,z)=[photo(page,which,w,k) for k,page in enumerate(pages)]
        assert before.size==after.size==(w*3,h*3)
        diff=ImageChops.difference(before,after)
        print(w,which,'差',diff.getbbox(),'比較',[(k,a[k]==z[k]) for k in a],flush=True)
        assert diff.getbbox() is None and a==z
        case={'size':[w,h,3],'where':which,'before':a,'after':z,'differentPixels':0,'samples':[]}
        results['tests'].append(case)
        for count in [6,20,0]:
            n=24 if which=='house' else 48
            values=[]
            for page in pages:page.evaluate('([x,c])=>probe.ready(x,c)',[which,count])
            for j in range(-2,rounds):
                row=[None,None]
                for k in ([0,1] if j%2==0 else [1,0]):
                    out=pages[k].evaluate('([x,n])=>probe.batch(x,n)',[which,n])
                    assert out['used']==(0 if k==1 else n*count*(8 if which=='house' else 1)),out
                    row[k]=out['elapsed']/n
                if j>=0:values.append(row)
            med=[statistics.median(x) for x in zip(*values)]
            wins=sum(v<u for u,v in values)
            print(count,med,wins,flush=True)
            case['samples'].append(dict(count=count,n=n,ms=values,median=med,wins=wins))
    alt=[page.evaluate('probe.alternate()') for page in pages]
    assert alt[0]==alt[1]
    t=alt[0]
    assert [c[0] for c in t['calls']]==list('abcd') and t['a']==t['b'] and t['a'][1]!=t['c'][1] and t['c'][4]!=t['a'][4]
    assert t['d'][0]=='sofa:back' and t['c'][0]=='sofa:front' and t['d'][4]!=t['c'][4] and '120deg' in t['d'][3]
    results.setdefault('alternate',{})[w]=alt
    for page in pages:page.context.close()
rounds=2 if '--quick' in sys.argv else 16
results={'base':'48b5f488','assets':{k:digest(v) for k,v in assets.items()},'audio':list(map(sound,versions)),'tests':[]}
assert results['audio'][0]==results['audio'][1]
with sync_playwright() as p:
    b=p.webkit.launch(headless=True,executable_path=os.getenv('WEBKIT_BIN'))
    results['webkit']=b.version
    for w,h in [(390,844),(844,390),(320,568)]:
        run(p,b,w,h)
        if '--quick' in sys.argv:break
    b.close()
(dest/('events.json' if '--events' in sys.argv else 'results.json')).write_text(json.dumps(results,indent=2,ensure_ascii=False)+'\n')
