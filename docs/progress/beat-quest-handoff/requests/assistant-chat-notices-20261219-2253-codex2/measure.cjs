'use strict';
// Run in the root directory of the source checkout. All variant edits happen in memory.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const apply=require('./variants.cjs'), root=process.cwd();
const [variant='base',width='390']=process.argv.slice(2);
assert(['base','trial'].includes(variant)&&['390','844','320'].includes(width));
const viewport={width:+width,height:width==='320'?568:1234-width};
const out={variant,viewport,phases:{},errors:0},missing=new Set();
function install(){
 Audio_.setBgmVolume(37);Audio_.setSeVolume(63);void Audio_.setEnabled(true);
 const assistant=ASSISTANTS.find(x=>x.id==='mua');
 const active=availableUpdateNotices();
 const ns=planUpdateNoticesForLogin(active,[]).queue;
 const pic=active.find(n=>n.image && assistantNoticePagesFor(n,'mua').length>1) || active.find(n=>n.image) || ns[0];
 const calls=[];
 const noop=(...args)=>calls.push(args.filter(x=>typeof x==='string'));
 const props={activeAssistant:assistant,breederName:'テスト',assistantBondLevelNow:1,assistantCallStyle:null,
  selectedAssistantId:'mua',updateGuidePage:0,openUpdateGuideDetail:noop,dismissUpdateGuideAll:noop,
  finishUpdateGuide:noop,setUpdateGuidePage:n=>calls.push(n)};
 const mount=(c,p)=>_root.render(React.createElement('div',{className:'mh-app',style:{display:'flex',flexDirection:'column',height:'100%',width:'100%',minHeight:0}},React.createElement(c,p)));
 return {
  ids:[ns.map(n=>n.id),pic?.id,!!pic?.image,active.length],calls,
  audio(){const {enabled,bgmVolumePct,seVolumePct}=Audio_.diagnose();return {enabled,bgmVolumePct,seVolumePct,key:Audio_.currentBgmKey(),levels:Audio_.novelOutLevels()}},
  show(mode){
   if(mode==='chat')mount(AssistantChatWindow,{assistant,playerName:'テスト',callName:'テスト',bondLevel:1,bondTitle:'',onExchange:noop,onClose:noop});
   else if(mode==='bundle')mount(HomeUpdateGuideOverlay,{...props,updateGuideQueue:ns,updateGuideDetail:false});
   else if(mode==='detail')mount(HomeUpdateGuideOverlay,{...props,updateGuideQueue:[pic],updateGuideDetail:true});
   else _root.render(null);
  }
 };
}
function instrument(text){
 if(variant==='trial')text=apply(apply(text,'chat'),'notice');
 function replace(a,b){assert.equal(text.split(a).length,2,a);text=text.replace(a,()=>b)}
 for(const [key,fn] of [['notes','assistantChatNoteKinds'],['monsters','assistantChatMonsterIds']]){
  const head=text.match(new RegExp('const '+fn+' = [^\\n]+=> [{]'))[0];replace(head,head+' window.cm.'+key+'++;');
 }
 const list='Object.values(ALL_PLAYER_MONSTERS).filter(m => m && !m.debugOnly && m.name && (m.imgUrl || m.faceIconUrl)).sort((a, b) => b.name.length - a.name.length)';
 replace(list,'(window.cm.sorts++, '+list+')');
 const speak='const assistantSpeakText = (text, name, level, callStyleId, assistantId) => ';
 replace(speak,speak+'void window.cm.names++ || ');
 replace("_root.render(React.createElement(MhErrorBoundary, {\n  screen: 'root'\n}, React.createElement(MonsterHeroGame)));","window.probe = ("+install.toString()+")();");
 return text;
}
function meter(mode){
 return new Promise((resolve,reject)=>requestAnimationFrame(()=>{
  const frames=[],start=performance.now();
  let first=null,ready=null,prev=start;
  const len=s=>document.querySelectorAll(s).length;
  const sel={chat:'[data-assistant-chat-msg]',bundle:'[data-update-guide-bundle-item]',detail:'[data-home-update-guide]'}[mode];
  window.cm={sorts:0,notes:0,monsters:0,names:0};
  function tick(){
   const t=performance.now();
   frames.push(t-prev);prev=t;
   if(first===null && len(sel)===(mode==='chat'?60:mode==='bundle'?probe.ids[0].length:1))first=Math.round(t-start);
   const imgs=[...document.querySelectorAll('#root img')];
   if(first!==null&&ready===null&&imgs.every(i=>i.complete&&i.naturalWidth))ready=Math.round(t-start);
   if(t-start<1000){requestAnimationFrame(tick);return}
   frames.sort((a,b)=>a-b);
   resolve({first,ready,frames:{n:frames.length,p95:+frames[Math.ceil(frames.length*.95)-1].toFixed(2),max:+frames.at(-1).toFixed(2),over34:frames.filter(x=>x>34).length},
    calls:{...cm},items:len(sel),monsters:len('[data-assistant-chat-monster]'),notes:len('[data-assistant-chat-notes]'),audio:probe.audio(),images:imgs.length,loaded:imgs.filter(i=>i.naturalWidth).length,visible:document.visibilityState==='visible'});
  }
  try{probe.show(mode);requestAnimationFrame(tick)}catch(e){reject(e)}
 }));
}
function mime(f){return ({js:'application/javascript',html:'text/html',json:'application/json',css:'text/css',mp3:'audio/mpeg',jpg:'image/jpeg',png:'image/png',webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2',mp4:'video/mp4'})[f.split('.').pop()]||'application/octet-stream'}
async function run(){
 const pw=require(require.resolve('playwright',{paths:[path.join(root,'tools'),root]}));
 const {createFakeSupabase}=require(path.resolve('tools/playbot/lib/fake-supabase.js'));
 const b=await pw.webkit.launch({executablePath:process.env.WK});
 try{
  out.version=b.version();
  const ctx=await b.newContext({...pw.devices['iPhone 13'],viewport,deviceScaleFactor:3,serviceWorkers:'block',locale:'ja-JP',timezoneId:'Asia/Tokyo'});
  const sb=createFakeSupabase();
  await ctx.routeWebSocket('**/*',ws=>ws.close());
  await ctx.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.protocol==='blob:')return r.continue();
   if(u.hostname.endsWith('.supabase.co'))return sb.handle(r);
   if(u.origin!=='https://sky.test')return r.abort();
   const file=decodeURIComponent(u.pathname).slice(1),f=path.resolve(file);
   if(!f.startsWith(root+'/monster-hero/')||!fs.statSync(f,{throwIfNoEntry:false})?.isFile()){
    console.error('missing',file);missing.add(file);return r.fulfill({status:404,body:''});
   }
   let body=fs.readFileSync(f);
   if(file.endsWith('/game-system.compiled.js'))body=Buffer.from(instrument(body.toString()));
   return r.fulfill({body,contentType:mime(f)});
  });
  await ctx.addInitScript(()=>{
   window.__mhSupabaseStubbed=true;window.cm={sorts:0,notes:0,monsters:0,names:0};
   const mua=[];
   for(let n=1;n<=30;n++)mua.push({role:'user',text:n%3?'今日もよろしく！':'モッチーのノーツって？'},
    {role:'assistant',text:n%3?(n%2?'一緒に頑張ろう！':'ライガーとピクシーも応援してるよ！'):'タップノーツとロングノーツだよ！',e:'happy'});
   localStorage.setItem('mh_assistant_chat_log_v1',JSON.stringify({mua}));
   localStorage.setItem('mh_masu_mons','[]');
   window.initial=localStorage.getItem('mh_assistant_chat_log_v1');
  });
  const p=await ctx.newPage(), wait=t=>p.waitForTimeout(t);
  p.on('pageerror',e=>{out.errors++;console.error(e.message.slice(0,200),e.stack?.slice(0,450))});
  await p.clock.setFixedTime(new Date('2026-12-19T22:35:00+09:00'));
  await p.goto('https://sky.test/monster-hero/index.html',{waitUntil:'load',timeout:90000});
  await p.waitForFunction(()=>window.probe,null,{timeout:4000});
  await wait(900);
  out.dimensions=await p.evaluate(()=>[innerWidth,innerHeight,devicePixelRatio]);
  out.ids=await p.evaluate(()=>probe.ids);out.before=await p.evaluate(()=>probe.audio());
  console.error(variant,out.dimensions,out.ids,out.before);
  for(const mode of ['chat','bundle','detail']){
   const s=await p.evaluate(meter,mode);out.phases[mode]=s;
   console.error(mode,s.first,s.ready,s.calls);
   await p.evaluate(()=>document.fonts.ready);
   await wait(150);
   const png=path.join(__dirname,mode+'-'+width+'-'+variant+'.png');
   await p.screenshot({path:png,animations:'disabled',scale:'device'});
   s.dom=require('node:crypto').createHash('sha256').update(await p.locator('#root').innerHTML()).digest('hex');
   s.actions=await p.evaluate(async mode=>{
    window.cm={sorts:0,notes:0,monsters:0,names:0};
    const frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const input=document.querySelector('[data-assistant-chat-input]');
    for(let i=0;i<4;i++){
      if(mode==='chat'){
       Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,'テスト中'.slice(0,i+1));
       input.dispatchEvent(new Event('input',{bubbles:true}));
      }else probe.show(mode);
      await frame();
    }
    const enabled=input?!document.querySelector('[data-assistant-chat-send]').disabled:null;
    const button=document.querySelector({'chat':'[data-assistant-chat-close]','bundle':'[data-update-guide-bundle-item] button','detail':'[data-home-update-guide] button'}[mode]);
    button?.click();
    await frame();
    return {calls:{...cm},typed:input?.value,enabled,events:probe.calls.splice(0),button:button?.innerText,
      historyUnchanged:initial===localStorage.getItem('mh_assistant_chat_log_v1'),audio:probe.audio()};
   },mode);
   console.error('actions',s.actions.calls,s.actions.typed,s.actions.events,s.actions.button);
   await p.evaluate(()=>probe.show('reset'));await wait(150);
  }
  out.missing=[...missing];
  fs.writeFileSync(path.join(__dirname,'stats-'+width+'-'+variant+'.json'),JSON.stringify(out,null,2)+'\n');
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
