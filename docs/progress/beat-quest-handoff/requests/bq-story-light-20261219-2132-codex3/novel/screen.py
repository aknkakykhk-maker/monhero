"""verify.py と同じ引数。表紙から綴じた結末を開く処理と、本文からログを開いて戻る処理を測る。"""
import verify as v
from verify import Path, dest, sync_playwright, os, json, statistics
def run(w,h):
 count=8
 order=[0,1,1,0]
 samples=[{'shelf':[],'log':[]} for _ in range(2)]
 for k in order:
  page,errors=v.page_init(w,h,k)
  page.evaluate('test.render()')
  v.ready(page,errors,'[data-xmas-novel-title]')
  data=page.evaluate("""n=>{
   const run=(f)=>{
     let t=[];
     for(let i=-1;i<n;i++) {
       const ms=f();
       if(i>=0)t.push(ms);
     }
     return t;
   };
   const shelf=run(()=>{
     xmasNovelEndsSplitCache=null;
     const t=performance.now();
     test.click('endings');
     if(!document.querySelector('[data-xmas-novel-ending-list]').offsetHeight)throw Error();
     const ms=performance.now()-t;
     test.click('ending-back');
     if(!document.querySelector('[data-xmas-novel-title]').offsetHeight)throw Error();
     return ms;
   });
   test.click('continue');
   return shelf;
  }""",count//2)
  samples[k]['shelf'].extend(data)
  v.ready(page,errors,'.mh-nv-text:not([data-typing])')
  logs=page.evaluate("""n=>{
   const t=[];
   for(let i=-1;i<n;i++) {
     const start=performance.now();
     for(let j=0;j<10;j++){
       test.click('log');
       if(!document.querySelector('[data-xmas-novel-sheet="log"]').offsetHeight)throw Error();
       test.click('sheet="log"');
       if(document.querySelector('[data-xmas-novel-sheet="log"]'))throw Error();
       if(!document.querySelector('[data-xmas-novel-text]').offsetHeight)throw Error();
     }
     if(i>=0)t.push((performance.now()-start)/10);
   }
   return t;
  }""",count//2)
  samples[k]['log'].extend(logs)
  assert not errors,errors
  page.context.close()
 out={}
 for key in ['shelf','log']:
  values=[x[key] for x in samples]
  m=[statistics.median(row) for row in values]
  out[key]={'samples_ms':values,'medians_ms':m,'percent':round((1-m[1]/m[0])*100,1)}
 return out
with sync_playwright() as p:
 v.p=p
 v.b=p.webkit.launch(headless=True,executable_path=os.getenv('WEBKIT_BIN'))
 report={'webkit':v.b.version,'sizes':{}}
 for w,h in [(390,844),(844,390),(320,568)]:
  report['sizes'][w]=run(w,h)
  print(w,report['sizes'][w],flush=True)
  (dest/'screen.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 v.b.close()
