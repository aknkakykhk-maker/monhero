// 本物の画面を開く土台。外の網は全部切る。持ち物の書き込みを1回ずつ控える
const path=require('path'),fs=require('fs'),http=require('http');
const M=process.env.ROOT; const pw=require(path.join(M,'tools/node_modules/playwright')); const {passTitle}=require(path.join(M,'tools/boot/pass-boot'));
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg'};
const st={root:M};
const server=http.createServer((q,r)=>{const f=path.join(st.root,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(st.root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream','Content-Length':fs.statSync(f).size,'Cache-Control':'no-cache'});fs.createReadStream(f).pipe(r);});
const UA='Mozilla/5.0 (Linux; Android 16; SM-F966N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36';
exports.st=st;
exports.start=async(opt={})=>{await new Promise(r=>server.listen(opt.port||0,r));const port=server.address().port;
  const browser=await pw.chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--autoplay-policy=no-user-gesture-required']});
  const ctx=await browser.newContext({viewport:opt.view||{width:884,height:1104},isMobile:true,hasTouch:true,userAgent:UA,serviceWorkers:opt.sw?'allow':'block'});
  await ctx.route(u=>/^https?:/.test(u.protocol)&&!/^localhost/.test(u.host),r=>r.abort());
  await ctx.addInitScript(require(path.join(M,'tools/boot/quiet-boot-seed')).quietBootSeed());
  return {browser,ctx,port,url:`http://localhost:${port}/monster-hero/index.html`,close:async()=>{await browser.close();server.close();}};};
// 保存を入れる(1回だけ)。N=券
exports.seed=(ctx,N,more={})=>ctx.addInitScript(([N,more])=>{
  const S=Storage.prototype,raw=S.setItem;
  if(!localStorage.getItem('zz_seeded')){raw.call(localStorage,'zz_seeded','1');const put=(k,v)=>raw.call(localStorage,k,JSON.stringify(v));
    put('mh_breeder_name','ためし');put('mh_breeder_icon','Mocchi');for(const k of ['mh_intro_done','mh_onboarded','mh_tutorial_seen_v1','mh_battle_tutorial_seen_v1','mh_battle_tutorial_guide_shown_v1','mh_assistant_unlock_seen_v1'])put(k,true);
    put('mh_assistant_selected_v1','mua');put('mh_gold',5e9);put('mh_breeder_xp',3e8);put('mh_breeder_points',500);put('mh_rhythm_event_points_v1',500000);
    const items={session_ticket:N,buddy_trait_seed:9,rainbow_psyche:120000,hero_proof:40,hero_proof_shard:900,dye_mock:30,bond_reset_scroll:12,unique_skill_reset_ticket:9,training_ticket:300,training_ticket_l:200,skip_ticket_jo:80,skip_ticket_ha:60,skip_ticket_kyu:50,transcend_fruit_rainbow:33,soul_crystal:70,life_cure:5};
    put('mh_owned_items',items);
    let xp=0;put('mh_beat_rank_seed',0);
    for(const k in more)put(k,more[k]);
  }
  window.__w=[];window.__boot=Date.now();
  S.setItem=function(k,v){if(this===localStorage&&k==='mh_owned_items'){let a=null,b=null;try{a=JSON.parse(localStorage.getItem(k)||'null');b=JSON.parse(v);}catch(e){}
    const keys=new Set([...Object.keys(a||{}),...Object.keys(b||{})]);const d={};for(const x of keys)if((a||{})[x]!==(b||{})[x])d[x]=[(a||{})[x],(b||{})[x]];
    window.__w.push({t:Date.now()-window.__boot,d,st:(new Error().stack||'').split('\n').slice(2,7).map(s=>s.trim().replace(/https?:\S+\/(\S+?)(\?\S*?)?(:\d+:\d+)/,'$1$3')).join(' < ')});}
    return raw.call(this,k,v);};
},[N,more]);
exports.items=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('mh_owned_items')||'null'));
exports.shown=p=>p.evaluate(()=>document.querySelector('[data-rhythm-mode-session]')?.innerText.replace(/\s+/g,' ')||null);
exports.closer=p=>p.evaluate(()=>{clearInterval(window.__iv);window.__iv=setInterval(()=>{const d=document.querySelector('[role=dialog]');if(!d)return;const b=d.querySelector('button[aria-label="閉じる"]')||[...d.querySelectorAll('button')].find(b=>/^(閉じる|OK|とじる|あとで|次へ|わかった|受け取る|はい|始める|はじめる|スキップ|今は見ない|分かった)/.test(b.innerText.trim()));if(b)b.click();},300);});
exports.home=async(p,url)=>{if(url)await p.goto(url);await p.waitForFunction(()=>document.body?.innerText.includes('TAP TO START'),null,{timeout:90000});await p.getByText('TAP TO START').click();await p.waitForTimeout(1500);await passTitle(p).catch(()=>{});await p.waitForTimeout(1500);await exports.closer(p);await p.waitForFunction(()=>document.querySelector('button[data-home-fac="rhythm"]')&&!document.querySelector('[role=dialog]'),null,{timeout:60000});};
exports.mode=async p=>{await p.locator('button[data-home-fac="rhythm"]').click();await p.waitForSelector('[data-rhythm-mode-session]',{timeout:30000});await p.waitForTimeout(600);await p.evaluate(()=>clearInterval(window.__iv));};
exports.pw=pw;
