"""Real mhCloudRestore -> real mhApplyBackupRestore. Synthetic Google/session + backup destination; two Chromium pages, same isolated origin. No account/network."""
import sys, subprocess, json, pathlib, os, tempfile
from playwright.sync_api import sync_playwright
base=pathlib.Path(__file__).resolve().parent
before=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else base/'before.jsx'
after=pathlib.Path(sys.argv[2]) if len(sys.argv)>2 else base/'after.jsx'
backup=pathlib.Path(sys.argv[3]) if len(sys.argv)>3 else base/'mhsave-backup.js'
def engine(s):
 def cut(a,b): return s[s.index(a):s.index(b,s.index(a)+1)]
 start='const BQ_QUICK_RESTORE_PREFLIGHT =' if 'const BQ_QUICK_RESTORE_PREFLIGHT =' in s else 'async function mhCloudRestore'
 return cut('const CLOUD_BACKUP_STATE_KEY', '// ---- 通信')+cut('const cloudPutLocalTo =','// いま預ける')+cut(start,'// 食い違いで「この端末」')+"""
 const cloudLsGet=k=>localStorage.getItem(k), cloudLsSet=(k,v)=>localStorage.setItem(k,v), cloudParse=v=>JSON.parse(v);
 const cloudReadSession=()=>{let uid=localStorage.getItem('mh_cloud_lab_uid');return uid?{user_id:uid}:null;};
 const mhCloudGetSession=async()=>cloudReadSession();
 let fixture;
 window.prepare=async()=>{fixture=await cloudEncode({mh_diamonds:'900',mh_xp:'80',mh_assistant_partner_v1:'{}'});};
 const mhCloudReadSlots=async()=>({latest:{rev:2,hash:fixture.hash,object_path:'fixture/2'}});
 const cloudDownloadObject=async()=>{await window.barrier('download');return fixture.bytes;};
 const cloudNewObjectPath=()=> 'fixture/backup', cloudUploadObject=async()=>true, cloudDeleteObjects=async()=>{};
 const cloudPut=async()=>{await window.barrier('backup');return {ok:true,rev:1};};
 const cloudIdbPut=async()=>{await window.barrier('idb');return true;};
 const cloudPrune=()=>{};
 window.testRestore=mhCloudRestore;
 """
uid='a'*8+'-'+'a'*4+'-'+'a'*4+'-'+'a'*4+'-'+'a'*12
cases=[('stable','none','none'),('change at download','download','gold'),('change while backup','backup','gold'),('change after backup','idb','gold'),('new key','idb','add'),('deleted key','idb','del'),('extra tool data','idb','extra'),('switched user','download','uid'),('logout','idb','logout'),('cloud private meta','idb','meta'),('other app','idb','other'),('empty to populated','download','emptyAdd'),('quota after first key','none','quota'),('write after check','none','post')]
out=[]
with sync_playwright() as api:
 br=api.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for variant in ['main','candidate-off','candidate-on']:
  src=(before if variant=='main' else after).read_text()
  if variant=='candidate-on': src=src.replace('const BQ_QUICK_RESTORE_PREFLIGHT = false','const BQ_QUICK_RESTORE_PREFLIGHT = true')
  for label,stage,act in cases:
   c=br.new_context(service_workers='block')
   c.route('**/*',lambda route: route.fulfill(body='<!doctype html><html></html>',content_type='text/html') if route.request.url=='http://127.0.0.1:41819/' else route.abort())
   p=c.new_page(); other=c.new_page()
   for pg in [p,other]: pg.goto('http://127.0.0.1:41819/')
   p.add_script_tag(content=backup.read_text())
   p.evaluate("""uid=>{localStorage.setItem('mh_cloud_lab_uid',uid);localStorage.setItem('mh_diamonds','100');localStorage.setItem('mh_xp','5');}""",uid)
   if act=='emptyAdd': other.evaluate("()=>{localStorage.removeItem('mh_diamonds');localStorage.removeItem('mh_xp');}")
   def barrier(place):
    if place!=stage: return
    js={'gold':"localStorage.setItem('mh_diamonds','125')",'add':"localStorage.setItem('mh_synthetic_bonus','1')",'del':"localStorage.removeItem('mh_xp')",'extra':"localStorage.setItem('lmf_hiden_v1','7')",'uid':"localStorage.setItem('mh_cloud_lab_uid','bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')",'logout':"localStorage.removeItem('mh_cloud_lab_uid')",'meta':"localStorage.setItem('mh_cloud_lab_meta','2')",'other':"localStorage.setItem('other_app','a')",'emptyAdd':"localStorage.setItem('mh_diamonds','125')"}
    if act in js: other.evaluate(js[act])
   p.expose_function('barrier',barrier);p.add_script_tag(content=engine(src));p.evaluate('()=>window.prepare()')
   if act=='quota': p.evaluate("""()=>{const f=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='mh_xp')throw new DOMException('fixture','QuotaExceededError');return f.call(this,k,v)};}""")
   result=p.evaluate('()=>window.testRestore()')
   if act=='post': other.evaluate("localStorage.setItem('mh_diamonds','125')")
   row=p.evaluate("""()=>({coins:localStorage.getItem('mh_diamonds'),xp:localStorage.getItem('mh_xp'),done:!!localStorage.getItem('mh_cloud_restore_done_v1')})""")
   reject=variant=='candidate-on' and act in ['gold','add','del','extra','uid','logout','emptyAdd']
   if reject:
    assert result=={'ok':False,'reason':'restore_local_changed'} and not row['done'] and row['coins'] in ('100','125'),(variant,label,result,row)
   elif act=='quota':
    assert result=={'ok':False,'reason':'apply_failed'} and row=={'coins':'900','xp':'5','done':False},(variant,label,result,row)
   else:
    assert result.get('ok')==True and row['done'] and row['coins']==('125' if act=='post' else '900'),(variant,label,result,row)
   out.append(dict(variant=variant,case=label,result='paid-never' if False else result.get('reason','restored'),**row))
   c.close()
 version=br.version; br.close()
print(json.dumps({'chromium':version,'isolatedRuns':len(out),'results':out},ensure_ascii=False,indent=2))

