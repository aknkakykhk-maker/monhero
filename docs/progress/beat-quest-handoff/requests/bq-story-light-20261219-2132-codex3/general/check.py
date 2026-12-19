"""48b5f488 のリポジトリ直下で python3 /…/check.py 出力先"""
import contextlib, fcntl, sys, os, json, io, hashlib, subprocess as sp, tempfile, statistics, mimetypes
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from PIL import Image,ImageChops
d=Path(__file__).resolve().parent
out=Path(sys.argv[1]).resolve()
out.mkdir(parents=True,exist_ok=True)
root=Path.cwd()/'monster-hero'
def part(p):return (root/('src/parts/'+p+'.jsx')).read_text()
def lines(s,a,b):return '\n'.join(s.splitlines()[a-1:b])
def extract(s,a,b):return s[s.index(a):s.index(b,s.index(a)+1)]
before=part('21-assistant')
with tempfile.TemporaryDirectory() as td:
 f=Path(td,'monster-hero/src/parts/21-assistant.jsx')
 f.parent.mkdir(parents=True);f.write_text(before)
 for cmd in [['init','-q'],['apply','--check',d/'cast.patch'],['apply',d/'cast.patch']]:
  sp.run(['git',*cmd],cwd=td,check=True)
 after=f.read_text()
screen=sp.check_output(['sed','-n','/^      {eventReplay!=null&&(()=>{/,/^      {dailyMasuAdvice&&(()=>{/p',root/'src/parts/60-app.jsx'],text=True).split('      {dailyMasuAdvice&&(()=>{')[0]
assert screen and 'storyCastOf(script)' in screen
boot=part('70-bootstrap')
css=(root/'tailwind.css').read_text()+'\n:root{--mh-vh:100vh;--mh-vw:100vw}body{background:#0f172a;color:#fff}\n'+lines(boot,3291,3404)+lines(boot,3459,3479)
html='<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css+'</style><div id="root"></div>'
setting=part('13-bgm-and-rhythm-settings');audio=part('14-audio')
track=next(s for s in setting.splitlines() if "{ id:'melo_seasons_of_a_little_plaza'" in s).strip().rstrip(',')
assert 'audio/bgm-seasons-of-a-little-plaza.mp3' in track
pcm=sp.check_output(['ffmpeg','-v','error','-i',root/'audio/bgm-seasons-of-a-little-plaza.mp3','-t','1','-ac','2','-ar','44100','-f','f32le','pipe:1'])
assert len(pcm)==88200*4
bg=next(s for s in (root/'data/breeder.js').read_text().splitlines() if s.startswith('const STORY_BG_MONHERO_PLAZA = '))
def code(s):
 source='\n'.join(['const {useState,useEffect,useContext,useRef,useMemo,useCallback}=React;',s.split('// ヘルプ本文のブロック')[0],lines(part('41-screen-ui'),347,797),
  extract(s,'const bubbleWrap =','const AssistantBubble ='),bg,'const STORY_SCENE_IMAGES={monhero_plaza:STORY_BG_MONHERO_PLAZA};',
  'const track='+track+',BGM_TRACKS=[track];let bgmGain=null,bgmVolumePct=0,seVolumePct=0;',
  lines(setting,1485,1496),lines(audio,86,87),lines(audio,433,441),lines(audio,635,637),
  (d/'run.js').read_text().replace('{/*SCREEN*/}',screen)])
 return sp.check_output(['node','-e',"""const ts=require('typescript'), o=ts.transpileModule(require('fs').readFileSync(0,'utf8'),{compilerOptions:{jsx:ts.JsxEmit.React,target:ts.ScriptTarget.ES2020},fileName:'view.tsx',reportDiagnostics:true});if(o.diagnostics.length)throw Error(o.diagnostics[0].messageText);process.stdout.write(o.outputText)"""],input=source,text=True)
scripts=[code(s) for s in (before,after)]
data=(root/'data/assistants.js').read_text()
def serve(route):
 p=urlsplit(route.request.url).path[1:]
 if not p:return route.fulfill(content_type='text/html; charset=utf-8',body=html)
 if p=='music.raw':return route.fulfill(content_type='application/octet-stream',body=pcm)
 if p.startswith('images/') and '..' not in p and (root/p).is_file():return route.fulfill(path=root/p)
 # 読んでいない後続場面の先読みは外部へ送らない。画面内の絵は decode と記録で確認。
 route.abort()
def shot(page,line,fragment):
 info=page.evaluate('ready()');png=page.screenshot()
 print('照合',info['step'],info['text'][:85],flush=True)
 assert info['cast'] and info['step']==line
 assert fragment in ''.join(info['text'].split()),info
 return info,png
result={'revision':'48b5f488','sizes':[]}
with sync_playwright() as pw:
 b=pw.webkit.launch(headless=True,executable_path=os.getenv('WEBKIT_BIN'));result['webkit']=b.version
 for w,h in [(390,844),(844,390),(320,568)]:
  pages=[];pair=[];sounds=[];lists=[]
  for i in range(2):
   opt=pw.devices['iPhone 13'].copy();opt.update(screen={'width':w,'height':h},viewport={'width':w,'height':h},device_scale_factor=3)
   p=b.new_page(**opt);p.route('**/*',serve);p.on('pageerror',lambda err: print('画面',err,flush=True))
   p.goto('https://local.test/')
   for path in ['vendor/react.production.min.js','vendor/react-dom.production.min.js']:
    p.add_script_tag(path=root/path)
   p.add_script_tag(content=data);p.add_script_tag(content=scripts[i])
   lists.append(p.evaluate('check()'))
   p.evaluate('show()');p.wait_for_timeout(150)
   pics=[shot(p,1,'宛名')]
   if w==320:
    # 幅320ではききの台詞が2ページ。2枚目も飛ばさず撮る。
    p.locator('[data-story-buttons] button').last.tap(timeout=3000)
    p.wait_for_timeout(150);pics.append(shot(p,1,'差出人'))
   p.locator('[data-story-buttons] button').last.tap(timeout=3000)
   p.wait_for_timeout(150);pics.append(shot(p,2,'これにディスク'))
   pair.append(pics);sounds.append(p.evaluate('sound()'));pages.append(p)
  report={'size':[w,h],'audio':sounds[0],'reads':[l.pop('reads') for l in lists],'pictures':[]}
  assert lists[0]==lists[1] and sounds[0]==sounds[1] and sounds[0][0]['peak']==0 and sounds[0][1]['peak']>0
  assert lists[0]['c1']==['mua'] and lists[0]['c2']==['atsu']
  result.update(events=lists[0]['events'],lines=lists[0]['lines'])
  for k in range(len(pair[0])):
   a,c=[q[k] for q in pair];assert a[0]==c[0]
   pics=[Image.open(io.BytesIO(q[1])).convert('RGB') for q in [a,c]]
   assert pics[0].size==pics[1].size==(w*3,h*3)
   assert ImageChops.difference(*pics).getbbox() is None
   report['pictures'].append(dict(a[0],pixels_different=0,sha256_rgb=hashlib.sha256(pics[0].tobytes()).hexdigest()))
   for j,img in enumerate(pics):img.resize((w,h),Image.Resampling.LANCZOS).save(out/f'{w}-{k}-{j}.png')
  print(w,report['reads'],result['events'],result['lines'],report['pictures'][0]['cast'],flush=True)
  if "--preview" in sys.argv:break
  times=[];redraw=[]
  lock=os.getenv('MEASURE_LOCK')
  with (open(lock,'a') if lock else contextlib.nullcontext()) as fp:
   if lock:fcntl.flock(fp.fileno(),fcntl.LOCK_EX)
   for turn in range(-2,12):
    t=[0,0];sums=[0,0];ui=[0,0]
    for i in [turn%2,1-turn%2]:
     t[i],sums[i]=pages[i].evaluate('batch(3)')
     ui[i]=pages[i].evaluate('redraw(20)')
    assert sums[0]==sums[1]
    if turn>=0:times.append(t);redraw.append(ui)
  report['times_ms']=times;report['median_ms_per_round']=[statistics.median(v)/3 for v in zip(*times)]
  report['ui_ms']=redraw;report['median_ms_per_update']=[statistics.median(v)/20 for v in zip(*redraw)]
  assert lists[0]['casts']==pages[0].evaluate('check().casts')==pages[1].evaluate('check().casts')
  print(report['median_ms_per_round'],flush=True);result['sizes'].append(report)
  for p in pages:p.context.close()
 b.close()
(out/'results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
