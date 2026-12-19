"""画面左上の場所名が消えてから比較する。verify.py と同じ引数。"""
import verify as v
from verify import sync_playwright, os, json, dest
with sync_playwright() as p:
 v.p=p
 v.b=p.webkit.launch(headless=True,executable_path=os.getenv('WEBKIT_BIN'))
 report={'webkit':v.b.version,'sizes':{}}
 for w,h in [(844,390),(390,844),(320,568)]:
  for k in [0,1]:
   page,errors=v.page_init(w,h,k)
   page.evaluate('test.render()')
   v.ready(page,errors,'[data-xmas-novel-title]')
   page.evaluate('test.click("continue")')
   v.ready(page,errors,'.mh-nv-text:not([data-typing])')
   page.wait_for_selector('[data-xmas-novel-switch]',state='detached')
   v.snap(page,errors,'.mh-nv-text:not([data-typing])',f'{w}-{k}-continue.png')
   page.context.close()
  report['sizes'][w]=v.compare(w,'continue')
  (dest/'read.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 v.b.close()
 assert all(x['pixels']==0 for x in report['sizes'].values())
