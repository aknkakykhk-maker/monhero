"""クリスマス特別編。編集元を触らず、仮のしおりで変更前後を比べる。"""
from pathlib import Path
import subprocess as sp, tempfile, hashlib, json, sys, os, io, statistics, mimetypes, re, fcntl
from importlib.metadata import version
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops
base=Path(__file__).resolve().parent
src=Path(sys.argv[1]).resolve()/'monster-hero'
dest=Path(sys.argv[2]).resolve()
dest.mkdir(exist_ok=True, parents=True)
quick='--quick' in sys.argv[3:]
def sha(b):return hashlib.sha256(b).hexdigest()
def get(path):return (src/path).read_text()
p='src/parts/79-xmas-special.jsx'
old=get(p)
with tempfile.TemporaryDirectory() as t:
    f=Path(t)/'monster-hero'/p
    f.parent.mkdir(parents=True)
    f.write_text(old)
    sp.run(['git','init','-q'],cwd=t,check=True)
    for opts in [['--check'],[]]:sp.run(['git','apply',*opts,str(base/'flower.patch')],cwd=t,check=True)
    new=f.read_text()
assert old.split('function XmasIllustration')[0]==new.split('function XmasIllustration')[0]
assert old.split('function useXmasSpecialSound')[1]==new.split('function useXmasSpecialSound')[1]
def compile_js(code):
    return sp.check_output(['node','-e',"""const ts=require('typescript');process.stdout.write(ts.transpileModule(require('fs').readFileSync(0,'utf8'),{compilerOptions:{jsx:ts.JsxEmit.React,target:ts.ScriptTarget.ES2020},fileName:'flower.tsx'}).outputText)"""],input=code,text=True)
book=json.loads(get('data/xmas-special-2026.json'))
assert len(book)==14 and sum(len(r[1]) for r in book)==4282
css=get('index.html').split('\n<style>')[1].split('</style>')[0]
html='<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>'+get('tailwind.css')+'</style><style>'+css+'</style><body><div id="root"><div id="slot"></div></div></body></html>'
report={'base':'48b5f488','playwright':version('playwright'),'sha256':{},'screens':[]}
missing=set()
def route(r):
    path=r.request.url.split('https://local.test/')[-1].split('?')[0]
    if path=='':return r.fulfill(body=html,content_type='text/html')
    if path=='favicon.ico':return r.fulfill(status=204)
    if not path.startswith('images/') or '..' in path or not (src/path).is_file():
        missing.add(path);return r.abort()
    buf=(src/path).read_bytes()
    report['sha256'][path]=sha(buf)
    r.fulfill(body=buf,content_type=mimetypes.guess_type(path)[0])
module='''
(()=>{
const {useState,useRef,useEffect,useMemo}=React;
const storeGet=async k=>({...saved}),storeSet=async(k,v)=>{writes.push([k,{...v}]);return true};
const Audio_={
  currentBgmKey:()=>null,playBGM:k=>sounds.push(['BGM',k]),stopBGM:()=>sounds.push(['stop']),
  fgPlaySeFile:async (k,opts)=>{sounds.push(['SE',k,opts.db??0,opts.wanted()]);return {stop:sec=>sounds.push(['fade',sec])}}
};
const fetch=async path=>({json:async()=>book});
%s
return {App:XmasSpecial,Pic:XmasIllustration,cuts:xmasCuts,visible:xmasVisible,wait:()=>xmasBookmarkWrite}
})()
'''
setup='''
let saved={},writes=[],sounds=[],root=null;
const book=%s;
const mods=[%s,%s];
'''%(json.dumps(book,ensure_ascii=False),module%compile_js(old),module%compile_js(new))
driver=(base/'drive.js').read_text()
def run(w,h):
    opts=pw.devices['iPhone 13'].copy()
    opts.update(viewport=dict(width=w,height=h),screen=dict(width=w,height=h),device_scale_factor=3)
    errors=[]
    def start():
        page=browser.new_page(**opts)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('**/*',route)
        page.goto('https://local.test/')
        for name in ['react','react-dom']:page.add_script_tag(content=get(f'vendor/{name}.production.min.js'))
        page.add_script_tag(content=setup+driver)
        assert page.evaluate('[innerWidth,innerHeight,devicePixelRatio]')==[w,h,3]
        return page
    pages=[start(),start()]
    item={'size':[w,h,3],'comparisons':[]}
    report['screens'].append(item)
    for tag,n,i,actions in [('snow',1,0,['go','next']), ('winter',7,19,['go']), ('cut',2,80,['go']), ('art',2,80,['go','hide']), ('return',2,80,['go','hide','next','prev','next'])]:
        pictures=[]
        meta=[]
        for k in (0,1):
            page=pages[k]
            page.bring_to_front()
            info=page.evaluate('show',[k,n,i,actions])
            page.wait_for_timeout(350)
            meta.append(info)
            shot=page.screenshot()
            pictures.append(shot)
            (dest/f'{w}-{tag}-{k}.png').write_bytes(shot)
        assert meta[0]==meta[1] and meta[0]['images'] and meta[0]['paper']==(tag!='art'),meta
        photos=[Image.open(io.BytesIO(a)).convert('RGBA') for a in pictures]
        assert photos[0].size==photos[1].size==(w*3,h*3)
        diff=ImageChops.difference(*photos)
        delta=sum(1 for pix in diff.getdata() if any(pix)) if diff.getbbox(alpha_only=False) else 0
        print(w,tag,'差',delta,flush=True)
        assert delta==0
        item['comparisons'].append({'scene':tag,'difference':delta,'rgba_sha256':[sha(a.tobytes()) for a in photos],'info':meta[0]})
        if quick: break
    pages[0].context.close()
    if w==390:
        report['all']=page.evaluate('all')
        print('全体',report['all'],flush=True)
        report['sound_calls']=page.evaluate('audio')
    count=2 if quick else 12
    item['pairs_ms']=[];item['art_ms']=[]
    with open('/tmp/mh3measure.lock','a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX)
        for j in range(-2,count):
            rows=[None,None];arts=[None,None]
            for k in ([0,1] if j%2==0 else [1,0]):
                rows[k]=page.evaluate('batch',k)
                arts[k]=page.evaluate('frames',k)
            assert rows[0]['actions']==rows[1]['actions']
            if j>=0:
                item['pairs_ms'].append([row['ms'] for row in rows])
                item['steps']=rows[0]['actions']
                item['art_ms'].append(arts)
    item['median_ms']=[statistics.median(column) for column in zip(*item['pairs_ms'])]
    item['median_art_ms']=[statistics.median(column) for column in zip(*item['art_ms'])]
    print(w,item['median_ms'],item['steps'],item['median_art_ms'],flush=True)
    assert not errors,errors
    page.context.close()
with sync_playwright() as pw:
    browser=pw.webkit.launch(executable_path=os.getenv('WEBKIT_BIN'),headless=True)
    report['webkit']=browser.version
    for w,h in [(390,844),(844,390),(320,568)]:
        run(w,h)
        if quick:break
    browser.close()
assert not missing,missing
(dest/'results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
