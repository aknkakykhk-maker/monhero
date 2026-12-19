"""モンスター図鑑を本物の編集元・登録データで比較する。保存・通信を使わず、自分用の一時フォルダにだけ差分を当てる。"""
import sys,os,subprocess as sp,tempfile,hashlib,json,io,statistics,mimetypes
from pathlib import Path
from importlib.metadata import version
from playwright.sync_api import sync_playwright
from PIL import Image,ImageChops
src=Path(sys.argv[1]).resolve()/'monster-hero'
dest=Path(sys.argv[2]).resolve()
dest.mkdir(parents=True,exist_ok=True)
trial='--trial' in sys.argv
here=Path(__file__).resolve().parent
inputs={}
def digest(d):return hashlib.sha256(d).hexdigest()
def read(p):
    path=(src/p).resolve()
    assert path.is_relative_to(src)
    d=path.read_bytes()
    inputs[p]=digest(d)
    return d
def part(f):return read('src/parts/'+f+'.jsx').decode()
def between(text,a,b):
    i=text.index(a)
    return text[i:text.index(b,i+len(a))]
def lines(text,a,b):return '\n'.join(text.splitlines()[a-1:b])
def line(text,a):return next(t for t in text.splitlines() if t.lstrip().startswith(a))
def compile_jsx(code):
    ts="""const ts=require('typescript'), out=ts.transpileModule(require('fs').readFileSync(0,'utf8'),{reportDiagnostics:true,compilerOptions:{jsx:ts.JsxEmit.React,target:ts.ScriptTarget.ES2020},fileName:'part.tsx'});if(out.diagnostics.length)throw Error(out.diagnostics[0].messageText);process.stdout.write(out.outputText);"""
    return sp.check_output(['node','-e',ts],input=code,text=True)
jsdata=[read('data/'+f+'.js').decode() for f in ('images/images-ally','ally-monsters','lineages')]
core=part('10-core')
ui=part('41-screen-ui')
place=part('41-place-ui')
assistant=part('21-assistant')
scene=between(read('data/assistants.js').decode(),'  monsterDex: {','  // ---- M/B管理・モンスター一覧')
types=part('32-tactics-units')
sound=part('14-audio')
tracks=part('13-bgm-and-rhythm-settings')
assert "management:'original_profile'" in tracks and 'tacticsHate: true' in part('17-release-changelog-login-missions')
track=line(tracks,"{ id:'original_profile'").strip().rstrip(',')
assert 'audio/bgm-profile.mp3' in track
audio=sp.check_output(['ffmpeg','-v','error','-i','pipe:0','-t','1','-ac','2','-ar','44100','-f','f32le','pipe:1'],input=read('audio/bgm-profile.mp3'))
assert len(audio)==44100*2*4
basecode='\n'.join([
    'const {useState,useRef,useEffect}=React;',
    between(core,'const MH_SMALL_ART_NOVEL=','const MH_SCREEN_TRAIL_KEY'),
    between(core,'const _ICON_PATHS =','const Heart=_icon'),"const ArrowLeft=_icon('ArrowLeft');",
    between(part('11-masu-progression'),'const UNKNOWN_LINEAGE =','// ==================== 総合力'),
    between(types,'const MONSTER_TYPES =','const TACTICS_HATE_EMPTY'),
    'const RELEASE_FLAGS={tacticsHate:true};',line(part('81-debug-trials'),'const monsterTypeProtoOn ='),
    line(ui,'const SCREEN_LIST_CLASS ='),line(ui,'const SCREEN_SHELL_CLASS ='),
    between(ui,'const ScreenHead =','const ScreenLead ='),lines(ui,347,797),
    between(place,'const PlaceHero =','const PlaceTile ='),
    between(place,'const MB_SCENE_SRC =','const ensurePlaceRoomCss ='),
    "document.head.appendChild(document.createElement('style')).textContent=PLACE_ROOM_CSS;",
    "const singleScene={"+scene+"};",
    """const assistantSceneById=id=>singleScene[id], useAssistantBond=()=>({assistantId:'mua',level:1}),
    useBubbleCollapse=()=>useState(false), useAssistantBubbleState=()=>({loaded:false}),
    assistantById=()=>({id:'mua',name:'みゅあ',accent:'#f472b6',image:'images/assistant/face/myua_normal.PNG'}),
    pickAssistantLine=id=>singleScene[id].lines[1],assistantSpeakText=s=>s,helpTopicById=()=>({});""",
    between(assistant,'const assistantFaceSrc =','// ヘルプ本文のブロック'),
    lines(assistant,295,296),lines(assistant,463,717),
    "const track="+track+";let bgmGain=null,bgmVolumePct=0,seVolumePct=0;",
    lines(sound,86,87),lines(sound,433,441),lines(sound,635,637),
])
files=['15-dye-and-art','20-market-notices-help','57-screen-monster-dex']
before=[part(f) for f in files]
with tempfile.TemporaryDirectory(dir=dest) as td:
    root=Path(td)/'monster-hero/src/parts'
    root.mkdir(parents=True)
    for f,d in zip(files,before):(root/(f+'.jsx')).write_text(d)
    sp.run(['git','init','-q'],cwd=td,check=True)
    for opt in [['--check','--whitespace=error'],[]]:
        sp.run(['git','apply',*opt,here/'list.patch'],cwd=td,check=True)
    after=[(root/(f+'.jsx')).read_text() for f in files]
    for code in after:compile_jsx(code)
def make(parts):
    art,icons,dex=parts
    return '(()=>{'+compile_jsx('\n'.join([
        line(art,'const isImageIconValue ='),
        between(art,'const cardIconNode =','  : icon;')+'  : icon;',
        between(art,'const MONSTER_ART_SCALE_MAX_W =','const monsterArtUrlNeedsContain ='),
        between(icons,'const dexIconArtScale =','const DexLineageChip ='),
        between(dex,'function MonsterTypeBadge','function MonsterDexDetailScreen'),
        """const scale=items=>{
          const table=items.length>=4&&typeof monsterArtIdsByPath==='function'?monsterArtIdsByPath():null;
          return items.map(m=>dexIconArtScale(m.iconUrl||m.imgUrl||'',false,table));
        };
        const checks=()=>{
          const urls=['','unknown?x','images/monsters/mocchi.png?a','images/monsters/mocchi.png?b',...Object.values({...UPCOMING_MONSTER_DRAFTS,...ALL_PLAYER_MONSTERS}).flatMap(m=>[m.iconUrl,m.imgUrl])];
          const map=typeof monsterArtIdsByPath==='function'?monsterArtIdsByPath():null;
          return urls.flatMap(url=>[monsterArtScaleBySrc(url),monsterArtScaleBySrc(url,map)]);
        };
        """
    ]))+'\nreturn {view:MonsterDexScreen,scale,checks,memo:dexListScrollMemo};})()'
driver=(here/'run.js').read_text()
script=compile_jsx(basecode)+'\nconst versions=['+make(before)+','+make(after)+'];\n'+driver
react=[read('vendor/'+f+'.production.min.js').decode() for f in ('react','react-dom')]
css=read('tailwind.css').decode()+'\n'+between(read('index.html').decode(),'<style>','</style>')[7:]
html='''<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'''+css+'''</style></head><body><div id="root"><div id="slot" data-mh-view-rotation="false" data-mh-portrait-layout="false" class="mh-app h-full w-full bg-slate-950 text-white overflow-hidden relative select-none font-sans" style="height:100%"></div></div></body></html>'''
cache={}
def serve(route):
    from urllib.parse import urlsplit,unquote
    url=urlsplit(route.request.url)
    assert url.netloc=='dex.test',url
    path=unquote(url.path.lstrip('/'))
    if not path:return route.fulfill(content_type='text/html;charset=utf-8',body=html)
    if path=='profile.raw':return route.fulfill(content_type='application/octet-stream',body=audio)
    if path not in cache:
        if not path.startswith('images/') or not (src/path).is_file():raise ValueError(path)
        cache[path]=read(path)
    route.fulfill(content_type=mimetypes.guess_type(path)[0],body=cache[path],headers={'Cache-Control':'public,max-age=86400'})
def shot(page,k,pos,w,h):
    info=page.evaluate('showDex', [k,pos])
    assert info['n']>0 and info['images']==info['n'] and not info['missing'],info
    image=Image.open(io.BytesIO(page.screenshot())).convert('RGB')
    assert image.size==(w*3,h*3)
    sig=digest(image.tobytes())
    name=f'{w}-{pos}-{k}.webp'
    image.save(dest/name,lossless=True,method=0)
    assert digest(Image.open(dest/name).convert('RGB').tobytes())==sig
    return info,sig,image
def run(browser,p,w,h):
    dev=p.devices['iPhone 13'].copy()
    dev.update(viewport={'width':w,'height':h},screen={'width':w,'height':h},device_scale_factor=3)
    page=browser.new_page(**dev)
    page.route('**/*',serve)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:print(m.type,m.text[:150]) if m.type=='error' else None)
    page.goto('https://dex.test/')
    for code in [*react,*jsdata,script]:
        page.add_script_tag(content=code)
        assert not errors,errors[:2]
    assert page.evaluate('[innerWidth,innerHeight,devicePixelRatio]')==[w,h,3]
    result={'size':[w,h,3],'shots':{},'stats':{}}
    result['data']=page.evaluate('checkDex()')
    print(result['data'],flush=True)
    for pos in ['top','middle','last','filter','back']:
        first,s0,a=shot(page,0,pos,w,h)
        last,s1,b=shot(page,1,pos,w,h)
        assert first==last and s0==s1 and ImageChops.difference(a,b).getbbox() is None,(w,pos,first,last)
        result['shots'][pos]={'summary':first,'before':s0,'after':s1,'changed_pixels':0}
        print(w,pos,first['n'],s0[:10],s1[:10],flush=True)
    sounds=[page.evaluate('checkSound',k) for k in [0,1]]
    assert sounds[0]==sounds[1] and sounds[0][0]['peak']==0 and sounds[0][-1]['rms']>0
    result['audio']=sounds
    print('音量一致',sounds[0][-1],flush=True)
    import fcntl
    with open(dest/'measure.lock','a') if not os.getenv('DEX_LOCK') else open(os.environ['DEX_LOCK'],'a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX)
        for name,n in [('icons',24),('render',8)]:
            batches=[]
            for rep in range(-2,2 if trial else 16):
                row=[None,None]
                for k in ([0,1] if rep%2==0 else [1,0]):
                    row[k]=page.evaluate('benchmark',[k,name,n])
                if rep>=0:batches.append(row)
            a,b=[statistics.median(xs)/n for xs in zip(*batches)]
            result['stats'][name]={'times':n,'batches_ms':batches,'median_ms':[a,b],'shorter':sum(y<x for x,y in batches),'reduced_pct':100*(1-b/a)}
            print(w,name,a,b,100*(1-b/a),result['stats'][name]['shorter'],flush=True)
    assert not errors,errors
    page.context.close()
    return result
with sync_playwright() as p:
    browser=p.webkit.launch(headless=True,executable_path=os.getenv('WEBKIT_BIN'))
    results={'webkit':browser.version,'playwright':version('playwright'),'tests':[],'inputs':inputs}
    for w,h in ([(390,844)] if trial else [(390,844),(844,390),(320,568)]):
        results['tests'].append(run(browser,p,w,h))
        (dest/'result.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n')
    browser.close()
