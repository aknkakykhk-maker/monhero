"""使い方 python3 verify.py <リポジトリ直下> <空の出力先>。実際の記録・通信には触れない。"""
import os, json, hashlib, sys, tempfile, subprocess as sp, statistics, re, io
from pathlib import Path
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright
repo=Path(sys.argv[1]).resolve()
base=Path(__file__).resolve().parent
dest=Path(sys.argv[2]).resolve()
dest.mkdir(parents=True,exist_ok=True)
patches=[base/'novel.patch']
if '--read' in sys.argv[3:]:patches.append(base/'read-test.patch')
u='monster-hero/'
src=u+'src/parts/'
hashes={}
def read(p):
 d=(repo/p).read_bytes();hashes[p]=hashlib.sha256(d).hexdigest()
 return d
def text(p):return read(p).decode()
def part(n):return text(src+n+'.jsx')
def rangeof(n,a,b):
 t=part(n);return t[t.index(a):t.index(b,t.index(a)+len(a))]
v='79-screen-xmas-novel'
e='79-xmas-novel-ends'
with tempfile.TemporaryDirectory(dir=dest) as td:
 sp.run(['git','init','-q'],cwd=td,check=True)
 for f in [v,e]:
  p=Path(td,src+f+'.jsx');p.parent.mkdir(parents=True,exist_ok=True);p.write_text(part(f))
 for patch in patches:
  sp.run(['git','apply','--check',patch],cwd=td,check=True)
  sp.run(['git','apply',patch],cwd=td,check=True)
 after={k:Path(td,src+k+'.jsx').read_text() for k in [v,e]}
media=['tailwind.css','vendor/react.production.min.js','vendor/react-dom.production.min.js','images/enemies/santa-black.png','images/story-bg/xmas_hall_day.jpg','images/story-guests/kuroba_full.png','images/story-guests/shirase_full.png','images/monsters/snegurochka.png']
data={s:read(u+s) for s in media}
icons=rangeof('10-core','const _LI =','const wait =')
small=rangeof('10-core','const MH_SMALL_ART_NOVEL=',"const MH_SCREEN_TRAIL_KEY")
ui='\n'.join(part('41-screen-ui').splitlines()[342:797])
sl='\n'.join(part('16-ranking-detail-and-widgets').splitlines()[370:386]+part('16-ranking-detail-and-widgets').splitlines()[483:533])
lite='\n'.join(part('79-screen-xmas-event').splitlines()[68:70])
enemy=re.search(r'^const RAID_XMAS_BOSS_IMG = [^;]+;',text(u+'data/images/images-enemy.js'),re.M)[0]
parts=['script','engine','end-notes','map','profile','floor','deaths','guide','sil-art','rank','se','ends']
code1=[small,icons,ui,sl,lite,enemy]+[part('79-xmas-novel-'+p) for p in parts]+[part(v)]
pre="""
const {useState,useCallback,useEffect,useMemo,useRef,useLayoutEffect}=React;
const audio=[], writes=[];
const Audio_=new Proxy({}, {get:(_,k)=> (...args)=>{audio.push([k,...args.map(a=>typeof a==='function'?String(a.name):a)]);return null}});
const storeGet=async(k,d)=>k==='mh_xmas_novel_v1'?{cur:{scene:'C1-3',idx:3,clues:[],flags:{},ans:{},panel:{}},read:['C1-1:1-1-1']}:
k==='mh_xmas_novel_volume_v1'?{bgm:71,se:53,amb:41,clock:29}:d;
const storeSet=async(k,d)=>{writes.push([k,d]);return true};
"""
post="""
const script=XMAS_NOVEL_SCRIPT;
const root=ReactDOM.createRoot(document.querySelector('#slot'));
let render=()=>ReactDOM.flushSync(()=>root.render(React.createElement(XmasNovelScreen,{playerName:'みつ',rankOff:true})));
const volumeTest=()=>{let out=[];for(let v=0;v<=100;v++){const arg={bgm:v,se:v,amb:v,clock:v};out.push(xmasNovelVolumeScales(arg))}return out};
const split=()=>xmasNovelEndsSplitOf(script);
const cold=()=>{xmasNovelEndsSplitCache=null;const start=performance.now();const a=split();return [performance.now()-start,Object.keys(a.groups).length]};
const click=attr=>{
 const el=document.querySelector('[data-xmas-novel-'+attr+']');
 if(!el||el.disabled)throw Error(attr);
 ReactDOM.flushSync(()=>el.click());
};
window.test={audio,writes,volumeTest,split,click,cold,render,stats:()=>({scenes:script.scenes.length,rows:script.scenes.reduce((a,x)=>a+x.rows.length,0)})};
"""
ts="""const ts=require('typescript'),src=require('fs').readFileSync(0,'utf8');
let c=ts.transpileModule(src,{compilerOptions:{jsx:ts.JsxEmit.React,target:ts.ScriptTarget.ES2020},fileName:'nv.tsx',reportDiagnostics:true});
if(c.diagnostics.length){console.error(c.diagnostics);process.exit(1)}
process.stdout.write(c.outputText)"""
def compilejs(k):
 code=code1[:] 
 if k:code[-2:]=[after[e],after[v]]
 s=';\n'.join([pre,*code,post])
 out=sp.run(['node','-e',ts],input=s,text=True,stdout=sp.PIPE,stderr=sp.PIPE)
 if out.returncode:
  raise RuntimeError('変換失敗 '+out.stderr[-450:])
 return out.stdout
js=[compilejs(k) for k in [0,1]]
html="""<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="tailwind.css"><body><div id="slot"></div></body>"""
def page_init(w,h,k):
 opts=p.devices['iPhone 13'].copy();opts.update(screen={'width':w,'height':h},viewport={'width':w,'height':h},device_scale_factor=3)
 page=b.new_page(**opts)
 errors=[];page.on('pageerror',lambda err:errors.append(str(err)+' '+str(err.stack)[:240]))
 def serve(route):
  name=route.request.url.split('?')[0].split('local.test/')[-1]
  if not name:route.fulfill(body=html,content_type='text/html');return
  if name not in data:errors.append('未登録の素材 '+name);route.abort();return
  route.fulfill(body=data[name],content_type='text/css' if name.endswith('css') else 'image/png' if name.endswith('png') else 'image/jpeg')
 page.route('**/*',serve);page.goto('https://local.test/')
 for fp in media[1:3]: page.add_script_tag(content=data[fp].decode())
 page.add_script_tag(content=js[k])
 assert not errors,errors
 page.set_default_timeout(9000)
 return page,errors
def ready(page,errors,s):
 try:page.wait_for_selector(s)
 except Exception:print(errors[:4],page.locator('body').inner_text()[:180]);raise
 assert not errors,errors
def snap(page,errors,s,fn):
 ready(page,errors,s)
 page.evaluate("""async()=>{await document.fonts.ready;await Promise.all(Array.from(document.images,m=>m.decode()));for (const a of document.getAnimations()){a.pause();a.currentTime=1200};await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}""")
 assert not errors,errors
 page.screenshot(path=str(dest/fn))
 print(fn,page.locator('body').inner_text()[:34].replace('\n',' '),flush=True)
def walk(page,errors,w,k):
 page.evaluate('test.render()')
 snap(page,errors,'[data-xmas-novel-title]',f'{w}-{k}-title.png')
 for a,s in [('endings','[data-xmas-novel-ending-list]'),('ending-back','[data-xmas-novel-title]'),('map-open','[data-xmas-novel-map-close]'),('map-close','[data-xmas-novel-title]'),('volume-open','[data-xmas-novel-volume-close]'),('volume-close','[data-xmas-novel-title]'),('continue','.mh-nv-text:not([data-typing])')]:
  page.evaluate('a=>test.click(a)',a)
  if a=='continue':
   ready(page,errors,s)
   page.wait_for_selector('[data-xmas-novel-switch]',state='detached')
  if a in ['endings','map-open','volume-open','continue']:snap(page,errors,s,f'{w}-{k}-{a}.png')
  else: ready(page,errors,s)
 print('audio',str(page.evaluate('test.audio'))[:440])
def sha(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True).encode()).hexdigest()
def compare(w,fn):
 im=[Image.open(dest/f'{w}-{k}-{fn}.png').convert('RGB') for k in [0,1]]
 assert im[0].size==im[1].size
 diff=ImageChops.difference(*im)
 result={'size':im[0].size,'pixels':0,'max':0,'sha256':[hashlib.sha256(x.tobytes()).hexdigest() for x in im]}
 if diff.getbbox():
  result['pixels']=sum(1 for x in diff.getdata() if any(x));result['max']=max(e[1] for e in diff.getextrema())
 print(w,fn,result['pixels'],flush=True)
 return result
if __name__=="__main__":
 with sync_playwright() as p:
  b=p.webkit.launch(headless=True,executable_path=os.getenv('WEBKIT_BIN'))
  report={'hashes':hashes,'webkit':b.version,'sizes':{}}
  for w,h in [(390,844),(844,390),(320,568)]:
   snapshots=[]
   for k in (0,1):
    page,errors=page_init(w,h,k)
    walk(page,errors,w,k)
    s=page.evaluate('({data:test.split(),audio:test.audio,volume:test.volumeTest(),writes:test.writes,stats:test.stats()})')
    assert not errors,errors
    page.context.close()
    snapshots.append(s)
   same={key:snapshots[0][key]==snapshots[1][key] for key in snapshots[0]}
   print('照合',same,flush=True)
   report['sizes'][w]={'photos':{f:compare(w,f) for f in ['title','endings','map-open','volume-open','continue']},'match':same,'split':[sha(s['data']) for s in snapshots],'audio':[s['audio'] for s in snapshots],'volume':[sha(s['volume']) for s in snapshots],'stats':snapshots[0]['stats'],'writes':[sha(s['writes']) for s in snapshots]}
   (dest/'check.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
  b.close()
  for w,v in report['sizes'].items():
   assert all(v['match'].values()),w
   assert all(x['pixels']==0 for x in v['photos'].values()),w
