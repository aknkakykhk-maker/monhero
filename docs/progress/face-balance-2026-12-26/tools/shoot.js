// 使い方: node shoot.js <出力の名> [場面,場面] [大きさ]   SHOT_REV=origin/main で前の版
const R='/home/user/monhero/',path=require('path'),fs=require('fs'),http=require('http');
const {SCENES}=require(R+'tools/browser/visual-scenes');const serveRev=require(R+'tools/browser/serve-rev');
const {openSession}=require(R+'tools/playbot/lib/session');const {prepareVeteran}=require(R+'tools/playbot/lib/seeds');
const {createFakeFriendsServer}=require(R+'tools/friends/fake-friends-server');const playwright=require('playwright');
const tag=process.argv[2],only=(process.argv[3]||'').split(',').filter(Boolean),szs=(process.argv[4]||'390x844,320x568,844x390').split(',');
const OUT=__dirname+'/shot/'+tag,ROOT=path.resolve(R),FR=serveRev.make(ROOT);
const PORT=9300+Math.floor(Math.random()*600);
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const det=(name,power)=>({v:6,name,bondXp:9000,levelCap:35,statPoints:{hp:3,atk:4,def:1,guts:2},power});
const MON=[['Mocchi','モッチー'],['Oboro','オボロゲソウ'],['Suezo','スエゾー'],['Golem','ゴーレム'],['Pixie','ピクシー'],['Tiger','ライガー'],['Ham','ハム'],['Zan','ザン']];
const BOND=MON.map(([id,n],i)=>({user_name:'モンヒロくん'+(i+1),individual_id:'m-'+i,monster_id:id,mon_name:n,bond_level:99-i*7,icon:null,detail:det(n,952000-i*61000),colors:[]}));
const scene=id=>SCENES.find(x=>x.id===id).go;
const js=(s,f,a)=>s.page.evaluate(f,a);
const click=async(s,sel,t)=>{const ok=await js(s,([sel,t])=>{const b=[...document.querySelectorAll(sel)].find(x=>!t||new RegExp(t).test((x.getAttribute('aria-label')||x.innerText||'').replace(/\s+/g,' ').trim()));if(b){b.scrollIntoView({block:'center'});b.click();}return !!b},[sel,t||'']);await s.wait(1300);return ok};
const rank=t=>async s=>{if(!await click(s,'button','^モンヒロバトル$'))return false;await click(s,'[data-battle-system="systemClassic"]');await s.dismissOverlays(10);const ok=await click(s,'button',t);await s.wait(3000);return ok};
const G={
 'shop-assist':scene('market-diamond-assist'),dex:scene('mb-dex'),'dex-tech':scene('mb-dex-tech'),
 'mb-detail':async s=>await scene('mb-base')(s)&&await click(s,'button,[role="button"]','オボロゲソウ')&&(await click(s,'button','詳細|くわしく'),true),
 'mb-assist':scene('mb-assist'),
 'assist-detail':async s=>{if(!await scene('mb-assist')(s))return false;return await click(s,'button,[role="button"]','(詳細|くわしく|情報)');},
 'rank-power':rank('総合力ランキング'),'rank-bond':rank('絆Lvランキング'),
 'profile-assistant':scene('profile-assistant'),
 friends:async s=>await scene('profile')(s)&&await click(s,'[data-profile-friends] button,button[data-profile-friends],[data-profile-friends]'),
 'friends-detail':async s=>await G.friends(s)&&await click(s,'[data-friend-row]'),
 'card-home':async s=>await scene('card-top')(s)&&(await js(s,()=>{const b=[...document.querySelectorAll('button')].find(x=>/中身を見る/.test(x.innerText));if(!b)return;let p=b.parentElement;while(p&&!p.querySelector('img'))p=p.parentElement;const t=[...p.querySelectorAll('button,[role="button"]')].find(x=>x!==b&&x.querySelector('img'))||p;t.click()}),await s.wait(500),await click(s,'button','にする$'),await click(s,'button','とばす'),await s.wait(1200),await click(s,'button','練習試合へ'),await s.wait(2500),await click(s,'button','飛ばす'),await s.wait(800),await js(s,()=>{const b=[...document.querySelectorAll('button')].filter(x=>/^飛ばす$/.test(x.innerText.trim())).pop();if(b)b.click()}),await s.wait(2500),await click(s,'button','(カードのトップへ|トップへ|閉じる|戻る|OK)'),await s.wait(1200),await s.page.screenshot({path:__dirname+'/dbg.png'}),await s.wait(1500),await s.dismissOverlays(12),true),
 'card-options':async s=>await scene('card-top')(s)&&(await js(s,()=>{const b=[...document.querySelectorAll('button')].find(x=>/中身を見る/.test(x.innerText));if(!b)return;let p=b.parentElement;while(p&&!p.querySelector('img'))p=p.parentElement;const t=[...p.querySelectorAll('button,[role="button"]')].find(x=>x!==b&&x.querySelector('img'))||p;t.click()}),await s.wait(500),await click(s,'button','にする$'),await click(s,'button','とばす'),await s.wait(1200),await click(s,'button','練習試合へ'),await s.wait(2500),await click(s,'button','飛ばす'),await s.wait(800),await js(s,()=>{const b=[...document.querySelectorAll('button')].filter(x=>/^飛ばす$/.test(x.innerText.trim())).pop();if(b)b.click()}),await s.wait(2500),await click(s,'button','(カードのトップへ|トップへ|閉じる|戻る|OK)'),await s.wait(1200),await s.page.screenshot({path:__dirname+'/dbg.png'}),await s.wait(1500),await s.dismissOverlays(12),true)&&await click(s,'[data-card-options-open]')&&await js(s,()=>{const e=document.querySelector('[data-rhythm-mode-assistant-toggles]');if(e)e.scrollIntoView({block:'center'});return !!e}),
 peer:async s=>await scene('profile-assistant')(s)&&await js(s,()=>{const e=document.querySelector('[data-assistant-peer-row]');if(e)e.scrollIntoView({block:'start'});return !!e}),
 'friends-day':async s=>await G['friends-detail'](s)&&await js(s,()=>{const e=[...document.querySelectorAll('dt,dd,p,span')].find(x=>/^遊びはじめ$/.test(x.textContent.trim()));if(e)e.scrollIntoView({block:'center'});return !!e}),
 gallery:async s=>js(s,()=>{const e=React.createElement;const ids=['mua','kiki','momosuke','dra','atsu','kyuko','sorashido','erubin'];
  const icon=id=>BREEDER_MARKET_ITEMS.find(x=>x.type==='icon'&&(x.id===id||x.id===id+'_icon'||x.id===id+'_happy'||x.id===id+'_normal'))||BREEDER_MARKET_ITEMS.find(x=>x.type==='icon'&&x.id.startsWith(id));
  const teach=id=>TEACHING_CARDS.find(x=>x.id===id),mk=id=>BREEDER_MARKET_ITEMS.find(x=>x.type==='assist'&&x.id===id);const none=e('span',{style:{color:'#667'}},'なし');
  const cols=[['吹き出し 48',w=>e(AssistantFace,{who:w,size:48,accent:w.accent})],['お話 88',w=>e(AssistantFace,{who:w,size:88,accent:w.accent})],['一覧 24',w=>e(AssistantFace,{who:w,size:24,accent:w.accent})],
   ['プロフィール 62',w=>e(RfbFace,{who:w,size:62,expression:'normal'})],['助手ライフ 58',w=>e(RfLifeFace,{id:w.id,size:58})],
   ['自分のアイコン 56',w=>{const i=icon(w.id);return i?e(BreederIcon,{src:i.icon,id:i.id,className:'w-14 h-14 bg-slate-800'}):none}],
   ['売り場 76',w=>{const i=mk(w.id);return i?e('span',{style:{width:76,height:76,display:'block'}},e(MarketProductIcon,{item:i})):none}],
   ['編成 90',w=>{const t=teach(w.id);return t?e('span',{'data-mb-list':'assist',style:{display:'block'}},cardIconNode(t.icon,90,t.id)):none}],
   ['カード 42',w=>e('img',{src:assistantFaceImage(w,'normal'),className:'h-[42px] w-[42px] rounded-xl border-2 bg-black object-cover object-top',style:{borderColor:w.accent}})],
   ['おしゃべり 44',w=>e('img',{src:assistantFaceSrc(w,'happy'),className:'h-11 w-11 rounded-full border-2 object-cover bg-slate-900',style:{borderColor:w.accent}})]];
  const d=document.createElement('div');d.dataset.rfb='x';d.style.cssText='position:fixed;inset:0;z-index:2147483000;background:#14241e;color:#ffe9a0;font:700 13px sans-serif;overflow:auto';const m=document.querySelector('.mh-app')||document.body;m.appendChild(d);
  ReactDOM.createRoot(d).render(e('table',{style:{borderSpacing:8}},e('tbody',null,e('tr',null,e('td'),cols.map(c=>e('td',{key:c[0],style:{textAlign:'center'}},c[0]))),ids.map(id=>{const w=assistantById(id);return e('tr',{key:id},e('td',null,w.name),cols.map(c=>e('td',{key:c[0],style:{verticalAlign:'middle',minWidth:88}},e('div',{style:{display:'flex',justifyContent:'center'}},c[1](w)))))}))));return true}),
 home:async s=>true,settings:scene('settings'),mb:scene('mb'),temple:scene('temple'),beat:scene('beat-top'),card:scene('card-top'),'life-top':scene('life-top'),monsuc:scene('monsuc-home'),
 'home-comment':scene('home-assistant-menu'),'life-map':async s=>await scene('life-top')(s)&&await click(s,'button','町|友情'),'life-room':async s=>await scene('life-top')(s)&&await click(s,'button','(きゅうこ|えるびん|きき).*(部屋|見る)'),'life-rel':async s=>await scene('life-top')(s)&&await click(s,'button','友情|なかよし'),
 'battle-menu':scene('battle-menu'),'rank-top':scene('battle-ranking'),'battle-classic':scene('battle-classic'),'gave-up':scene('battle-gave-up'),champion:scene('battle-champion'),
};
module.exports={G,click,scene};
(async()=>{const srv=http.createServer(async(q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));
 if(process.env.FACES){const m=f.match(/(assistant\/face|breeder-icons)\/([a-z]+)(?:_([a-z]+))?\.\w+$/);if(m){const sm=/mhsmall/.test(q.url),{faceFit,cardFit,apply}=require('./fit'),b=f.replace('small-art/','');const src=[b,b.replace(/\.\w+$/,'.png'),b.replace(/\.\w+$/,'.PNG')].find(x=>fs.existsSync(x));
  try{const o=await apply(fs.readFileSync(src),m[1]==='assistant/face'?faceFit(m[2],m[3],sm?'small':'big'):cardFit(m[2],sm?'small':'big'),256);r.writeHead(200,{'Content-Type':'image/png'});r.end(o);return}catch(e){console.log('顔',f,e.message)}}}
 if(f.startsWith(ROOT)&&serveRev.serve(FR,ROOT,f,r,MIME[path.extname(f)]))return;if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(k=>srv.listen(PORT,k));
await Promise.all(szs.map(async z=>{const [w,h]=z.split('x').map(Number);const d=OUT+'/'+z;fs.mkdirSync(d,{recursive:true});
 const s=await openSession({playwright,pageUrl:`http://localhost:${PORT}/monster-hero/index.html`,port:PORT,out:d,rand:()=>.4,persona:'shot',report:{headed:false,shotNo:0,issues:[],issueKeys:new Set(),steps:[],screens:new Map()},viewport:{width:w,height:h}});
 try{const fake=createFakeFriendsServer();[['f1','モンヒロくん2'],['f2','モンヒロくん3'],['f3','モンヒロくん4']].forEach(([id,n],i)=>{fake.db.friend_codes.push({breeder_id:id,friend_code:'AAAA222'+(i+2),created_at:fake.tick()});fake.db.friend_links.push({requester_id:'self-user',target_id:id,status:'accepted',blocked_by:null,created_at:fake.tick(),updated_at:fake.tick()});
  fake.db.friend_profiles.push({breeder_id:id,place:'rhythm',started_on:'2026-09-01',play_seconds:18000,best_bond:20,best_bond_mon:'Mocchi',best_power:12345,best_power_mon:'Pixie',assistant:['kiki','erubin','kyuko'][i],favorite:{monsterId:'Mocchi',name:'モッチー',bondLevel:20,power:9876,detail:{v:6,n:'Mocchi'}},updated_at:fake.tick()});fake.db.breeder_profiles.push({breeder_id:id,user_name:n,icon:['kiki_icon','dra','mua'][i],profile_frame:null,updated_at:new Date().toISOString()})});
 await s.page.route(/supabase\.co\/rest\/v1\//,async rt=>{const q=rt.request(),u=q.url();const J=b=>rt.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(b)});
  if(/\/(friend_codes|friend_links|friend_profiles|rpc\/friend)/.test(u)||(/breeder_profiles/.test(u)&&/breeder_id=in\./.test(u))){const o=fake.handle(u,q.method(),q.postData());return rt.fulfill({status:o.status,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:o.body===undefined?'':JSON.stringify(o.body)})}
  if(q.method()==='GET'&&/\/bond_levels/.test(u))return J(/offset=[1-9]/.test(u)?[]:BOND);return rt.fallback()});
 await prepareVeteran(s);
 await s.page.addInitScript(x=>{const put=(k,v)=>{if(localStorage.getItem(k)===null)localStorage.setItem(k,JSON.stringify(v))};put('mh_breeder_id_v1','self-user');try{const a=x&&JSON.parse(x);if(a)for(const k in a)localStorage.setItem(k,JSON.stringify(a[k]))}catch(e){}},process.env.SEED||'');
 await s.boot();
 for(const id of (only.length?only:Object.keys(G))){let ok=false;try{await s.backHome();await s.dismissOverlays(10);await js(s,x=>{document.body.dataset.sc=x},id);ok=await G[id](s)}catch(e){console.log(id,e.message.slice(0,150))}
  await s.page.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important}'}).catch(()=>{});await s.wait(900);
  if(process.env.FACES){await js(s,()=>{const bg={kiki:'#ffe0d6,#ffb3a0',melopanman:'#fff0cf,#ffd68f',poltz:'#d3f7f0,#8fe0d6',mua:'#ffdcec,#f8b3d5',atsu:'#ffdccb,#f4a78f',dra:'#dff7d2,#a4e3a0',nicolao:'#e3e6ff,#b9bff0',cadmium:'#d9ecff,#a9cdf0',myaru:'#ffe6c8,#f3bd86'};
   for(const r of document.querySelectorAll('[data-friend-row]')){const k={2:'kiki',3:'dra',4:'mua'}[(r.innerText.match(/モンヒロくん?(\d)/)||[])[1]]||(window.__fr=(window.__fr||0)+1,null);const im=r.querySelector('.mh-profile-avatar img');if(im&&/scale\(2\.37/.test(im.style.transform))im.style.setProperty('transform','none','important');if(im&&k){const [p,q]=bg[k].split(',');im.style.setProperty('background',`linear-gradient(118deg,${p} 0 56%,${q} 56.4%)`,'important')}}
   for(const i of document.querySelectorAll('img')){const src=i.getAttribute('src')||'';const f=/assistant\/face\//.test(src),b=src.match(/breeder-icons\/([a-z]+)\./);if(!f&&!b)continue;
    if(b&&bg[b[1]]){const [p,q]=bg[b[1]].split(',');i.style.setProperty('background',`linear-gradient(118deg,${p} 0 56%,${q} 56.4%)`,'important')}
    if(!i.closest('[data-assistant-face]')&&(i.closest('[data-market-name-text],.mh-market-shelf,[data-mb-list="assist"],[data-mb-team="assist"],[data-rfc-teach]')||/shop/.test(document.body.dataset.sc)||b)){i.style.setProperty('transform','none','important');i.style.setProperty('object-fit','contain','important');i.style.setProperty('border-radius','50%','important');for(let e=i,k=0;e&&k<4;k++,e=e.parentElement)if(e.closest('[data-mb-list="assist"]')){e.style.setProperty('-webkit-mask','none','important');e.style.setProperty('mask','none','important')}}
    if(i.getBoundingClientRect().width<40&&f)i.src=src.split('?')[0]+'?mhsmall=1'}}).catch(e=>console.log(e.message));await s.wait(1500)}
  if(process.env.EVALJS)console.log(z,id,JSON.stringify(await js(s,process.env.EVALJS).catch(e=>e.message)));
  await s.page.screenshot({path:`${d}/${id}.png`});console.log(z,id,ok?'':'×')}
 }finally{await s.close()}}));srv.close();process.exit(0)})();
