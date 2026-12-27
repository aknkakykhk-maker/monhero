// ナラビ: 戦いの画面を1度だけ開き、いろいろな並びを続けて撮って測る
'use strict';
const path=require('path'),ROOT=path.resolve(__dirname,'../../..'),fs=require('fs'),http=require('http');
const { passTitle } = require(ROOT+'/tools/boot/pass-boot'); const { chromium } = require('playwright');
const A=process.argv.slice(2),opt=(k,d)=>{const i=A.indexOf(k);return i>=0?A[i+1]:d;};
const OUT=path.resolve(opt('--out','out')),CSS=opt('--css',''),SIZES=opt('--sizes','390x844').split(','),SCALE=Number(opt('--scale',1)),ONLY=opt('--only',''),SHOT=!A.includes('--noshot'),TAG=opt('--tag','now');
fs.mkdirSync(OUT,{recursive:true});
const PATCH=opt('--patch','')?fs.readFileSync(opt('--patch',''),'utf8'):'';
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg','.svg':'image/svg+xml'};
// 状態: a 味方(先頭=番の子の位置 now) f 敵 look kind w 武器(0/1) turn ally|foe ex ゲージ
const ST={
 'pres':{a:['Tiger','Mocchi','Suezo'],f:'Plant',crit:1,foeHp:120},
 'pres-w':{a:['Tiger','Mocchi','Suezo'],f:'Plant',w:1},
 'moc-front':{a:['Mocchi','Tiger','Suezo'],f:'Ham',w:1},
 'sue-front':{a:['Suezo','Mocchi','Tiger'],f:'Mocchi',w:1},
 'three-foe':{a:['Tiger','Mocchi','Suezo'],f:'Plant',turn:'foe',w:1},
 'three-foe2':{a:['Mocchi','Suezo','Tiger'],f:'Ham',turn:'foe'},
 'solo':{a:['Mocchi'],f:'BqNoise'},
 'solo-foe':{a:['Tiger'],f:'BqNoise',turn:'foe',w:1},
 'duo':{a:['Mocchi','Tiger'],f:'Plant',w:1},
 'duo-foe':{a:['Tiger','Suezo'],f:'Mocchi',turn:'foe'},
 'boss1':{a:['Mocchi','Tiger','Suezo'],boss:1,w:1},
 'boss2':{a:['Tiger','Mocchi','Suezo'],boss:2},
 'boss3':{a:['Tiger','Mocchi','Suezo'],boss:3,w:1},
 'boss3-foe':{a:['Tiger','Mocchi','Suezo'],boss:3,turn:'foe',w:1},
 'boss4':{a:['Mocchi','Tiger','Suezo'],boss:4},
 'boss9':{a:['Suezo','Tiger','Mocchi'],boss:9},
 'boss10':{a:['Tiger','Mocchi','Suezo'],boss:10,w:1},
 'golem':{a:['Golem','Pixie','Ham'],f:'Golem'},
 'monol':{a:['Monol','Ghost','Plant'],f:'Monol'},
 'ghost':{a:['Pixie','Ghost','Ham'],f:'Ghost',w:1},
 'mimic':{a:['Tiger','Mocchi','Suezo'],f:'BqMimic',kind:'mimic'},
 'ex':{a:['Tiger','Mocchi','Suezo'],f:'Plant',w:1,ex:1},
 'ex3':{a:['Mocchi','Tiger','Suezo'],f:'Plant',w:1,ex:1,pick:3},'ex3b':{a:['Tiger','Mocchi','Suezo'],boss:3,w:1,ex:1,pick:3,known:1},'ex3c':{a:['Golem','Pixie','Ham'],f:'Plant',w:1,ex:1,pick:3},'ex2':{a:['Tiger','Suezo','Mocchi'],f:'Ham',w:1,ex:1,pick:2},'ex2b':{a:['Mocchi','Tiger','Suezo'],f:'Ham',w:1,ex:1,pick:2,known:1},'ex1':{a:['Tiger','Mocchi','Suezo'],f:'Plant',w:1,ex:1,pick:1},
 'long':{a:['Tiger','Mocchi','Suezo'],f:'KenshiMocchi',w:1,ex:1,atkMul:12,marks:1},
};
const INIT=()=>{const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));put('mh_breeder_name','テスト');put('mh_breeder_icon','Mocchi');for(const k of ['mh_intro_done','mh_onboarded','mh_tutorial_seen_v1','mh_battle_tutorial_seen_v1','mh_battle_tutorial_guide_shown_v1','mh_assistant_unlock_seen_v1','mh_update_notice_seen_v1','mh_rhythm_tutorial_seen_v1','mh_rhythm_play_defaults_restored_v1','mh_rhythm_six_lane_seen_v1','mh_rhythm_look_intro_seen_v1','mh_quick_rhythm_intro_seen_v1','mh_quick_rhythm_bg_seen_v1','mh_inherited_unique_level_compensation_v1','mh_rhythm_dungeon_intro_seen_v1'])put(k,true);put('mh_assistant_selected_v1','mua');const seq=Array.from({length:12},(_,i)=>i+1);put('mh_beat_quest_story_v2',{v:1,started:seq,cleared:seq});localStorage.setItem('mh_beat_quest_preview_proto','1');put('mh_beat_quest_starter_v2',{v:1,pick:'Mocchi',joined:['Tiger','Suezo']});put('mh_beat_quest_tutorial_v2',{v:1,seen:['ep1-pick','ep1-notes','ep1-finish','ep1-guard','ep1-exp','ep1-crit','ep2-guts','ep2-order','ep2-map','ep3-techs','drops','gear','element','play-guard','train','weekly','wpn-drop','gear-slots','gear-sub','tech-wpn','wpn-up','forge','ex','ex-gauge','ex-full','ex-hint','ex-fire','ex-pair']});put('mh_beat_quest_party_v2',{members:['Mocchi','Tiger','Suezo'].map((sp)=>({sp,exp:900}))});put('mh_beat_quest_weapons_v3',{v:3,items:[{uid:'a1',form:'stick',rarity:'R',tier:1,plus:2,dup:0}]});put('mh_beat_quest_wield_v3',{Mocchi:['a1',null,null,null]});put('mh_beat_quest_combo_v1',{v:1,ex:{Mocchi:9,Tiger:11,Suezo:7,Golem:9,Ham:15,Pixie:3,Mitarashi:2,Ghost:8,KenshiMocchi:13},found:['d01','d10','d02','d05','t01']});window.__mhBeatQuestAllChapters=true;window.__mhBeatQuestFull=true;};
const setState=(z)=>{
  const members=z.a.map((sp)=>({sp,exp:900})),ep=z.boss||3,B=beatQuestStoryBossOf(ep),plan=beatQuestRunPlan({party:{members},boss:B,seed:11});
  let foe=plan[z.boss?2:0]; if(!z.boss){const m=beatQuestMonOf(z.f);foe={...foe,sp:z.f,look:undefined,id:`minion-${z.f}`,kind:z.kind||'minion',name:(m&&m.name)||z.f};}
  const b=beatQuestTurnStart({party:{members},boss:foe,tier:2,equip:null,progression:true});
  b.run={step:z.boss?2:0,foes:plan,exp:0,bossDealt:0,ended:false,gained:0,seed:11,story:ep,ch:2}; b.armed=true;
  b.members.forEach((m,i)=>{m.x=z.ex?100:[30,60,10][i];m.guts=80;if(z.w&&typeof BEAT_QUEST_WIELD==='object')BEAT_QUEST_WIELD.begin(m,[{uid:'a'+i,form:['stick','spear','sword'][i],rarity:'R',tier:1,plus:0,dup:0}]);if(z.atkMul){for(const k of ['atk','pow','wise'])if(Number.isFinite(m[k]))m[k]*=z.atkMul;}});
  if(z.foeHp)b.foe.hp=z.foeHp;if(z.marks)window.foeMarks=1;
  const foeQ=b.queue.find((q)=>q.who==='foe')||{who:'foe'},al=b.members.map((_,i)=>({who:'ally',i}));b.queue=z.turn==='foe'?[foeQ,...al]:[al[0],foeQ,...al.slice(1)];
  b.members.forEach((m)=>{if(z.ex)m.xq=.86;});if(z.long)b.members.forEach((m,i)=>{m.name=['かみなりごろう丸','もちもちだいふく','めだまおやぶん号'][i];});
  BEAT_QUEST_STORE.update((s)=>({battle:b,last:null,...(z.pick?{combo:{v:1,ex:{},found:z.known?BEAT_QUEST_COMBOS.map((c)=>c.id):[],seen:{}}}:{})}));
};
// 測る: それぞれのモンスターの見える割合(手前のモンスターの絵と札に隠れない割合)。上半分(顔のある方)も別に
const measure=()=>{
  const F=document.querySelector('.bqp-field');if(!F)return null;const tr=document.querySelector('[data-mh-view-rotation="true"]')?1:0;
  const fr=F.getBoundingClientRect(),k=2,W=Math.round(fr.width/k),H=Math.round(fr.height/k);
  const mask=(el)=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');const bf=el.classList.contains('bqfl');for(const im of el.querySelectorAll(bf?'.body>img.art':'img,canvas')){if(!bf&&getComputedStyle(im).visibility==='hidden')continue;const r=im.getBoundingClientRect(),nw=im.naturalWidth||im.width,nh=im.naturalHeight||im.height;if(!nw||!r.width)continue;const fit=getComputedStyle(im).objectFit;let w=r.width,h=r.height,l=r.left,t=r.top;if(fit==='contain'){const z=Math.min(w/nw,h/nh);l+=(w-nw*z)/2;t+=h-nh*z;w=nw*z;h=nh*z;}try{x.drawImage(im,(l-fr.left)/k,(t-fr.top)/k,w/k,h/k);}catch(_){}}
    const d=x.getImageData(0,0,W,H).data,m=new Uint8Array(W*H);let n=0,a=W,b=H,e=0,g=0;for(let i=0;i<m.length;i++)if(d[i*4+3]>90){m[i]=1;n++;const X=i%W,Y=(i/W)|0;a=Math.min(a,X);e=Math.max(e,X);b=Math.min(b,Y);g=Math.max(g,Y);}return{m,n,box:[a*k,b*k,e*k,g*k]};};
  const vis=(el)=>el&&getComputedStyle(el).display!=='none'&&el.getBoundingClientRect().width>0;
  const mon=[['敵',document.querySelector('.bqp-foe-art')],...[2,1,0].map((i)=>['p'+i,document.querySelector('.bqp-allies .p'+i)])].filter(([,e])=>vis(e)).map(([n,e])=>({...mask(e),name:n,z:Number(getComputedStyle(e).zIndex)||0}));
  mon.sort((a,b)=>(a.name==='敵'?-1:a.z)-(b.name==='敵'?-1:b.z));
  const labs=[...document.querySelectorAll('.bqp-plate,.bqp-sub>.tag,.bqp-sub>.steps,.bqp-next,.bqp-order .bqv-order-icon,.bqp-pred>*,.bqp-pred .x>*')].filter((e)=>vis(e)&&!e.classList.contains('x')).map((e)=>{const r=e.getBoundingClientRect();return{n:(e.className||e.tagName).toString().slice(0,14),r:[r.left-fr.left,r.top-fr.top,r.right-fr.left,r.bottom-fr.top]};});
  const out={field:[Math.round(fr.width),Math.round(fr.height)],mon:{}};
  mon.forEach((M,i)=>{const by=(top)=>{const y1=M.box[1]/k,y2=M.box[3]/k,lim=top?y1+(y2-y1)*.55:y2+1;let n=0,h1=0,h2=0;for(let p=0;p<M.m.length;p++){if(!M.m[p])continue;const X=(p%W)*k,Y=((p/W)|0)*k;if(Y/k>lim)continue;n++;if(mon.slice(i+1).some((q)=>q.m[p]))h1++;else if(labs.some(({r})=>X>=r[0]&&X<=r[2]&&Y>=r[1]&&Y<=r[3]))h2++;}return[Math.round(h1/n*100),Math.round(h2/n*100)];};
    const hit=labs.filter(({r})=>{let c=0;for(let Y=Math.max(0,r[1]|0);Y<r[3];Y+=2)for(let X=Math.max(0,r[0]|0);X<r[2];X+=2)if(M.m[((Y/k)|0)*W+((X/k)|0)])c++;return c>8;}).map((l)=>l.n);
    out.mon[M.name]={box:M.box,area:Math.round(M.n*k*k/(fr.width*fr.height)*1000)/10,all:by(false),top:by(true),by:hit};});
  const A=mon.filter((m)=>m.name!=='敵'),E=mon.find((m)=>m.name==='敵');out.gap=E&&A.length?E.box[0]-Math.max(...A.map((m)=>m.box[2])):null;
  return out;};
(async()=>{
  const srv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':MIME[path.extname(f).toLowerCase()]||'application/octet-stream'});if(path.extname(f)==='.js'){r.end(fs.readFileSync(f,'utf8').replace('const BEAT_QUEST_TRIAL_NO_GEAR = true;','const BEAT_QUEST_TRIAL_NO_GEAR = false;'));return;}fs.createReadStream(f).pipe(r);}).listen(0);
  const PORT=srv.address().port,br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const all={};
  await Promise.all(SIZES.map(async(sz)=>{
    const rot=sz.endsWith('r'),[W,H]=sz.replace('r','').split('x').map(Number);
    const ctx=await br.newContext({viewport:{width:W,height:H},deviceScaleFactor:SCALE,hasTouch:true,isMobile:true,serviceWorkers:'block'}),page=await ctx.newPage(),errs=[];
    page.on('pageerror',(e)=>errs.push(String(e).slice(0,200)));await page.route(/supabase\.co/,(r)=>r.fulfill({status:200,contentType:'application/json',body:'[]'}));
    await page.addInitScript(INIT);
    if(rot)await page.addInitScript(()=>{window.__wantRot=1;});
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`,{waitUntil:'load',timeout:90000});
    await page.getByRole('button',{name:'TAP TO START'}).click({force:true,timeout:90000});await passTitle(page,{timeout:30000});await page.waitForSelector('main.mh-home-scene',{timeout:60000});
    const close=()=>page.evaluate(()=>{const x=[...document.querySelectorAll('button')].find((b)=>b.offsetParent&&/^(確認|受け取る|閉じる|OK|あとで読む|スキップ)$/.test((b.innerText||'').trim()));if(!x)return false;x.click();return true;});
    for(let i=0;i<8;i++){if(!(await close()))break;await page.waitForTimeout(250);}
    await page.evaluate(()=>document.querySelector('[data-home-fac="rhythm"]')?.click());await page.waitForSelector('[data-rhythm-mode-hub]',{timeout:30000});
    await page.evaluate(()=>document.querySelector('[data-rhythm-mode-hub]').click());await page.waitForTimeout(1000);await page.evaluate(()=>document.querySelector('[data-rhythm-hub-intro-ok]')?.click());await page.waitForTimeout(300);
    
    await page.evaluate(()=>document.querySelector('[data-rhythm-hub-quest]')?.click());
    await page.waitForFunction(()=>typeof BEAT_QUEST_STORE==='object'&&typeof BeatQuestBattle==='function'&&document.querySelector('[data-beat-quest]'),null,{timeout:60000});await page.waitForTimeout(500);
    if(rot){await page.evaluate(()=>applyForcedRotation(true));await page.waitForTimeout(700);}
    if(rot)console.log(sz,'回っている:',await page.evaluate(()=>RHYTHM_VIEW_ROTATION.active()));
    if(CSS)await page.addStyleTag({content:fs.readFileSync(CSS,'utf8')});
    await page.addStyleTag({content:'.bqp-field *{animation-duration:.001s!important;animation-iteration-count:1!important;transition:none!important}.bqv-turn-cue,.bqp-boss,[data-beat-quest-boss-intro],[data-event-story]{display:none!important}'});
    all[sz]={};
    // NEW の見本: 前に1度開いた後で、いくつか進んだ形(--first … 1度も開いていない形)
    if(!A.includes('--first'))await page.evaluate(()=>BEAT_QUEST_STORE.update((s)=>{const c=s.combo,was={...c,ex:{...c.ex,Golem:c.ex.Golem-1,Mocchi:c.ex.Mocchi-1},found:c.found.filter((x)=>x!=='d05')};return{combo:{...beatQuestComboSee(was),ex:c.ex,found:c.found}};}));
    await page.evaluate(()=>document.querySelector('[data-beat-quest-gear-open]').click());await page.waitForSelector('[data-beat-quest-combo-open]');await page.evaluate(()=>document.querySelector('[data-beat-quest-combo-open]').click());await page.waitForSelector('[data-beat-quest-combo-list]');await page.waitForTimeout(700);
    if(A.includes('--trial'))await page.evaluate(()=>{window.__mhBeatQuestFull=false;}); // 体験版の数え方で見る(3体だけで出せる組)
    // 2 / 3 … タブ。2:d10 … 選ぶ組。got … 「編み出した!」の窓(d11 など、まだの組)
    const chk=async(n)=>{const r=await page.evaluate(()=>{const V=(e)=>{const r=e.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom];},out=[];for(const e of document.querySelectorAll('.got .hd')){if(e.scrollWidth>e.clientWidth+1)out.push('名前が外');}for(const e of document.querySelectorAll('.look .nm b,.look .bqcf .m,.look .bqcf .v,.ti b,.got .bqcf .m,.got u span,.got small')){if(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline')out.push('横:'+e.textContent.slice(0,12));}for(const e of document.querySelectorAll('.ti b')){const g=document.createRange(),t=[];const w=document.createTreeWalker(e,4);let x;while((x=w.nextNode()))for(let i=0;i<x.length;i++){g.setStart(x,i);g.setEnd(x,i+1);t.push(Math.round(g.getBoundingClientRect().top));}const q=t.filter((v)=>v===t[t.length-1]).length;if(!document.querySelector('[data-mh-view-rotation="true"]')&&(new Set(t).size>2||(new Set(t).size>1&&q<2)))out.push('名前の折れ:'+e.textContent);}for(const e of document.querySelectorAll('.bqcf .m')){const n=Math.round(e.getBoundingClientRect().height/parseFloat(getComputedStyle(e).lineHeight));if(n>2&&!document.querySelector('[data-mh-view-rotation="true"]'))out.push(n+'行:'+e.textContent);}const L=document.querySelector('.look,.got'),F=document.querySelector('.look .bqcf,.look .tip,.got .bqcf');if(F&&F.scrollHeight>F.clientHeight+1)out.push('効果を送る '+F.scrollHeight+'/'+F.clientHeight);if(L){const b=V(L);for(const e of L.querySelectorAll('button,b,li')){const q=V(e);if(!e.closest('.bqcf')&&(q[2]>b[2]+1||q[3]>b[3]+1))out.push('外:'+e.textContent.slice(0,10));}}return out;});if(r.length)console.log(sz,n,r.join(' | '));};
    const shot=async(n)=>{await page.waitForFunction(()=>[...document.querySelectorAll('.look img,.ti img')].filter((x)=>x.getBoundingClientRect().top<innerHeight&&x.getBoundingClientRect().width).every((x)=>x.complete),null,{timeout:8000}).catch(()=>{});await page.waitForTimeout(400);await chk(n);await page.screenshot({path:path.join(OUT,`l${n.replace(':','-')}-${sz}-${TAG}.jpg`),type:'jpeg',quality:88});};
    // --every … 全部の組を編み出した事にして、1つずつ選び、はみ出しと送りを調べる
    if(A.includes('--every')){await page.evaluate(()=>BEAT_QUEST_STORE.update((s)=>({combo:{...s.combo,found:BEAT_QUEST_COMBOS.map((c)=>c.id)}})));for(const n of [2,3]){await page.evaluate((n)=>[...document.querySelectorAll('.bqc .tabs button')][n-2].click(),n);await page.waitForTimeout(150);const ids=await page.evaluate(()=>[...document.querySelectorAll('[data-beat-quest-combo]')].map((e)=>e.dataset.beatQuestCombo));for(const id of ids){await page.evaluate((id)=>document.querySelector(`[data-beat-quest-combo="${id}"]`).click(),id);await page.waitForTimeout(25);await chk(id);}}}
    for(const x of (ONLY||'2,3').split(',')){if(x.startsWith('got')){await page.evaluate((id)=>{const c=BEAT_QUEST_COMBOS.find((q)=>q.id===id),team=c.sps.map((_,i)=>i),b={members:c.sps.map((sp)=>({sp,hp:1,hpMax:1})),foe:{sp:'Plant',hp:1,hpMax:1}};const el=document.createElement('div');el.id='gotx';el.style.cssText='position:fixed;inset:0;z-index:9999';(document.querySelector('.bqc').parentElement).append(el);window.__root=ReactDOM.createRoot(el);window.__root.render(React.createElement(BeatQuestExShow,{b,log:{k:'ex',list:team.map((i)=>({i,name:beatQuestExOf(c.sps[i]).name})),combo:c.id,team,v:1},fresh:true,onDone:()=>{}}));},x.split(':')[1]||'d10');
        for(let i=0;i<200;i++){const k=await page.evaluate(()=>{const e=document.querySelector('[data-beat-quest-ex-show]'),k=e&&e.dataset.beatQuestExShow;if(k&&k==='talk')e.click();return k;});if(k==='found')break;await page.waitForTimeout(100);}await page.waitForTimeout(900);await chk(x);await page.screenshot({path:path.join(OUT,`l${x.replace(':','-')}-${sz}-${TAG}.jpg`),type:'jpeg',quality:88});await page.evaluate(()=>{window.__root.unmount();document.getElementById('gotx').remove();});continue;}
      const [n,id]=x.split(':');await page.evaluate((n)=>[...document.querySelectorAll('.bqc .tabs button')][n-2].click(),+n);await page.waitForTimeout(150);if(id)await page.evaluate((id)=>document.querySelector(`[data-beat-quest-combo="${id}"]`).click(),id);await shot(x);}
    // --gotfx … 「編み出した!」の帯だけを78組ぶん並べ、2行を超える言葉を探す
    if(A.includes('--gotfx'))console.log(sz,'帯',await page.evaluate(async()=>{const w=innerWidth>innerHeight,el=document.createElement('div');el.style.cssText='position:fixed;inset:0;z-index:9999';document.querySelector('.bqc').parentElement.append(el);const R=React.createElement,root=ReactDOM.createRoot(el),out=[];let n=0;for(const c of BEAT_QUEST_COMBOS){root.render(R('div',{className:'bqe'+(w?' wide':''),key:c.id},R('style',null,BQE_CSS+BQC_FX_CSS),R('div',{className:'got'},R('div',{className:'hd'},'x'),R(BeatQuestComboFx,{c}),R('div',{className:'ft'},'x'))));await new Promise((r)=>setTimeout(r,25));for(const e of el.querySelectorAll('.bqcf .m')){n++;const k=Math.round(e.getBoundingClientRect().height/parseFloat(getComputedStyle(e).lineHeight));if(k>2||e.scrollWidth>e.clientWidth+1)out.push(c.id+' '+k+'行 '+e.textContent);}}root.unmount();el.remove();return n+'行ぶん・'+(out.join(' | ')||'3行以上なし');}));
    // --steps d04,t02 … その組の7段(0〜6)を1段ずつ作り、上の欄と升を切り抜いて撮る
    if(A.includes('--steps'))for(const id of opt('--steps','d04').split(','))for(let k=0;k<7;k++){await page.evaluate(([id,k])=>{const c=BEAT_QUEST_COMBOS.find((x)=>x.id===id),n=[0,...BEAT_QUEST_COMBO_STEPS[c.sps.length]][Math.min(k,5)];BEAT_QUEST_STORE.update((s)=>({combo:{...s.combo,ex:{[c.sps[0]]:n},found:k===6?[id]:[]}}));[...document.querySelectorAll('.bqc .tabs button')][c.sps.length-2].click();},[id,k]);await page.waitForTimeout(150);await page.evaluate((id)=>{const e=document.querySelector(`[data-beat-quest-combo="${id}"]`);e.click();e.scrollIntoView({block:'center'});},id);await page.waitForTimeout(900);await chk(id+'段'+k);
      await page.locator('.bqc .look').screenshot({path:path.join(OUT,`s-${id}-${k}-look-${sz}.jpg`),type:'jpeg',quality:90});await page.locator(`[data-beat-quest-combo="${id}"]`).screenshot({path:path.join(OUT,`s-${id}-${k}-tile-${sz}.jpg`),type:'jpeg',quality:90});}
    // --film … 升を押して上が替わる所を撮る(止め絵を実時間の長さで並べた物。list.txt を ffmpeg の concat で動画にする)
    if(A.includes('--film')){const dir=path.join(OUT,'film-'+sz);fs.mkdirSync(dir,{recursive:true});const list=[];let on=true,nf=0;await page.evaluate(()=>{const d=document.createElement('i');d.id='fg';d.style.cssText='position:fixed;z-index:99999;width:36px;height:36px;margin:-18px;border-radius:50%;background:#fff8;border:2px solid #fff;opacity:0;pointer-events:none;transition:opacity .15s';document.body.append(d);});
      const rec=(async()=>{while(on){const t=Date.now(),f=path.join(dir,`${String(nf++).padStart(4,'0')}.jpg`);await page.screenshot({path:f,type:'jpeg',quality:85});list.push([f,t]);}})();
      const tap=async(q,ms)=>{await page.evaluate((q)=>{const e=document.querySelector(q),r=e.getBoundingClientRect(),d=document.getElementById('fg');d.style.left=r.left+r.width/2+'px';d.style.top=r.top+r.height*.6+'px';d.style.opacity=1;setTimeout(()=>e.click(),180);setTimeout(()=>{d.style.opacity=0;},480);},q);await page.waitForTimeout(ms);};
      await page.waitForTimeout(1200);for(const n of (opt('--tap','2,3,5,6').split(',')))await tap(`.bqc .all .ti:nth-child(${n})`,1500);await tap('.bqc .tabs button:nth-child(2)',1700);await tap('.bqc .all .ti:nth-child(2)',1600);await tap('.bqc .tabs button:nth-child(1)',1500);on=false;await rec;
      fs.writeFileSync(path.join(dir,'list.txt'),list.map(([f,t],i)=>`file '${f}'\nduration ${((list[i+1]?list[i+1][1]:t+500)-t)/1000}`).join('\n'));console.log(sz,'こま',list.length);}
    if(errs.length)console.log(sz,'エラー',JSON.stringify(errs.slice(0,5)));await ctx.close();}));
  await br.close();srv.close();
})();
