"""曲鑑賞の入口の比較。対象の版のリポジトリ、記録の出力先を指定する。"""
from pathlib import Path
import json,io,hashlib,mimetypes,os,sys,tempfile,subprocess as sp,statistics as st
from PIL import Image,ImageChops
from playwright.sync_api import sync_playwright
base=Path(sys.argv[1]).resolve()/'monster-hero'
out=Path(sys.argv[2]).resolve()
out.mkdir(exist_ok=True,parents=True)
home=Path(__file__).resolve().parent
main='src/parts/29-rhythm-screens.jsx'
sha=lambda v:hashlib.sha256(v).hexdigest()
data=lambda f:(base/f).read_text()
def part(p):
    return data('src/parts/'+p+'.jsx')
def lines(s,a,b):
    return '\n'.join(s.splitlines()[a-1:b])
prog=data(main)
patch=home/'gallery.patch'
with tempfile.TemporaryDirectory() as tmp:
    target=Path(tmp)/'monster-hero'/main
    target.parent.mkdir(parents=True)
    target.write_text(prog)
    sp.run(['git','init','-q'],cwd=tmp,check=True)
    sp.run(['git','apply','--check','--whitespace=error',patch],cwd=tmp,check=True)
    sp.run(['git','apply',patch],cwd=tmp,check=True)
    changed=target.read_text()
settings=part('13-bgm-and-rhythm-settings')
audio=part('14-audio')
assert 'rhythmHell: true' in part('17-release-changelog-login-missions')
def compilejs(s):
    code="""const ts=require('typescript');const p=ts.transpileModule(require('fs').readFileSync(0,'utf8'),{fileName:'select.tsx',reportDiagnostics:true,compilerOptions:{jsx:ts.JsxEmit.React,target:ts.ScriptTarget.ES2020}});if(p.diagnostics.length)throw Error(JSON.stringify(p.diagnostics));process.stdout.write(p.outputText);"""
    return sp.check_output(['node','-e',code],input=s,text=True)
modes=data('data/rhythm-mode.js')
shared='\n'.join([
  'const {useEffect,useState,useRef,useMemo,useLayoutEffect,useCallback}=React; const RELEASE_FLAGS={rhythmHell:true};',
  'Date.now=()=>Date.parse("2026-12-19T21:12:00+09:00");',
  'const orientationIsLandscape=()=>innerWidth>innerHeight;',
  'const traces=[];',
  lines(settings,5,207), lines(settings,217,217),lines(settings,260,352),lines(settings,386,397),
  lines(settings,778,778), lines(settings,786,792),lines(settings,1190,1237),
  lines(part('41-screen-ui'),343,794),lines(part('41-game-buttons'),8,23),
  lines(part('17-release-changelog-login-missions'),577,584),lines(part('20-market-notices-help'),871,873),
  lines(data('data/rhythm-event.js'),287,288)])
def screen(src):
    return src[src.index('const RHYTHM_SOLO_GALLERY_CSS'):src.index('const RHYTHM_VIEW_BRIGHT_CHOICES')]+src[src.index('const RHYTHM_DIFFICULTY_TONE'):src.index('const RhythmSongMvView')]
def declarations(src):
    return '(()=>{'+compilejs(screen(src))+';return RhythmSongSelect})()'
# 本測定と分けて、同じコード中で実際に何度譜面を調べるか数える
def counter(src):
    v=src.replace('const ids=(difficulties||[]).filter(item=>rhythmChartPlayable(entry,item.id)).map(item=>item.id);','++counts;const ids=(difficulties||[]).filter(item=>rhythmChartPlayable(entry,item.id)).map(item=>item.id);')
    assert src!=v
    return declarations(v)
driver=(home/'driver.js').read_text()
common=compilejs(shared)
# 14-audio の曲用の音量と全体ミュートを、同じ音源の短い区間で実行する
gain=lines(audio,635,635)+'\nfunction setGain(track,rhythmVolumePct,rhythmGain,enabled){\n'+lines(audio,1279,1279)+'\n'+lines(audio,1281,1281)+'\n}'
assert 'rhythmGain.gain.value=' in gain
code='let counts=0;const parts=['+',\n'.join([declarations(prog),declarations(changed),counter(prog),counter(changed)])+'];\n'+gain+'\n'+driver
css=data('index.html').split('<style>',1)[1].split('</style>',1)[0]
html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/tailwind.css"><style>'+css+'</style><div id="gallery" class="flex h-full flex-col text-white bg-slate-950" style="height:100dvh"></div>'
clip=sp.check_output(['ffmpeg','-v','error','-ss','15','-t','1','-i',str(base/'audio/bgm-pandora-boss.mp3'),'-ac','1','-ar','44100','-f','f32le','-'])
assert len(clip)==44100*4
files={'':('text/html',html.encode()),'mode.js':('application/javascript',modes.encode()),'common.js':('application/javascript',common.encode()),'test.js':('application/javascript',code.encode()),'sample':('application/octet-stream',clip)}
missing=set()
def serve(route):
    path=route.request.url.split('https://gallery.test/',1)[1].split('?',1)[0]
    if path not in files:
        p=base/path
        if not p.is_file():
            missing.add(path)
            return route.abort()
        files[path]=(mimetypes.guess_type(path)[0] or 'application/octet-stream',p.read_bytes())
    ct,body=files[path]
    route.fulfill(content_type=ct,body=body)
def screenstart(browser,dev,w,h):
    page=browser.new_page(**{**dev,'viewport':{'width':w,'height':h},'screen':{'width':w,'height':h},'device_scale_factor':3})
    page.route('**/*',serve)
    page.on('pageerror',lambda e:print('画面の例外',e,e.stack[:460],flush=True))
    page.goto('https://gallery.test/')
    for s in ['vendor/react.production.min.js','vendor/react-dom.production.min.js','mode.js','common.js','test.js']:
        page.add_script_tag(url='/'+s)
    print('読込',page.evaluate('[typeof start,typeof parts,typeof RHYTHM_SONGS,typeof PlateButton]'))
    return page
import fcntl
def compare(arr):
    a,b=arr
    assert a.size==b.size
    delta=ImageChops.difference(a,b)
    mask=delta.convert('L').getbbox()
    assert delta.getbbox() is None,mask
    return {'size':a.size,'pixels_different':0,'sha256_rgb':[sha(x.tobytes()) for x in arr]}
def photos(pages,w):
    report={}
    steps=[('art',''),('lyric','click("[data-rhythm-song-art-next]")'),('full','click("[data-rhythm-song-lyric-open]")')]
    for stage,action in steps:
        pairs=[]
        for k,page in enumerate(pages):
            page.bring_to_front()
            if action:page.evaluate(action)
            if stage=='lyric':
                page.wait_for_function("""get('[data-rhythm-song-art-next]').disabled""",timeout=3000)
                page.wait_for_timeout(450)
            page.evaluate("settle()")
            im=Image.open(io.BytesIO(page.screenshot())).convert('RGB')
            pairs.append(im)
            im.resize((im.width//3,im.height//3),Image.Resampling.LANCZOS).save(out/f'{w}-{stage}-{k}.webp',lossless=True)
        report[stage]=compare(pairs)
        print(w,stage,report[stage]['size'],'同じ',flush=True)
    raw=[]
    for page in pages:
        page.bring_to_front()
        page.evaluate("""click('[data-rhythm-song-lyric-full-close]');click('[data-rhythm-song-art-prev]')""")
        page.wait_for_function("""get('[data-rhythm-song-art-prev]').disabled""",timeout=3000)
        page.wait_for_timeout(350)
        page.evaluate("""change(0);click('[data-rhythm-listen-options]');click('[data-rhythm-listen-start]')""")
        assert page.evaluate('traces')==['options',['stay_with_me','pandora_boss','HELL',None]]
        g=page.evaluate("sampleGain()")
        assert g['100']['rms']>0 and g['0']['peak']==0 and g['mute']['peak']==0
        raw.append(g)
    assert raw[0]==raw[1]
    report['sound']=raw
    return report
N=20
def timing(pages,w,sort):
    scores=[]
    with open('/tmp/mh3measure.lock','a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX)
        for i in range(-2,12):
            t=[None,None]
            for k in [i%2,1-i%2]:
                t[k]=pages[k].evaluate('n=>batch(n)',N)
            if i>=0:scores.append(t)
    med=[st.median(v)/N for v in zip(*scores)]
    report={'repeats':N,'batches_ms':scores,'median_ms':med,'decrease_percent':(1-med[1]/med[0])*100,'faster':sum(a>b for a,b in scores)}
    print(w,sort,med,report['decrease_percent'],report['faster'],flush=True)
    return report
def go():
    with sync_playwright() as p:
        browser=p.webkit.launch(headless=True,executable_path=os.getenv('WEBKIT_BIN'))
        result={'version':browser.version,'sources':{n:sha(data(n).encode()) for n in [main,'src/parts/14-audio.jsx','data/rhythm-mode.js','tailwind.css']},'sample':sha(clip),'trials':[]}
        for w,h in [(390,844),(844,390),(320,568)]:
            print('開始',w,flush=True)
            pages=[]
            run={'width':w,'height':h,'order':{}}
            for k in [0,1]:
                page=screenstart(browser,p.devices['iPhone 13'],w,h)
                pages.append(page)
                assert page.evaluate('[innerWidth,innerHeight,devicePixelRatio]')==[w,h,3]
                run['songs_diffs']=page.evaluate('start', [k])
                page.wait_for_timeout(250)
                page.evaluate('enter()')
                page.evaluate('settle()')
            run['checks']=photos(pages,w)
            for sort in ['level','added']:
                for k,page in enumerate(pages):
                    page.bring_to_front()
                    page.evaluate('start',[k,sort]);page.evaluate('enter()');page.evaluate('settle()')
                run[sort]=timing(pages,w,sort)
            for k,page in enumerate(pages):
                page.bring_to_front()
                page.evaluate('start',[k+2]);page.wait_for_timeout(180)
                page.evaluate('enter()');page.evaluate('settle()')
                run.setdefault('checks_per_click',[]).append(page.evaluate('repeatCount()'))
            for sort in ['level','added','length','name']:
                for k,page in enumerate(pages):
                    page.evaluate('start',[k+2,sort])
                a,b=[page.evaluate('rows()') for page in pages]
                assert a==b and len(a)>50
                run['order'][sort]=[len(a),sha(json.dumps(a).encode())]
            print('集計',run['checks_per_click'],run['order']['level'][0],flush=True)
            assert not missing,missing
            for page in pages:page.context.close()
            result['trials'].append(run)
            (out/'results.json').write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n')
        browser.close()
if __name__=='__main__':go()
