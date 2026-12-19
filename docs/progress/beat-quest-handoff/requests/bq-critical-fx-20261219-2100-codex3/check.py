"""会心の軌跡だけを同じ戦場で比較。ゲーム本体と保存データは読み込まない。"""
from pathlib import Path
import hashlib, os, json, subprocess as sp, tempfile, statistics, sys, io
from importlib.metadata import version
from playwright.sync_api import sync_playwright
from PIL import Image,ImageChops

base=Path(__file__).resolve().parent
repo=Path(sys.argv[1]).resolve()
rev='d8363a45'
still='--reduced' in sys.argv[3:]
dest=Path(sys.argv[2]).resolve()
dest.mkdir(parents=True,exist_ok=True)
source='monster-hero/src/parts/39-beat-quest-battle.jsx'
files=['vendor/react.production.min.js','vendor/react-dom.production.min.js','images/ui/beat-quest-battle/battle-bg.png','images/ui/beat-quest-fx/crit-rainbow-brush.webp','images/monsters/bq3-sand-crab.png','images/monsters/monol.png']
def blob(path):
    return sp.check_output(['git','-C',repo,'show',rev+':'+path])
assets={path:blob('monster-hero/'+path) for path in files}
patch=base/'hit.patch'
with tempfile.TemporaryDirectory(dir=dest) as td:
    sp.run(['git','init','-q'],cwd=td,check=True)
    f=Path(td,source)
    f.parent.mkdir(parents=True)
    before=blob(source).decode()
    f.write_text(before)
    sp.run(['git','apply','--check',patch],cwd=td,check=True)
    sp.run(['git','apply',patch],cwd=td,check=True)
    after=f.read_text()
def component(code):
    css=code[code.index('.mhqs{position:fixed'):].split('\n`;')[0]
    jsx=code[code.index('const BEAT_QUEST_FINISH_MARKS'):code.index('const beatQuestSceneKey')]
    script="""const ts=require('typescript');
    process.stdout.write(ts.transpileModule(require('fs').readFileSync(0,'utf8'),{
      compilerOptions:{jsx:ts.JsxEmit.React,target:ts.ScriptTarget.ES2020},fileName:'cut.tsx'
    }).outputText);"""
    js=sp.check_output(['node','-e',script],input=jsx,text=True)
    return css, '(()=>{'+js+'\nreturn {marks:Object.keys(BEAT_QUEST_FINISH_MARKS),type:BeatQuestFinishMark}})()'
css0,js0=component(before)
css1,js1=component(after)
html="""<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>
*{box-sizing:border-box}body{margin:0;font-family:sans-serif}
</style><style id="fx"></style>
<div class="mhqs mhqs-ally big bqcrit" style="--amp:1">
 <div class="shake">
  <i class="field-bg"></i>
  <div class="foe"><img class="art hit" src="images/monsters/bq3-sand-crab.png"><div id="slot"></div></div>
  <img class="hero m-dash" src="images/monsters/monol.png"><i class="impact-flare"></i>
 </div>
 <div class="ui"><div class="foe">
  <div class="hit-readout"><span id="crit" class="critlbl"></span><b class="num">1,234</b></div>
  <div class="hp"><i class="ghost" style="--a:32%;--b:85%"></i><i class="cur" style="--a:32%;--b:85%"></i></div>
 </div></div>
</div>"""
driver="""
const frame=()=>new Promise(requestAnimationFrame)
const root=ReactDOM.createRoot(document.getElementById('slot'))
const scene=document.querySelector('.mhqs'), label=document.querySelector('#crit')
const sheet=document.querySelector('#fx')
const marks=parts[0].marks
let count=0
function setup(k,sup){
  scene.classList.toggle('bqsuper',sup)
  label.className='critlbl '+(sup?'s':'n')
  label.innerHTML=(sup?'<b>SUPER</b> ':'')+'<b>CRITICAL!</b>'
  sheet.textContent=styles[k]
  document.body.offsetWidth
}
function draw(k,sup,mark){
  ReactDOM.flushSync(()=>root.render(React.createElement(parts[k].type,{mark,superHit:sup,key:++count})))
  const svg=document.querySelector('#slot svg')
  if(!(svg.getBBox().width>0 && svg.getBoundingClientRect().width>0))throw Error('軌跡を測れません')
  return svg
}
async function imageAt([k,sup,mark,time]){
  setup(k,sup)
  const svg=draw(k,sup,mark)
  await document.fonts.ready
  for(const a of document.getAnimations()){a.pause();a.currentTime=time}
  await frame();await frame()
  const tracks=['.mark-once','.mark-echo','.mark-tip','.shake','.impact-flare','.num'].map(sel=>{
    const node=document.querySelector(sel)
    if(!node)return null
    const c=getComputedStyle(node)
    return [c.opacity,c.transform,c.animationName]
  })
  return {nodes:1+svg.querySelectorAll('*').length,paths:svg.querySelectorAll('path').length,tracks}
}
async function batch([k,sup,n]){
  setup(k,sup)
  await frame()
  draw(k,sup,marks[0])
  const t=performance.now()
  for(let i=0;i<n;++i)draw(k,sup,marks[i%marks.length])
  return performance.now()-t
}
"""
def serve(route):
    name=route.request.url.split('test/')[1]
    if not name: return route.fulfill(body=html,content_type='text/html')
    if name not in assets: raise RuntimeError(name)
    route.fulfill(body=assets[name],content_type='image/'+name.split('.')[-1])
def compare(x,y):
    im=ImageChops.difference(*[Image.open(io.BytesIO(p)).convert('RGB') for p in (x,y)])
    a,b,c=im.split()
    hist=ImageChops.lighter(ImageChops.lighter(a,b),c).histogram()
    return [sum(hist[1:]),sum(hist[9:]),max(i for i,n in enumerate(hist) if n)]
N=200
results={'rev':rev,'playwright':version('playwright'),'n':N,'sha256':{k:hashlib.sha256(v).hexdigest() for k,v in assets.items()},'tests':[]}
def run(browser,p,w,h):
    dev=p.devices['iPhone 13'].copy()
    dev.update(screen={'width':w,'height':h},viewport={'width':w,'height':h},device_scale_factor=3)
    if still: dev.update(reduced_motion='reduce')
    page=browser.new_page(**dev)
    page.route('**/*',serve)
    page.goto('https://local.test/')
    for path in files[:2]: page.add_script_tag(content=assets[path].decode())
    page.add_script_tag(content='const parts=['+js0+','+js1+']; const styles='+json.dumps([css0,css1])+';'+driver)
    assert page.evaluate('[innerWidth,innerHeight,devicePixelRatio]')==[w,h,3]
    assert page.evaluate("CSS.supports('paint-order','stroke')")
    page.evaluate("Promise.all(Array.from(document.images,m=>m.decode()))")
    marks=page.evaluate('marks')
    assert len(marks)==10
    for sup in [False,True]:
        case={'size':[w,h,3],'super':sup,'pixels':{},'batches_ms':[]}
        results['tests'].append(case)
        for mark in (['blade'] if still else marks):
            for ms in ([1520] if still or mark!='blade' else [1280,1400,1520,1650,1840]):
                pictures=[]
                metrics=[]
                for k in [0,1]:
                    m=page.evaluate('imageAt',[k,sup,mark,ms])
                    metrics.append(m)
                    pic=page.screenshot()
                    pictures.append(pic)
                    if mark=='blade' and ms==1520:
                        (dest/f'{w}-{int(sup)}-{k}.png').write_bytes(pic)
                assert metrics[0]['tracks']==metrics[1]['tracks'],metrics
                if ms==1520:
                    if still: assert metrics[0]['tracks'][0][2]=='bqStillHit'
                    assert float(metrics[0]['tracks'][0][0])>.9
                    if sup: assert float(metrics[0]['tracks'][1][0])>.8
                case['nodes']=[m['nodes'] for m in metrics]
                case['paths']=[m['paths'] for m in metrics]
                case['pixels'][f'{mark}/{ms}']=compare(*pictures)
                print(w,sup,mark,ms,case['pixels'][f'{mark}/{ms}'],flush=True)
        if still: continue
        for index in range(-2,16):
            row=[None,None]
            for k in ([0,1] if index%2==0 else [1,0]):
                row[k]=page.evaluate('batch',[k,sup,N])
            if index>=0: case['batches_ms'].append(row)
        t=[statistics.median(samples)/N for samples in zip(*case['batches_ms'])]
        case.update(ms_per_hit=t,percent=(1-t[1]/t[0])*100)
        print(w,sup,t,case['percent'],flush=True)

    page.context.close()
with sync_playwright() as p:
    browser=p.webkit.launch(headless=True,executable_path=os.getenv('WEBKIT_BIN'))
    results['webkit']=browser.version
    for size in [(390,844),(844,390)]:run(browser,p,*size)
    browser.close()

assert len(results['tests'])==4
file='reduced.json' if still else 'results.json'
(dest/file).write_text(json.dumps(results,indent=2)+'\n')
for case in results['tests']:
    assert len(case['pixels'])==(1 if still else 14)
    assert all(value==[0,0,0] for value in case['pixels'].values()),case
    assert case['nodes']==([17,13] if case['super'] else [5,3])
