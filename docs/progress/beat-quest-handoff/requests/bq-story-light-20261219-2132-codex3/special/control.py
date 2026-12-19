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
    page=browser.new_page(**opts)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('**/*',route)
    page.goto('https://local.test/')
    for name in ['react','react-dom']:page.add_script_tag(content=get(f'vendor/{name}.production.min.js'))
    page.add_script_tag(content=setup+driver)
    assert page.evaluate('[innerWidth,innerHeight,devicePixelRatio]')==[w,h,3]
    item={'size':[w,h,3],'comparisons':[]}
    report['screens'].append(item)
    for tag,n,i,actions in [('snow',1,0,['go','next']), ('winter',7,19,['go']), ('cut',2,80,['go'])]:
        pictures=[]
        for k in [0,0]:
            page.evaluate("show",[k,n,i,actions])
            pictures.append(Image.open(io.BytesIO(page.screenshot())).convert('RGB'))
        delta=ImageChops.difference(*pictures)
        print(tag,delta.getbbox(),sum(1 for pix in delta.get_flattened_data() if any(pix)),flush=True)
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
