// 粗い試算: 6案を芯の写し(読み込みの中だけ差し替え)で回す。node sim.js <助手> <案> <回す|上手> <設定json> <育成数>
const fs=require('fs'),path=require('path'),Module=require('module');const T=require('path').resolve(__dirname,'../../../tools/success')+'/';
const {CORE,loadDeps,depsFor}=require(T+'load');const bl=require('../../../tools/masmon-battle/load.js');
let src=fs.readFileSync(CORE,'utf8');const rep=(a,b)=>{if(src.split(a).length!==2)throw 'rep '+a;src=src.replace(a,b)};
rep('const gatherOf = (s) => {',`const gatherOf = (s) => { const mk=s.mk; const c=gather0(mk&&mk.src?{...s,turn:mk.src}:s);
 if(mk&&mk.only){for(const k of Object.keys(c))c[k].members=[];}
 if(mk&&mk.add){const ck=cardKey('train',mk.stat);for(const k of Object.keys(c))if(k!==ck)c[k].members=c[k].members.filter(i=>!mk.add.includes(i));for(const i of mk.add)if(!c[ck].members.includes(i))c[ck].members.push(i);c[ck].members.sort((a,b)=>a-b);} return c; };
 const gather0 = (s) => {`);
for(const [a,b] of JSON.parse(process.env.MH_TUNE||'[]'))rep(a,b);
const m=new Module(CORE,module);m.filename=CORE;m.paths=Module._nodeModulePaths(path.dirname(CORE));m._compile(src,CORE);const SUC=m.exports.create(depsFor(loadDeps()));
const {engine,catalog}=bl.load();const GAME=require(T+'game-fight.js').makeGameFight(catalog);
const K=['life','pow','wise','hit','eva','tough'];const SP=['Mocchi','Golem','Tiger','Pixie'];
const REAL={B:{sum:2600,techs:4,loy:70,pop:40},A:{sum:3400,techs:6,loy:80,pop:55}};
const AT=require(process.env.MH_ASSIST||require('path').resolve(__dirname,'../../../monster-hero/data/monhero-success-assist.js'));
// 編成: weak=はじめから居る子6体 / mid=育て終えた子らしい6体 / strong=よく育った6体(育てる子の得意に合う) / sharp=1つの能力に寄せた6体
const TV=JSON.parse(process.env.MH_TEAM||'null')||{mid:[1000,860,860,640,500,440],strong:[3500,2800,2200,1200,900,800],sharp:[6000,3500,2500,900,800,700]};
const SPS=['Undine','Mocchi','Golem','Pixie','Tiger','Kyubi'];
const spend=(pts,ids)=>{const o=[];for(const id of ids){if(o.length>=8)break;const a=AT.BY_ID?AT.BY_ID[id]:AT.LIST.find(x=>x.id===id);const n=Math.min(a.max,Math.floor(pts/a.pt));if(n>0){o.push({id,n,lv:n});pts-=n*a.pt}}return o};
const mk1=(x,i,order,v,asst)=>{const st={};order.forEach((k,j)=>{st[k]=v[j]});const o={kind:'raised',species:x,name:'箱'+(i+1),stats:st,lv:40,loy:90,pop:80,techs:SUC.techsOf(x).slice(0,8).map(t=>t.id)};o.assists=asst(o,order);return o};
const ptsOf=o=>{const s=SUC.newRun({id:'p',species:'Mocchi',aid:'mua',team:[{...o,assists:[]}],assistFit:true});return AT.pointsOf(s.team[0].power)};
const teamOf=(rk,species,seed)=>{
 if(rk==='weak')return SPS.map(x=>({kind:'base',species:x}));
 const top=SUC.top3Of(SUC.newRun({id:'q',species,aid:'mua',team:[]}).stats,species);const rest=K.filter(k=>!top.includes(k));const rot=(a,n)=>a.map((_,i)=>a[(i+n)%a.length]);
 const A2=[['kizuna',20],['hirameki',10],['ninzu',15],['sokoji',10],['shuugou',15],['hitonatsu',10],['genkai',10],['atooshi',15]].map(([id,n])=>({id,n,lv:n}));
 const A3=(o,od)=>[['kun'+od[0],15],['kun'+od[1],15],['aidkeisho',1],['aidtrust',25],['trainlv',2],['hirameki',10],['kizuna',8]].map(([id,n])=>({id,n,lv:n}));
 // 能力は本番の記録の例(2026-12-22 窓口): ふつう=β3 まんなか3件の平均 / 強い=β3 の1位と2位を3体ずつ / 尖った=β2 の上位2件の平均を6体とも同じ能力に
 if(rk==='mid')return SPS.map((x,i)=>mk1(x,i,[...rot(top,i%3),...rot(rest,i)],[1385,1111,1027,660,492,293],A3));
 if(rk==='strong')return SPS.map((x,i)=>mk1(x,i,[...rot(top,i%3),...rot(rest,i)],i%2?[2578,2453,1838,1631,999,732]:[5172,2793,2441,999,842,840],()=>A2));
 return SPS.map((x,i)=>mk1(x,i,[...top,...rest],[10332,5838,2826,1173,830,770],()=>A2))};
const perms=n=>n<=1?[[0]]:perms(n-1).flatMap(p=>Array.from({length:n},(_,i)=>[...p.slice(0,i),n-1,...p.slice(i)]));const P=[0,1,2,3,4].map(n=>n?perms(n):[]);
function run(species,rk,aid,plan,smart,cfg,seed){
 let s=SUC.newRun({id:`a3-${species}-${rk}-${seed}`,species,aid,team:teamOf(rk,species,seed),aidBondLv:3,assistFit:true,hpAssist3:true,rankBeta3:true,rankBeta4:process.env.MH_B4==='1',...(plan==='own'?(aid==='atsu'?{atsuArrange3:true}:aid==='mua'?{aidSkill3:true,muaHalf:true}:aid==='kiki'?{aidSkill3:true}:{aidSkill2:true}):{})});
 let r=(seed*2654435761+7)>>>0;const rnd=()=>{r=(r*1103515245+12345)&0x7fffffff;return r/0x7fffffff};let lastUse=null;const o={max:0,used:0,rest:0,fail:0,train:0,by:{}};
 const top3=SUC.top3Of(s.stats,species);const fight=()=>{const f=GAME.msxR3Fight(engine,SUC,{s,nick:''});lastUse=f?f.use:null;return!!(f&&f.won)};
 let sheet=null,sheetN=0,look=null,lookP='',lastHelp=-9,allN=0,arrT=0,callP='';let step=0,planStat=null,block=null,prev=[],chain=0,helped=new Set(),fav=0,guest=-1,seat=0,rot=0,nTrain=0,guard=0;
 const byBond=()=>[0,1,2,3,4,5].sort((a,b)=>s.bond[b]-s.bond[a]||a-b);
 while(!s.over&&guard++<260){
  if(s.battle){const opps=SUC.opponents(s),w=[];for(let j=0;j<opps.length;j++){const x=fight();w.push(x);if(!x)break}s=SUC.settle(s,w,lastUse).state;if(s.mealReady&&!s.over){const q=SUC.mealOpts(s);if(q[0])s=SUC.meal(s,q[0]).state}continue}
  {const e=SUC.storyDue(s);if(e!==null){const q=rnd()<.5?'a':'b';const f=cfg.c&&cfg.c[e-1];s=SUC.storyStep(s,f&&f!=='_'?f:q).state}}
  if(!s.battle){try{const e=SUC.events.open(s,'start');if(e&&e.out&&e.out.ev){const id=JSON.stringify(e.out.ev).match(/\.uq\./)?'uq':'';if(id)o.uq=(o.uq||0)+1;const c=SUC.events.pick(e.state,rnd()<.5?'a':'b');s=c&&c.state?c.state:e.state}else if(e&&e.state)s=e.state}catch(e){o.err=(o.err||0)+1}}
  delete s.mk;const mk={};const at=(x)=>SUC.peek({...s,mk:x});let vw=SUC.peek(s),a;
  const sort=(v)=>K.map(k=>({k,c:v.cards['train:'+k]})).sort((p,q)=>(q.c.members.length-p.c.members.length)||((top3.indexOf(q.k)<0?-1:3-top3.indexOf(q.k))-(top3.indexOf(p.k)<0?-1:3-top3.indexOf(p.k))));
  const worth=(x,k)=>{const p=SUC.preview(x?{...s,mk:x}:s,{kind:'train',stat:k});let t=0;if(p&&p.gain)for(const q in p.gain)t+=Math.min(p.gain[q],Math.max(0,SUC.statCapOf(s,q)-s.stats[q]));return t};const bestG=x=>K.map(k=>({k,g:worth(x?x(k):null,k)})).sort((a,b)=>b.g-a.g)[0];
  const best=v=>smart?bestG().k:sort(v||vw)[0].k;const usual=()=>smart||rnd()<.6?best():top3[Math.floor(rnd()*3)];
  const frac=s.hp/s.hpMax;const cup=vw.cups.find(c=>c.entry.ok);
  if(vw.can.includes('cond'))a={kind:'cond'};else if(vw.can.includes('retry'))a={kind:'retry'};else if(vw.can.includes('clinic'))a={kind:'clinic'};
  else{
   if(plan==='own'&&aid==='erubin'){const q=SUC.a2Trouble(s);if(q&&q.ok&&frac>.3){s=SUC.a2Help(s).state;o.used++;vw=SUC.peek(s)}}
   const lowLine=plan==='own'&&aid==='erubin'&&smart&&(s.a2.f||[]).length?.2:(plan==='favor'||plan==='favor2')&&smart&&fav>0?.2:.35;
   const cupR=rnd(),goCup=cup&&cupR<(smart&&plan!=='off'?.15:.15);
   if(plan==='favor2'&&s.turn%(cfg.every||3)===0&&frac>.3){let i=[0,1,2,3,4,5].find(i=>!helped.has(i));if(i===undefined){helped=new Set();i=0}helped.add(i);fav=Math.min(6,fav+1);o.used++;s.hp-=cfg.cost;s.bond[i]=Math.min(100,s.bond[i]+cfg.bond);guest=i;if(cfg.flat){const k=s.team[i].top[0];s.stats[k]=Math.min(SUC.statCapOf(s,k),s.stats[k]+cfg.flat)}seat=(cfg.stay||1);if(helped.size===6&&allN<(cfg.all??1)){allN++;o.big=1}}
   if(plan==='favor'&&s.turn%cfg.every===0&&frac>.4){const i=helped.size<6?[0,1,2,3,4,5].find(i=>!helped.has(i)):-1;if(i>=0&&(smart||rnd()<.6)){s.hp-=cfg.cost;helped.add(i);fav++;o.used++;s.bond[i]=Math.min(100,s.bond[i]+cfg.bond)}}
   if(plan==='table'&&(guest<0||s.turn>=seat)){seat=s.turn+4;for(let i=0;i<6;i++)s.bond[i]=Math.min(100,s.bond[i]+cfg.bond);const bb=byBond();guest=smart?(bb.find(i=>s.bond[i]<80&&s.bond[i]>=80-32)??bb[0]):(rot++%6);o.used++}
   const rest=frac<lowLine,play=!rest&&s.stress>=60;
   if(plan==='timetable'){const sl=s.turn%4;
     if(sl===3&&cfg.per===8)a=s.stress>=45?{kind:'play'}:{kind:'rest'};else if(smart&&sl===3&&(frac<.75||s.stress>=45))a=s.stress>=45?{kind:'play'}:{kind:'rest'};
     else if(rest)a={kind:'rest'};else if(play)a={kind:'play'};
     else{mk.only=1;const n=cfg.per===8?1:cfg.per;const one=[[0,1,2],[2,3],[4,5],[]],oneP=[[0,1],[2,3],[4,5],[]];const groups=n===1?(smart?oneP:oneP):smart?[[0,1,2,3],[2,3,4,5],[4,5,0,1],[]]:[[0,1,2],[3,4,5],[0,1,2],[3,4,5]];mk.add=cfg.per===8?[[0,1,2],[3,4,5],[0,3],[]][sl]:(n===2||n===1)?groups[sl]:groups[sl].slice(0,3);mk.stat=top3[sl%3];a={kind:'train',stat:mk.stat}}
   }else if(plan==='stairs'){const isRest=rest||(smart&&step<=1&&frac<.6);
     if(isRest||play){a={kind:isRest?'rest':'play'};if(smart)step=Math.min(cfg.calls.length-1,step+1);else step=0}
     else if(goCup)a={kind:'cup',id:cup.id};
     else{const n=cfg.calls[step];mk.stat=top3[nTrain%(smart?2:3)];const bb=byBond();mk.add=bb.slice(0,n);a={kind:'train',stat:mk.stat};if(step===cfg.calls.length-1){o.used++;step=0}else step++}
   }else if(plan==='read4'){
     if(!block||!block.length)block=[s.turn,s.turn+1,s.turn+2,s.turn+3].filter(t=>t<=46);
     if(rest||play||goCup){let src=block[0];if(smart){src=block.slice().sort((x,y)=>{const f=t=>{const v=at({src:t});return Math.max(...K.map(k=>v.cards['train:'+k].mult||0))};return f(x)-f(y)})[0]}block=block.filter(t=>t!==src);chain=0;prev=[];a=rest?{kind:'rest'}:play?{kind:'play'}:{kind:'cup',id:cup.id}}
     else{const B=block.map(t=>{const v=at({src:t});return K.map(k=>({k,m:v.cards['train:'+k].mult||(1+v.cards['train:'+k].add)*(1+v.cards['train:'+k].tag),mem:v.cards['train:'+k].members})).sort((x,y)=>y.m-x.m).slice(0,smart?4:1)});
       let bv=-1,pick=null;const ps=smart?P[block.length]:[block.map((_,i)=>i)];
       for(const p of ps){const go=(d,pv,ch,sum,first)=>{if(d===p.length){if(sum>bv){bv=sum;pick=first}return}for(const c of B[p[d]]){const l=c.mem.some(i=>pv.includes(i));const nc=l?Math.min(3,ch+1):0;go(d+1,c.mem,nc,sum+c.m*(1+cfg.link*nc),first||{b:p[d],c,nc})}};go(0,prev,chain,0,null)}
       mk.src=block[pick.b];mk.mul=1+cfg.link*pick.nc;chain=pick.nc;prev=pick.c.mem;block=block.filter((_,i)=>i!==pick.b);a={kind:'train',stat:pick.c.k};if(chain)o.used++}
   }else if(plan==='call'){ // 4ターンごと(per があれば期に per 回)に、呼ぶ日と子を先に書く
     if(!sheet||s.turn>=sheet.end){const pk=vw.period.key;if(callP!==pk){callP=pk;sheetN=0}
       if(!cfg.per||sheetN<cfg.per){sheetN++;const bb=byBond();let q=0;let pool=bb,bk=null;if(smart){let top=-1;for(const k of K){const l=[0,1,2,3,4,5].map(i=>({i,g:worth({only:1,add:[i],stat:k},k)})).sort((x,y)=>y.g-x.g);const m=l.slice(0,Math.max(...cfg.calls)).map(x=>x.i);const g=worth({only:1,add:m,stat:k},k);if(g>top){top=g;bk=k;pool=l.map(x=>x.i)}}}
         sheet={end:s.turn+cfg.calls.length,d:cfg.calls.map((n,j)=>{const m=pool.slice(q,q+n);q+=n;return n?{t:s.turn+j,m,k:bk||top3[Math.floor(rnd()*3)]}:null}).filter(Boolean)}}
       else sheet={end:99,d:[]};if(sheet.end===99)sheet.end=s.turn+1}
     const d=sheet.d.find(x=>x.t===s.turn);const nx=sheet.d.find(x=>x.t===s.turn+1);
     if(d&&!rest&&!play&&smart&&bestG().g>worth({add:d.m,stat:d.k},d.k)*1.02)a={kind:'train',stat:best()};
     else if(d&&!rest&&!play){mk.add=d.m;mk.stat=d.k;a={kind:'train',stat:d.k};o.used++}
     else if(rest||(smart&&nx&&frac<.5))a={kind:'rest'};else if(play)a={kind:'play'};else if(goCup)a={kind:'cup',id:cup.id};else a={kind:'train',stat:usual()};
   }else if(plan==='look'){ // 期に1回、3ターン先まで見る。gain>1 なら1日だけ「勝負」
     const pk=vw.period.key,left=vw.period.left;const val=t=>{if(smart){const b=bestG(()=>({src:t}));return{k:b.k,n:0,m:b.g}}const v=t===s.turn?vw:at({src:t});return K.map(k=>({k,n:v.cards['train:'+k].members.length,m:v.cards['train:'+k].mult||(1+v.cards['train:'+k].add)*(1+v.cards['train:'+k].tag)})).sort((x,y)=>smart?y.m-x.m:y.n-x.n||y.m-x.m)[0]};
     if(lookP!==pk&&!look&&left>=3&&(!smart||frac>.5||left<=4)){lookP=pk;const ts=[s.turn,s.turn+1,s.turn+2].map(t=>({t,...val(t)}));const best=ts.slice().sort((x,y)=>smart?y.m-x.m:y.n-x.n||y.m-x.m)[0];const worst=ts.slice().sort((x,y)=>x.m-y.m)[0];look={end:s.turn+2,best,worst,ts};o.used++}
     if(look&&s.turn>look.end)look=null;const isB=look&&look.best.t===s.turn;const L=look&&look.ts.find(x=>x.t===s.turn);
     if(isB&&!rest){a={kind:'train',stat:look.best.k};mk.mul=cfg.gain||1;if(cfg.fl)mk.fl=cfg.fl}
     else if(rest||(smart&&look&&look.worst.t===s.turn&&frac<.65))a={kind:'rest'};else if(play||(smart&&look&&look.worst.t===s.turn&&s.stress>=40))a={kind:'play'};
     else if(goCup)a={kind:'cup',id:cup.id};else{a={kind:'train',stat:L?L.k:usual()};if(L&&cfg.each)mk.mul=cfg.each}
   }else if(plan==='own'&&aid==='sorashido'){
     const p=SUC.a2Plan(s);if(p.ok&&p.days.length===4){const t=p.days[3];let k=top3[Math.floor(rnd()*3)],m2=byBond().slice(0,2);if(smart){let top=-1;for(const kk of K){const l=[0,1,2,3,4,5].map(i=>({i,g:worth({only:1,add:[i],stat:kk},kk)})).sort((x,y)=>y.g-x.g);const q=l.slice(0,2).map(x=>x.i);const g=worth({only:1,add:q,stat:kk},kk);if(g>top){top=g;k=kk;m2=q}}}
       const w=SUC.a2Write(s,[{t,k,m:m2}]);if(!w.out.ok)throw 'write';s=w.state}
     const d=SUC.a2Today(s)[0];const nx=(s.a2.w||[]).some(w=>w.t===s.turn+1);
     if(rest||(smart&&nx&&frac<.5))a={kind:'rest'};else if(play)a={kind:'play'};else if(d&&!smart)a={kind:'train',stat:d.k};else if(!d&&goCup)a={kind:'cup',id:cup.id};else a={kind:'train',stat:usual()};
   }else if(plan==='own'&&aid==='kyuko'){
     let v=SUC.a2See(s);if(v.ok&&(!smart||frac>.5||vw.period.left<=4)){s=SUC.a2Look(s).state;v=SUC.a2See(s);const val=b=>K.map(k=>({t:b.t,k,n:b.cards[k].length,m:smart?worth({src:b.t},k):SUC.peek({...s,turn:b.t}).cards['train:'+k].mult})).sort((x,y)=>smart?y.m-x.m:y.n-x.n||y.m-x.m)[0];const L=v.boards.map(val);const srt=L.slice().sort((x,y)=>smart?y.m-x.m:y.n-x.n||y.m-x.m);s=SUC.a2Bet(s,srt[0].t,srt[0].k).state;look={L,worst:srt[2].t}}
     const bt=s.a2.l&&s.a2.l.b===s.turn?s.a2.l.k:null;const on=s.a2.l?look:null;const h=on&&on.L.find(x=>x.t===s.turn);
     if(rest||(smart&&on&&on.worst===s.turn&&frac<.65&&!bt))a={kind:'rest'};else if(play&&!bt)a={kind:'play'};else if(bt)a={kind:'train',stat:bt};else if(goCup)a={kind:'cup',id:cup.id};else a={kind:'train',stat:h?h.k:usual()};
   }else if(plan==='own'){const cd=['mua','kiki'].includes(aid)?SUC.ax3Can(s):null;const ok=cd&&cd.ok;
     if(aid==='kiki'&&smart&&!cfg.easy){if(ok)a={kind:'train',stat:best(),ax:true};else if(frac<.35||(cd&&s.hp<cd.line&&s.hp+s.hpMax*.7>=cd.line&&frac<.6))a={kind:'rest'};else if(play)a={kind:'play'};else a={kind:'train',stat:best()}}
     else if(aid==='mua'&&smart){if(rest)a={kind:'rest'};else if(ok)a={kind:'train',stat:best(),ax:true};else if(s.stress>=35)a={kind:'play'};else a={kind:'train',stat:best()}}
     else if(rest)a={kind:'rest'};else if(play)a={kind:'play'};else if(goCup)a={kind:'cup',id:cup.id};
     else{a={kind:'train',stat:usual(),...(ok?{ax:true}:{})}}
     if(a.kind==='train'&&aid==='atsu'&&SUC.arrLeft(s)>0){const g=k=>{const p=SUC.preview(s,{kind:'train',stat:'pow',arr:[k,...K.filter(x=>x!==k).slice(0,2)]});return p&&p.gain?p.gain[k]||0:0};const b3=()=>K.slice().sort((x,y)=>g(y)-g(x)).slice(0,3);const big=sort(vw)[0];const late=['pro','final'].includes(vw.period.key);
       if(smart?(big.c.members.length>=4||(late&&big.c.members.length>=3)||(vw.period.key==='final'&&vw.period.left<=SUC.arrLeft(s))):arrT<3){if(smart)a.stat=big.k;a.arr=b3();if(SUC.arrCallOk(s)){const z=[0,1,2,3,4,5].filter(i=>!big.c.members.includes(i));if(z.length)a.call=z[0]}arrT++}}
     if(a.ax||a.arr)o.used++;
   }else{
     if(rest)a={kind:'rest'};else if(play)a={kind:'play'};else if(goCup)a={kind:'cup',id:cup.id};
     else{a={kind:'train',stat:usual()};
       if(plan==='table'&&s.turn-(seat-4)<(cfg.stay||4)){mk.add=[guest];const c=K.map(k=>({k,n:new Set([...vw.cards['train:'+k].members,guest]).size})).sort((x,y)=>y.n-x.n)[0];if(smart)a.stat=c.k;mk.stat=a.stat}
       if(plan==='favor'){const f=vw.cards['train:'+a.stat].fail||0;if(helped.size===6&&fav>=0&&(smart||true)){mk.add=[0,1,2,3,4,5];mk.stat=a.stat=top3[0];if(!cfg.again)helped.add(9);else helped=new Set();o.all=(o.all||0)+1}if(f>.05&&fav>0){mk.save=1;}}
       if(plan==='favor2'){if(seat>0){mk.add=[guest];const c=K.map(k=>({k,n:new Set([...vw.cards['train:'+k].members,guest]).size})).sort((x,y)=>y.n-x.n)[0];if(smart)a.stat=bestG(k=>({add:[guest],stat:k})).k;else if(rnd()<.6)a.stat=c.k;mk.stat=a.stat;seat--}
         if(o.big&&cfg.gift){K.forEach(k=>{s.stats[k]=Math.min(SUC.statCapOf(s,k),s.stats[k]+cfg.gift)});o.big=0}
         if(o.big&&(!smart||frac>.4)){mk.add=byBond().slice(0,cfg.big||6);mk.stat=a.stat=smart?bestG(k=>({add:[0,1,2,3,4,5],stat:k})).k:top3[0];o.big=0}if((vw.cards['train:'+a.stat].fail||0)>.05&&fav>0)mk.save=1}
       if(plan==='book'){if(nTrain%3===2&&(smart||rnd()<.5)){mk.mul=cfg.mul;o.used++}}}
   }}
  if(a.kind==='train')nTrain++;
  s.mk=mk;let x=SUC.act(s,a);if(!x.out.ok){delete s.mk;x=SUC.act(s,{kind:'rest'})}s=x.state;delete s.mk;
  if(s.dsEv){const c=SUC.dscChoices(s);if(c.length){const p=c.map(x=>typeof x==='string'?x:x.key);s=SUC.dscChoose(s,p.includes('trust')?'trust':p[0]).state}}
  if(mk.fl&&['ok','great'].includes(x.out.result)){const k=a.stat;const z=Math.min(SUC.statCapOf(s,k),s.stats[k]+mk.fl);o.bet=(o.bet||0)+1;s.stats[k]=z}
  if(mk.save&&x.out.result==='ok'&&fav>0&&rnd()<.35)fav--;
  if(s.last){if(s.last.kind==='rest')o.rest++;if(s.last.kind==='train'){o.train++;if(s.last.res==='fail')o.fail++;if(['ok','great'].includes(s.last.res)){const n=s.last.members.length;const g=Object.values(x.out.gain||{}).reduce((t,v)=>t+v,0);o.max=Math.max(o.max,g);const b=o.by[n]||(o.by[n]=[0,0]);b[0]++;b[1]+=g}}}
  if(s.last&&['train','shugyo'].includes(s.last.kind))s=SUC.react(s,SUC.reactOf(s)?'praise':null).state;
  if(SUC.issaComes(s))s=SUC.issa(s,'none').state;s=SUC.endTurn(s).state;}
 s=SUC.autoPts(s).state;return{power:SUC.evaluate(s).power,...o}}
const [,,aid,plan,mode,cfg,n,teams]=process.argv;const C=JSON.parse(cfg||'{}');const N=+n||10;
for(const rk of (teams||'weak,mid,strong,sharp').split(',')){const R=[];for(const sp of SP)for(let i=1;i<=N;i++)R.push(run(sp,rk,aid,plan,mode==='上手',C,i));
 const av=k=>R.reduce((t,x)=>t+(x[k]||0),0)/R.length;const ps=R.map(x=>x.power).sort((a,b)=>a-b);const by={};R.forEach(x=>Object.entries(x.by).forEach(([k,v])=>{const b=by[k]||(by[k]=[0,0]);b[0]+=v[0];b[1]+=v[1]}));
 console.log(JSON.stringify({rk,aid,plan,mode,cfg:C,n:R.length,mean:Math.round(av('power')),p95:Math.round(ps[Math.floor(ps.length*.95)]),max:Math.round(av('max')),maxTop:Math.max(...R.map(x=>x.max)),uq:+av('uq').toFixed(1),err:+av('err').toFixed(1),used:+av('used').toFixed(1),rest:+av('rest').toFixed(1),by:Object.fromEntries(Object.entries(by).map(([k,v])=>[k,[+(v[0]/R.length).toFixed(1),Math.round(v[1]/v[0])]]))}))}
if(process.env.SHOW)console.log(JSON.stringify(['mid','strong','sharp'].map(r=>{const t=teamOf(r,'Mocchi',1)[0];return[r,ptsOf(t),t.assists]})));
