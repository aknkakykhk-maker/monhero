import verify as v
from verify import sync_playwright, os, json, dest
def sequence(w,h,k):
 page,errors=v.page_init(w,h,k)
 page.evaluate("""()=>{
   test.render();
 }""")
 v.ready(page,errors,'[data-xmas-novel-title]')
 page.wait_for_function("test.audio.filter(x=>x[0]==='setNovelVolume').length===2 && test.audio.some(x=>x[0]==='nvAmbient')")
 for attr,kind in [('endings','none'),('ending-back','stormIn'),('map-open','none'),('map-close','stormIn'),('volume-open',''),('volume-close',''),('continue','hall')]:
  page.evaluate('x=>test.click(x)',attr)
  if kind: page.wait_for_function("k=>test.audio.filter(x=>x[0]==='nvAmbient').at(-1)?.[1]===k",arg=kind)
 assert not errors,errors
 result=page.evaluate('test.audio')
 page.context.close()
 return result
with sync_playwright() as p:
 v.p=p
 v.b=p.webkit.launch(headless=True,executable_path=os.getenv('WEBKIT_BIN'))
 report={'webkit':v.b.version,'sizes':{}}
 for w,h in [(390,844),(844,390),(320,568)]:
  results=[sequence(w,h,k) for k in (0,1)]
  same=results[0]==results[1]
  print(w,same,flush=True)
  report['sizes'][w]={'calls':results,'match':same}
  (dest/'audio.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 v.b.close()
 assert all(x['match'] for x in report['sizes'].values())
