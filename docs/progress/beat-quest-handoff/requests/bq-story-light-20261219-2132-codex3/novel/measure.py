"""verify.py と同じ引数。分岐の集計だけを測る。画面は verify.py で別に照合する。"""
from verify import *
# 実際の台本と、JSX の手前までで完結する集計を読み出す。組み立ての時間は測定に入れない。
def method(k,count):
 s='\n'.join([part('79-xmas-novel-engine'),part('79-xmas-novel-script'),(after[e] if k else part(e)).split('const XmasNovelEndShelf =')[0]])
 if count:
  for name in ('xmasNovelFindRow','xmasNovelResolveScene','xmasNovelEndingAheadPass'):
   pattern='const '+name+' = '
   start=s.index('=> {',s.index(pattern))+4
   s=s[:start]+'m.'+name+'++;'+s[start:]
 return """(()=>{let m;"""+s+"""
 return ()=>{
   m={xmasNovelFindRow:0,xmasNovelResolveScene:0,xmasNovelEndingAheadPass:0};
   xmasNovelEndsSplitCache=null;
   const t=performance.now();
   const result=xmasNovelEndsSplitOf(XMAS_NOVEL_SCRIPT);
   const ms=performance.now()-t;
   return {ms,m,result};
 };
 })()"""
def direct(w,h):
 opts=p.devices['iPhone 13'].copy()
 opts.update(screen={'width':w,'height':h},viewport={'width':w,'height':h},device_scale_factor=3)
 page=b.new_page(**opts)
 page.route('**/*',lambda r:r.abort())
 page.set_content('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div></div>')
 assert page.evaluate('[innerWidth,innerHeight,devicePixelRatio]')==[w,h,3]
 for count in [True,False]:
  name='count' if count else 'speed'
  page.add_script_tag(content='window.'+name+'=['+',\n'.join(method(k,count) for k in (0,1))+'];')
 counts=page.evaluate('count.map(f=>f())')
 assert counts[0]['result']==counts[1]['result']
 result=counts[0]['result']
 assert len(result['groups'])>0
 pairs=page.evaluate("""()=>{let out=[];
 for(let i=-2;i<12;i++){
   const order=i%2?[1,0]:[0,1];
   const pair=[];
   for(const k of order) pair[k]=speed[k]().ms;
   if(i>=0)out.push(pair);
 }
 return out}""")
 page.context.close()
 a,b2=[statistics.median(s) for s in zip(*pairs)]
 return {'pairs_ms':pairs,'before_ms':a,'after_ms':b2,'shorter':sum(b<a for a,b in pairs),'percent':round(100*(1-b2/a),1),'calls':[c['m'] for c in counts],'result':sha(result),'keys':{k:len(v) for k,v in result.items()}}
with sync_playwright() as p:
 b=p.webkit.launch(headless=True,executable_path=os.getenv('WEBKIT_BIN'))
 report={'webkit':b.version,'sizes':{}}
 for w,h in [(390,844),(844,390),(320,568)]:
  result=direct(w,h)
  print(w,result,flush=True)
  report['sizes'][w]=result
  (dest/'timings.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 b.close()
