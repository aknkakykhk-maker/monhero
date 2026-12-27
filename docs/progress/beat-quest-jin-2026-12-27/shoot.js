// ビートクエストの戦いの並び(三角の陣): 戦いの画面を1度だけ開き、いろいろな組を続けて撮って測る
//   node <この道具> --out <フォルダ> [--sizes 390x844,844x390,390x844r,320x568] [--only pres,boss10] [--scale 2] [--live](--live … ビルドせず、編集元の CSS を当てて試す)
'use strict';
const path=require('path'),ROOT=path.resolve(__dirname,'../../..'),fs=require('fs'),http=require('http');
const { passTitle } = require(ROOT+'/tools/boot/pass-boot'); const { chromium } = require('playwright');
const A=process.argv.slice(2),opt=(k,d)=>{const i=A.indexOf(k);return i>=0?A[i+1]:d;};
const OUT=path.resolve(opt('--out','out')),CSS=opt('--css',''),SIZES=opt('--sizes','390x844').split(','),SCALE=Number(opt('--scale',1)),ONLY=opt('--only',''),SHOT=!A.includes('--noshot'),TAG=opt('--tag','now');
const SITE=path.resolve(process.env.BQ_SITE||ROOT); // BQ_SITE … 別の置き場で組み立てた物を撮る時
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
 'boss5':{a:['Tiger','Mocchi','Suezo'],boss:5},'boss6':{a:['Tiger','Mocchi','Suezo'],boss:6},'boss7':{a:['Tiger','Mocchi','Suezo'],boss:7},'boss8':{a:['Tiger','Mocchi','Suezo'],boss:8},
 'boss3b':{a:['Suezo','Golem','Ham'],boss:3,w:1},'boss3c':{a:['Mocchi','Tiger','Golem'],boss:3,w:1},
 'all2':{a:['Mocchi','Tiger','Suezo'],f:'Ham',w:1,all:1},'all4':{a:['Mocchi','Tiger','Suezo'],f:'Ham',w:1,all:1,many:4},'all6':{a:['Mocchi','Tiger','Suezo'],boss:3,w:1,all:1,many:6},'all4b':{a:['Suezo','Pixie','Golem'],boss:1,w:1,all:1,many:4},
 'boss9':{a:['Suezo','Tiger','Mocchi'],boss:9},
 'boss10':{a:['Tiger','Mocchi','Suezo'],boss:10,w:1},
 'golem':{a:['Golem','Pixie','Ham'],f:'Golem'},
 'monol':{a:['Monol','Ghost','Plant'],f:'Monol'},
 'ghost':{a:['Pixie','Ghost','Ham'],f:'Ghost',w:1},
 'mimic':{a:['Tiger','Mocchi','Suezo'],f:'BqMimic',kind:'mimic'},
 'ex':{a:['Tiger','Mocchi','Suezo'],f:'Plant',w:1,ex:1},
 'ex3':{a:['Mocchi','Tiger','Suezo'],f:'Plant',w:1,ex:1,pick:3},'ex3b':{a:['Tiger','Mocchi','Suezo'],boss:3,w:1,ex:1,pick:3,known:1},'ex3c':{a:['Golem','Pixie','Ham'],f:'Plant',w:1,ex:1,pick:3},'ex2':{a:['Tiger','Suezo','Mocchi'],f:'Ham',w:1,ex:1,pick:2},'ex2b':{a:['Mocchi','Tiger','Suezo'],f:'Ham',w:1,ex:1,pick:2,known:1},'ex1':{a:['Tiger','Mocchi','Suezo'],f:'Plant',w:1,ex:1,pick:1},
 'lefta':{a:['Tiger','Mocchi','Suezo'],f:'Plant',w:1,F:['stick','stick','stick']},'leftb':{a:['Tiger','Mocchi','Suezo'],f:'Plant',w:1,F:['spear','spear','spear']},'leftc':{a:['Mocchi','Suezo','Tiger'],f:'Plant',w:1,F:['spear','spear','spear']},'leftd':{a:['Suezo','Mocchi','Tiger'],f:'Plant',w:1,F:['spear','sword','spear']},
 'exaid':{a:['Undine','Yaobikuni','Mocchi'],f:'Plant',w:1,ex:1,pick:2,known:1},'exmood':{a:['Tiger','Mocchi','Suezo'],f:'Plant',w:1,ex:1,pick:3,known:1,mood:2,xt:1,long:1},'exwhy':{a:['Tiger','Mocchi','Suezo'],f:'Plant',w:1,ex:1,pick:3,known:1,why:1},
 'long':{a:['Tiger','Mocchi','Suezo'],f:'KenshiMocchi',w:1,ex:1,atkMul:12,marks:1},
};
// --kinds: 全種族を1体ずつ出し、絵の下の空き(足もとの影をそろえる --gap)と、はみ出しを測る
const KINDS=A.includes('--kinds');
const INIT=()=>{const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));put('mh_breeder_name','テスト');put('mh_breeder_icon','Mocchi');for(const k of ['mh_intro_done','mh_onboarded','mh_tutorial_seen_v1','mh_battle_tutorial_seen_v1','mh_battle_tutorial_guide_shown_v1','mh_assistant_unlock_seen_v1','mh_update_notice_seen_v1','mh_rhythm_tutorial_seen_v1','mh_rhythm_play_defaults_restored_v1','mh_rhythm_six_lane_seen_v1','mh_rhythm_look_intro_seen_v1','mh_quick_rhythm_intro_seen_v1','mh_quick_rhythm_bg_seen_v1','mh_inherited_unique_level_compensation_v1','mh_rhythm_dungeon_intro_seen_v1'])put(k,true);put('mh_assistant_selected_v1','mua');const seq=Array.from({length:12},(_,i)=>i+1);put('mh_beat_quest_story_v2',{v:1,started:seq,cleared:seq});localStorage.setItem('mh_beat_quest_preview_proto','1');put('mh_beat_quest_starter_v2',{v:1,pick:'Mocchi',joined:['Tiger','Suezo']});put('mh_beat_quest_tutorial_v2',{v:1,seen:['ep1-pick','ep1-notes','ep1-finish','ep1-guard','ep1-exp','ep1-crit','ep2-guts','ep2-order','ep2-map','ep3-techs','drops','gear','element','play-guard','train','weekly','wpn-drop','gear-slots','gear-sub','tech-wpn','wpn-up','forge','ex','ex-gauge','ex-full','ex-hint','ex-fire','ex-pair']});window.__mhBeatQuestAllChapters=true;window.__mhBeatQuestFull=true;};
const setState=(z)=>{
  const members=z.a.map((sp)=>({sp,exp:900})),ep=z.boss||3,B=beatQuestStoryBossOf(ep),plan=beatQuestRunPlan({party:{members},boss:B,seed:11});
  let foe=plan[z.boss?2:0]; if(!z.boss){const m=beatQuestMonOf(z.f);foe={...foe,sp:z.f,look:undefined,id:`minion-${z.f}`,kind:z.kind||'minion',name:(m&&m.name)||z.f};}
  const b=beatQuestTurnStart({party:{members},boss:foe,tier:2,equip:null,progression:true});
  b.run={step:z.boss?2:0,foes:plan,exp:0,bossDealt:0,ended:false,gained:0,seed:11,story:ep,ch:2}; b.armed=true;
  b.members.forEach((m,i)=>{m.x=z.ex?100:[30,60,10][i];m.guts=80;if(z.w&&typeof BEAT_QUEST_WIELD==='object')BEAT_QUEST_WIELD.begin(m,[{uid:'a'+i,form:(z.F||['stick','spear','sword'])[i],rarity:'R',tier:1,plus:0,dup:0}]);if(z.atkMul){for(const k of ['atk','pow','wise'])if(Number.isFinite(m[k]))m[k]*=z.atkMul;}});
  if(z.foeHp)b.foe.hp=z.foeHp;if(z.mood)b.xMood=z.mood;if(z.xt)b.members.forEach((m)=>{m.xt=1;});if(z.marks)window.foeMarks=1;
  const foeQ=b.queue.find((q)=>q.who==='foe')||{who:'foe'},al=b.members.map((_,i)=>({who:'ally',i}));b.queue=z.turn==='foe'?[foeQ,...al]:[al[0],foeQ,...al.slice(1)];
  if(z.many)b.members.forEach((m)=>{m.techs=beatQuestTechsOf(m.sp).slice(0,z.many).map((t)=>t.id);});if(z.all)for(let r=1;r<60;r++){b.round=r;const p=beatQuestPredictFoe(b);if(p&&p.target==='all')break;} // many … 技の数(戦場が縮む)・all … 次の敵の攻撃が全員
  b.members.forEach((m)=>{if(z.ex)m.xq=.86;});if(z.long)b.members.forEach((m,i)=>{m.name=['かみなりごろう丸','もちもちだいふく','めだまおやぶん号'][i];});
  BEAT_QUEST_STORE.update((s)=>({battle:b,last:null,...(z.pick?{combo:{v:1,ex:{},found:z.known?BEAT_QUEST_COMBOS.map((c)=>c.id):[],seen:{}}}:{})}));
};
// 測る: それぞれのモンスターの見える割合(手前のモンスターの絵と札に隠れない割合)。上半分(顔のある方)も別に
const measure=(KK=2)=>{
  const F=document.querySelector('.bqp-field');if(!F)return null;const tr=document.querySelector('[data-mh-view-rotation="true"]')?1:0;
  const fr=F.getBoundingClientRect(),k=KK,W=Math.round(fr.width/k),H=Math.round(fr.height/k);
  const mask=(el)=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');const bf=el.classList.contains('bqfl');for(const im of el.querySelectorAll(bf?'.body>img.art':'img,canvas')){if(!bf&&getComputedStyle(im).visibility==='hidden')continue;const r=im.getBoundingClientRect(),nw=im.naturalWidth||im.width,nh=im.naturalHeight||im.height;if(!nw||!r.width)continue;const fit=getComputedStyle(im).objectFit;let w=r.width,h=r.height,l=r.left,t=r.top;if(fit==='contain'){const z=Math.min(w/nw,h/nh);l+=(w-nw*z)/2;t+=h-nh*z;w=nw*z;h=nh*z;}try{x.drawImage(im,(l-fr.left)/k,(t-fr.top)/k,w/k,h/k);}catch(_){}}
    const d=x.getImageData(0,0,W,H).data,m=new Uint8Array(W*H);let n=0,a=W,b=H,e=0,g=0;for(let i=0;i<m.length;i++)if(d[i*4+3]>90){m[i]=1;n++;const X=i%W,Y=(i/W)|0;a=Math.min(a,X);e=Math.max(e,X);b=Math.min(b,Y);g=Math.max(g,Y);}const q=el.getBoundingClientRect(),S0=Math.min(q.width,q.height);return{m,n,box:[a*k,b*k,e*k,g*k],foot:n?Math.round((q.bottom-fr.top-(g+1)*k)/S0*1000)/1000:null};};
  const vis=(el)=>el&&getComputedStyle(el).display!=='none'&&el.getBoundingClientRect().width>0;
  const mon=[['敵',document.querySelector('.bqp-foe-art')],...[2,1,0].map((i)=>['p'+i,document.querySelector('.bqp-allies .p'+i)])].filter(([,e])=>vis(e)).map(([n,e])=>({...mask(e),name:n,z:Number(getComputedStyle(e).zIndex)||0}));
  mon.sort((a,b)=>(a.name==='敵'?-1:a.z)-(b.name==='敵'?-1:b.z));
  const labs=[...document.querySelectorAll('.bqp-plate,.bqp-sub>.tag,.bqp-sub>.steps,.bqp-next,.bqp-order .bqv-order-icon,.bqp-pred>*,.bqp-pred .x>*')].filter((e)=>vis(e)&&!e.classList.contains('x')).map((e)=>{const r=e.getBoundingClientRect();return{n:(e.className||e.tagName).toString().slice(0,14),r:[r.left-fr.left,r.top-fr.top,r.right-fr.left,r.bottom-fr.top]};});
  const out={field:[Math.round(fr.width),Math.round(fr.height)],mon:{}};
  mon.forEach((M,i)=>{const by=(top)=>{const y1=M.box[1]/k,y2=M.box[3]/k,lim=top?y1+(y2-y1)*.55:y2+1;let n=0,h1=0,h2=0;for(let p=0;p<M.m.length;p++){if(!M.m[p])continue;const X=(p%W)*k,Y=((p/W)|0)*k;if(Y/k>lim)continue;n++;if(mon.slice(i+1).some((q)=>q.m[p]))h1++;else if(labs.some(({r})=>X>=r[0]&&X<=r[2]&&Y>=r[1]&&Y<=r[3]))h2++;}return[Math.round(h1/n*100),Math.round(h2/n*100)];};
    const hit=labs.filter(({r})=>{let c=0;for(let Y=Math.max(0,r[1]|0);Y<r[3];Y+=2)for(let X=Math.max(0,r[0]|0);X<r[2];X+=2)if(M.m[((Y/k)|0)*W+((X/k)|0)])c++;return c>8;}).map((l)=>l.n);
    out.mon[M.name]={box:M.box,foot:M.foot,area:Math.round(M.n*k*k/(fr.width*fr.height)*1000)/10,all:by(false),top:by(true),by:hit};});
  const A=mon.filter((m)=>m.name!=='敵'),E=mon.find((m)=>m.name==='敵');out.gap=E&&A.length?E.box[0]-Math.max(...A.map((m)=>m.box[2])):null;
  return out;};
// 編集元の CSS を読み、いま当たっている style と入れ替える(--live)
const LIVE=A.includes('--live')?['battle:BEAT_QUEST_POLISH_CSS','foe-look:BEAT_QUEST_FOE_STAGE_CSS','auto-ui:BQQ_BATTLE_CSS','fit:BQ_FIT_CSS','field:BEAT_QUEST_FIELD_CSS','ex-ui:BEAT_QUEST_EX_CSS'].map((x)=>{const [f,n]=x.split(':'),t=fs.readFileSync(ROOT+`/monster-hero/src/parts/39-beat-quest-${f}.jsx`,'utf8'),a=t.indexOf(`const ${n} = \``);const i=t.indexOf('`',a)+1;return [n,new Function('return `'+t.slice(i,t.indexOf('`;',i))+'`')()];}):null;
const liveCss=(L)=>{if(!L)return;const st=[...document.querySelectorAll('[data-beat-quest-battle] style')].find((x)=>x.textContent.includes('.bqp-party{'));if(!st)return;let t=st.dataset.was||(st.dataset.was=st.textContent);for(const [n,css] of L){const was=(0,eval)(n);t=t.split(was).join(css);}st.textContent=t;};
(async()=>{
  const srv=http.createServer((q,r)=>{const f=path.join(SITE,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(SITE)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':MIME[path.extname(f).toLowerCase()]||'application/octet-stream'});fs.createReadStream(f).pipe(r);}).listen(0);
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
    if(CSS)await page.addStyleTag({content:fs.readFileSync(CSS,'utf8')});
    await page.addStyleTag({content:'.bqp-field *{animation-duration:.001s!important;animation-iteration-count:1!important;transition:none!important}.bqv-turn-cue,.bqp-boss,[data-beat-quest-boss-intro],[data-event-story]{display:none!important}'});
    all[sz]={};
    if(KINDS){const sps=await page.evaluate(()=>[...Object.keys(ALL_PLAYER_MONSTERS),...Object.keys(BEAT_QUEST_EXTRA_MONS)]);for(const k of Object.keys(ST))delete ST[k];const [pi,pn]=opt('--part','0/1').split('/').map(Number);for(const x of sps.filter((_,i)=>i%pn===pi)){ST[x]={a:[x],f:x};ST[x+'+w']={a:[x],f:x,w:1};}}
    for(const [n,z] of Object.entries(ST)){if(ONLY&&!ONLY.split(',').includes(n))continue;
      try{if(z.boss||z.pick){await page.evaluate(()=>BEAT_QUEST_STORE.update(()=>({battle:null,last:null})));await page.waitForTimeout(250);}await page.evaluate(setState,z);await page.waitForSelector('.bqp-field',{timeout:9000});if(rot&&!(await page.evaluate(()=>RHYTHM_VIEW_ROTATION.active()))){await page.evaluate(()=>applyForcedRotation(true));await page.waitForTimeout(700);if(!(await page.evaluate(()=>RHYTHM_VIEW_ROTATION.active())))errs.push('回らない');}await page.waitForTimeout(z.boss?1500:KINDS?120:450);await page.evaluate(liveCss,LIVE);
        await page.waitForFunction(()=>[...document.querySelectorAll('.bqp-field img')].every((x)=>x.complete&&x.naturalWidth),null,{timeout:5000}).catch(()=>{});
        for(let i=0;i<3;i++)if(!(await close()))break;
        if(z.pick){await page.waitForTimeout(1500);for(let i=0;i<z.pick;i++){await page.evaluate((k)=>document.querySelectorAll('[data-beat-quest-ex-pick]')[k]?.click(),i);await page.waitForTimeout(120);}await page.waitForTimeout(500);if(z.why){await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw new Error('x');};document.querySelector('[data-beat-quest-ex-fire]')?.click();});await page.waitForTimeout(900);}if(PATCH&&TAG!=='now')await page.evaluate(PATCH);await page.waitForTimeout(200);}
        // 絵が全部描けるまで待つ(染めた体・持った武器は後から焼き上がる)
        const drawn=await page.waitForFunction(()=>{const ok=(im)=>{const w=im.naturalWidth||im.width,h=im.naturalHeight||im.height;if(!w||!h||(im.tagName==='IMG'&&!im.complete))return false;const c=document.createElement('canvas');c.width=c.height=24;const x=c.getContext('2d');x.drawImage(im,0,0,24,24);return x.getImageData(0,0,24,24).data.some((v,i)=>i%4===3&&v>60);};const L=[...document.querySelectorAll('.bqp-allies .f,.bqx-s .who,.bqp-foe-art')];return L.length&&L.every((e)=>[...e.querySelectorAll('img,canvas:not(.puppet)')].some(ok));},null,{timeout:KINDS?1500:12000,polling:150}).then(()=>true,()=>false);if(!drawn)errs.push(n+' 絵が出きらない');await page.waitForTimeout(KINDS?60:500);
        if(A.includes('--act')){for(const [q,w] of [['ally',0],['foe',1]]){const r=await page.evaluate(async([q])=>{const b=BEAT_QUEST_STORE.get().battle,now=beatQuestTurnNow(b);let id=null;if(now.who==='ally'){const m=b.members[now.i];id=m.techs.find((x)=>{const t=beatQuestTechById(m.sp,x,m);return t&&beatQuestTechCost(t)<=m.guts;});}const R=Math.random;Math.random=()=>.999;try{await beatQuestTurnDone({judgments:{MARVELOUS:30,GREAT:6,MISS:4},fullCombo:false,cleared:true,precise:12},{turn:true,techId:id});}finally{Math.random=R;}return id;},[q]);const t0=Date.now();for(const ms of [500,1100,1500]){await page.waitForTimeout(Math.max(0,ms-(Date.now()-t0)));await page.screenshot({path:path.join(OUT,`act-${n}-${q}-${ms}-${sz}-${TAG}.jpg`),type:'jpeg',quality:85});}await page.waitForFunction(()=>!document.querySelector('[data-beat-quest-scene],[data-beat-quest-total]'),null,{timeout:9000}).catch(()=>{});await page.waitForTimeout(400);}continue;}
        if(SHOT)await page.screenshot({path:path.join(OUT,`${n}-${sz}-${TAG}.jpg`),type:'jpeg',quality:88});all[sz][n]=rot?null:await page.evaluate(measure,KINDS?1:2);
      }catch(e){errs.push(n+' '+String(e).slice(0,160));}}
    if(errs.length)console.log(sz,'エラー',JSON.stringify(errs.slice(0,5)));await ctx.close();}));
  fs.writeFileSync(path.join(OUT,`m-${TAG}.json`),JSON.stringify(all));
  for(const [sz,o] of Object.entries(all))for(const [n,m] of Object.entries(o)){if(!m){console.log(sz,n,'測れず');continue;}console.log(sz.padEnd(9),n.padEnd(10),m.field.join('x'),'間',m.gap,Object.entries(m.mon).map(([k,v])=>`${k}[重${v.all[0]} 札${v.all[1]}|上 重${v.top[0]} 札${v.top[1]}${v.by.length?' '+v.by.map((s)=>s.replace('bqv-order-icon','顔').replace('bqp-','')).join('+'):''}] ${v.box[2]-v.box[0]}x${v.box[3]-v.box[1]}`).join('  '));}
  await br.close();srv.close();
})();
