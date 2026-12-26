const R='/home/user/monhero',S='/tmp/claude-0/s/647361656645/scratchpad';
const {passTitle}=require(R+'/tools/boot/pass-boot');const fs=require('fs'),path=require('path'),http=require('http');
const {chromium}=require('playwright');const {eventStorySeed,quietBootSeed,updateNoticeSeed}=require(R+'/tools/boot/quiet-boot-seed');
const {SUC}=require(R+'/tools/success/load').load();
const ver=process.argv[2];const sizes=(process.argv[3]||'390x844,320x568').split(',').map(x=>x.split('x').map(Number));const scenes=(process.argv[4]||'est,save,over').split(',');
const M={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.m4a':'audio/mp4','.woff2':'font/woff2'};
const srv=http.createServer((q,r)=>{const rel=decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/,'');let f=path.join(R,rel);if(ver==='before'&&fs.existsSync(path.join(S,'before',rel))&&!fs.statSync(path.join(S,'before',rel)).isDirectory())f=path.join(S,'before',rel);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':M[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
const st=Object.fromEntries(SUC.KEYS.map(k=>[k,300]));st.pow=800;
const techs=SUC.techsOf('Golem').slice(0,4).map(t=>t.id);
const box={v:1,cap:100,mons:[{id:'g1',species:'Golem',nick:'ゴーレム',st,loy:60,pop:40,lv:30,rank:'B',score:8000,raised:true,assists:[],techs,mast:techs.map(()=>30),gen:1,endAt:1}],memory:[]};
let s=SUC.newRun({id:'rq',species:'Mocchi',aid:'mua',team:[],aidBondLv:3,rankBeta3:true,rankBeta4:true,assistFit:true,uketsugu3:true,hpAssist3:true,aidSkill3:true,aidSkill2:true,muaHalf:true});
const mkRun=(o)=>({v:1,id:'rq',s,scn:'hero',nick:'モッチー',colors:[],from:{base:'Mocchi'},items:[],used:0,phase:'main',out:null,log:[],startAt:Date.now()-1e6,rev:3,ki:{p:0,fame:0,power:1},...o});
const N4={rankBeta3:true,rankBeta4:true,assistFit:true,uketsugu3:true,hpAssist3:true,aidSkill3:true,aidSkill2:true};
const T6=['Golem','Suezo','Tiger','Pixie','Undine','Kyubi'].map((species,i)=>({kind:'raised',species,stats:Object.fromEntries(SUC.KEYS.map((k,j)=>[k,400+((i+j)%6)*60])),lv:20,loy:60,pop:40,techs:[],assists:[{id:'tagpow',n:15}]}));
const mk=(o,x)=>({...SUC.newRun({id:'rq',species:'Mocchi',aid:'mua',team:[],aidBondLv:3,...N4,...o}),...x});
const EXTRA={story:()=>({s:mk({species:'Suezo'},{turn:3}),phase:'story',out:{ep:1}}),
 cup:()=>({s:mk({rivals:[{id:'rv1',kind:'aid',breeder:'きき',name:'もっさまん',species:'Mocchi'}]},{turn:14,debutWon:true})}),
 day:()=>{const x=mk({aid:'sorashido',team:T6},{turn:14,debutWon:true,hp:20,bond:[90,90,90,90,90,90]});x.a2={...x.a2,c:'bab',w:[{t:14,k:'pow',m:[0,1]}]};return{s:x}},
 bet:()=>{const x=mk({aid:'kyuko',team:T6},{turn:14,debutWon:true,hp:20});x.a2={...x.a2,c:'bbb',p:'junior',l:{t:14,b:14,k:'pow'}};return{s:x}},
 past:()=>{const x=mk({aid:'kyuko',team:T6},{turn:15,debutWon:true});x.a2={...x.a2,c:'bbb',p:'junior',l:{t:14,b:14,k:'pow'}};return{s:x}},
 atsu:()=>{const x=mk({aid:'atsu',team:T6,atsuArrange3:true},{turn:14,debutWon:true});x.trainXp={...x.trainXp,'train:pow':2};return{s:x}}};
const wait=(ms)=>new Promise(r=>setTimeout(r,ms));
(async()=>{await new Promise(r=>srv.listen(0,r));const port=srv.address().port;
const b=await chromium.launch();
await Promise.all(sizes.flatMap(([w,h])=>scenes.map(async sc=>{const tag=`${ver}-${sc}-${w}`;const log=(...a)=>console.log(tag,...a);
 const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,hasTouch:true,serviceWorkers:'block'});const p=await c.newPage();p.setDefaultTimeout(25000);
 p.on('pageerror',e=>log('ERR',String(e).slice(0,200)));
 const shot=async n=>{await p.screenshot({path:`${S}/shots/${tag}-${n}.png`})};
 try{
 const data={mh_monsuc_beta_v1:{v:1,seen:Object.fromEntries('open,firstend,retire,match,rank,meal,cup,shugyo,train,event,awake,result,turn,rest'.split(',').map(k=>[k,1]))},mh_monsuc_box_v1:box,mh_monsuc_meta_v1:{v:1,runs:3,retired:1,items:{},seen:{},team:[{box:'g1'},null,null,null,null,null]}};
 if(sc==='save'||sc==='leave')data.mh_monsuc_run_v1=mkRun({});
 if(EXTRA[sc])data.mh_monsuc_run_v1=mkRun(EXTRA[sc]());
 if(sc==='over')data.mh_monsuc_run_v1=mkRun({s:{...s,over:'gameover',debutLoss:3,turn:8},phase:'over'});
 await p.addInitScript(({data})=>{const set=(k,v)=>{if(localStorage.getItem(k)===null)localStorage.setItem(k,JSON.stringify(v))};set('mh_breeder_name','検査ブリーダー');set('mh_breeder_icon','🐣');['mh_onboarded','mh_tutorial_seen_v1','mh_battle_tutorial_seen_v1','mh_battle_tutorial_guide_shown_v1','mh_inherited_unique_level_compensation_v1'].forEach(k=>set(k,true));set('mh_inherited_unique_level_compensation_pending_v1',false);set('mh_unlocked_monsters',['Mocchi','Suezo','Golem','Tiger','Pixie','Undine','Kyubi','Hare']);for(const k in data)set(k,data[k]);window.__mhSupabaseStubbed=true;
  const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(window.__full)throw new DOMException('full','QuotaExceededError');return o.call(this,k,v)}},{data});
 for(const x of [quietBootSeed(),updateNoticeSeed(),eventStorySeed()])await p.addInitScript(x);
 await p.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
 await p.goto(`http://localhost:${port}/monster-hero/index.html`,{waitUntil:'domcontentloaded'});
 await p.getByRole('button',{name:'TAP TO START'}).click({timeout:90000});await passTitle(p,{timeout:30000});
 await p.locator('[data-home-monhero-success]').waitFor({state:'attached',timeout:30000});await wait(800);
 await p.locator('[data-home-monhero-success]').dispatchEvent('click');await p.waitForSelector('.msx[data-msx-view="home"]');await wait(1500);
 const txt=()=>p.evaluate(()=>document.querySelector('.msx')?.innerText.replace(/\s+/g,' ').slice(0,300));
 const talk=async()=>{for(let i=0;i<25;i++){const n=await p.evaluate(()=>{const e=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&/^(スキップ|SKIP|閉じる|とばす)/.test((b.innerText||'').trim())&&b.closest('[class*="beta"],[data-msx-beta-talk],[class*="msx-bt"]'));if(e){e.click();return 1}return 0});if(!n)break;await wait(300)}};
 await talk();
 if(sc==='est'){await p.locator('[data-msx-home-new]').dispatchEvent('click');await wait(700);
  for(let i=0;i<12;i++){if(await p.locator('[data-msx-s6-add]').count())break;const r=await p.evaluate(()=>{const g=document.querySelector('.msx .v-ft button.go:not([disabled])')||[...document.querySelectorAll('.msx button')].find(b=>/次へ|決定|この/.test(b.innerText)&&!b.disabled);if(g){g.click();return g.innerText}return null});if(!r){log('stuck',await txt());break}await wait(500);if(i===1)await shot('team')}
  await p.locator('[data-msx-s6-add] summary').dispatchEvent('click');await p.evaluate(()=>{document.querySelector('[data-msx-s6-add] details').open=true;document.querySelector('[data-msx-s6-add]').scrollIntoView({block:'center'})});await wait(500);await shot('s6');
  log(await p.evaluate(()=>document.querySelector('[data-msx-s6-add]').innerText.replace(/\s+/g,' ')+' | '+(document.querySelector('[data-msx-start-cap]')||{}).innerText));
 }
 const D=()=>p.evaluate(()=>{const r=JSON.parse(localStorage.getItem('mh_monsuc_run_v1'));return r?{turn:r.s.turn,phase:r.phase,rev:r.rev,hp:r.s.hp}:null});
 if(sc!=='est'){await p.locator('[data-msx-home-cont]').dispatchEvent('click');await wait(sc==='over'?5000:1500);await talk();}
 if(sc==='save'){log('開始',await D());
  const rest=()=>p.evaluate(()=>{const e=[...document.querySelectorAll('.msx button')].find(b=>/^(🛌\s*)?休む/.test(b.innerText.trim())&&b.offsetParent);if(e)e.click();return !!e});
  if(!await rest())log('休むなし',await txt());await wait(700);await p.evaluate(()=>{window.__full=true});
  await p.evaluate(()=>{const g=document.querySelector('[data-msx-care-go]');if(g)g.click()});await wait(1300);await shot('fail');log('失敗直後',await D(),'窓',await p.locator('[data-msx-save-ng]').count(),'全体の知らせ',await p.locator('[data-storage-trouble]').count());
  if(await p.locator('[data-msx-save-ng]').count()){await p.locator('[data-msx-save-again]').click();await wait(600);await shot('again');log('満杯のまま押し直し',await D(),'窓',await p.locator('[data-msx-save-ng]').count());
   await p.evaluate(()=>{window.__full=false});await p.locator('[data-msx-save-again]').click();await wait(900);await shot('ok');log('空き後',await D(),'窓',await p.locator('[data-msx-save-ng]').count(),'知らせ',await p.locator('[data-storage-trouble]').count());
  }}
 const clk=(re)=>p.evaluate((r)=>{const e=[...document.querySelectorAll('.msx button')].find(b=>new RegExp(r).test((b.innerText||'').replace(/\s+/g,' ').trim())&&b.offsetParent&&!b.disabled);if(e)e.click();return e?e.innerText.replace(/\s+/g,' ').slice(0,40):null},re);
 if(EXTRA[sc]){await talk();
  if(sc==='story'){const o=p.locator('.v-opts .v-opt');await wait(500);await shot('a');log('選択肢',await o.count());await o.last().dispatchEvent('click');await wait(1800);await shot('b');log(await p.evaluate(()=>{const t=document.querySelector('.v-talk'),b=t.getBoundingClientRect(),sc=t.closest('.v-scene').getBoundingClientRect(),bd=document.querySelector('.v-body'),f=document.querySelector('.v-ft')?.getBoundingClientRect();return{台詞:t.innerText.slice(0,40),台詞の箱:[b.top|0,b.bottom|0],場面:[sc.top|0,sc.bottom|0],送れる:bd.scrollHeight-bd.clientHeight,ボタン:f&&[f.top|0,f.bottom|0]}}));await p.evaluate(()=>{const b=document.querySelector('.v-body');b.scrollTop=9999});await wait(300);await shot('c');}
  else if(sc==='cup'){log(await clk('^(🏆 ?)?大会'));await wait(900);log(await p.evaluate(()=>{const e=[...document.querySelectorAll('.msx button,.msx [role=button]')].find(x=>/ダービー/.test(x.innerText));if(e)e.click();return !!e}));await wait(900);await shot('a');log(await p.evaluate(()=>[...document.querySelectorAll('.v-cupwin .pz button')].map(b=>{const t=b.querySelector('small'),r=document.createRange();r.selectNodeContents(t);const a=r.getBoundingClientRect(),c=b.getBoundingClientRect();return t.innerText.replace(/\s+/g,' ')+(a.left<c.left-.5||a.right>c.right+.5?'【はみ出し'+Math.round(Math.max(c.left-a.left,a.right-c.right))+'】':'')}).join(' / ')))}
  else{log(await p.evaluate(()=>(document.querySelector('.v-b3')||{}).innerText?.replace(/\s+/g,' ')));if(sc==='past'){await shot('a')}else{log(await clk('^(💪 ?)?トレーニング'));await wait(900);await p.evaluate(()=>{[...document.querySelectorAll('.v-tr')].find(b=>/ちから/.test(b.innerText)).click()});await wait(700);await shot('a');log(await p.evaluate(()=>[document.querySelector('[data-msx-train-fail]')?.innerText,document.querySelector('.v-lvx')?.innerText,[...document.querySelectorAll('.v-ga em')].map(x=>x.innerText).join(),[...document.querySelectorAll('.v-cm.tag small')].map(x=>x.innerText).join()].join(' | ')))}}}
 if(sc==='leave'){log('開始',await D());await p.evaluate(()=>{const e=[...document.querySelectorAll('.msx button')].find(b=>/^(🛌\s*)?休む/.test(b.innerText.trim())&&b.offsetParent);e.click()});await wait(700);await p.evaluate(()=>{window.__full=true;document.querySelector('[data-msx-care-go]').click()});await wait(1200);
  await p.locator('[data-msx-save-leave]').click();await wait(1200);log('中断 → ',await p.evaluate(()=>document.querySelector('.msx')?.dataset.msxView),'窓',await p.locator('[data-msx-save-ng]').count(),await D());
  await p.evaluate(()=>{window.__full=false});await p.reload({waitUntil:'domcontentloaded'});await p.getByRole('button',{name:'TAP TO START'}).click({timeout:90000});await passTitle(p,{timeout:30000});await wait(1500);await p.locator('[data-home-monhero-success]').dispatchEvent('click');await p.waitForSelector('.msx[data-msx-view="home"]');await wait(1500);await p.locator('[data-msx-home-cont]').dispatchEvent('click');await wait(1500);
  log('開き直して続きから → ',await p.evaluate(()=>document.querySelector('.msx')?.dataset.msxView),await D());}
 if(sc==='over'){await p.evaluate(()=>{window.__full=true});for(let i=0;i<20&&!(await p.locator('[data-msx-r3-again]').count());i++)await wait(300);await wait(1500);
  for(let i=1;i<=3;i++){if(!await p.locator('[data-msx-r3-again]').count())break;await p.locator('[data-msx-r3-again]').dispatchEvent('click');await wait(900);if(i===1)await shot('fail')}
  log('3回押した後',await p.evaluate(()=>document.querySelector('.msx')?.dataset.msxView),await D(),'案内',await p.locator('[data-msx-r3-over-ng]').count());
  if(await p.locator('[data-msx-r3-again]').count()){await p.evaluate(()=>{window.__full=false});await p.locator('[data-msx-r3-again]').dispatchEvent('click');await wait(1500);await shot('ok');log('空き後',await p.evaluate(()=>document.querySelector('.msx')?.dataset.msxView),await D())}}
 }catch(e){log('NG',String(e).slice(0,300));await shot('ng').catch(()=>{})}
 await c.close();})));
await b.close();srv.close()})();
