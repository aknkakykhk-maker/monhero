// 粗い試算: 6案を芯の写し(読み込みの中だけ差し替え)で回す。node sim.js <助手> <案> <回す|上手> <設定json> <育成数>
const fs=require('fs'),path=require('path'),Module=require('module');const T=require('path').resolve(__dirname,'../../../tools/success')+'/';
const {CORE,loadDeps,depsFor}=require(T+'load');const bl=require('../../../tools/masmon-battle/load.js');
let src=fs.readFileSync(CORE,'utf8');const rep=(a,b)=>{if(src.split(a).length!==2)throw 'rep '+a;src=src.replace(a,b)};
rep('const gatherOf = (s) => {',`const gatherOf = (s) => { const mk=s.mk; const c=gather0(mk&&mk.src?{...s,turn:mk.src}:s);
 if(mk&&mk.only){for(const k of Object.keys(c))c[k].members=[];}
 if(mk&&mk.add){const ck=cardKey('train',mk.stat);for(const k of Object.keys(c))if(k!==ck)c[k].members=c[k].members.filter(i=>!mk.add.includes(i));for(const i of mk.add)if(!c[ck].members.includes(i))c[ck].members.push(i);c[ck].members.sort((a,b)=>a-b);} return c; };
 const gather0 = (s) => {`);
rep("const x = rng(); const res = x < pS ? 'sab'","const x = rng(); const res = s.mk && s.mk.save && x >= pS && x < pS + pF ? 'ok' : x < pS ? 'sab'");
rep("* pol.gain * ageOf(s) * R.mult *","* (s.mk && s.mk.mul || 1) * pol.gain * ageOf(s) * R.mult *");
const m=new Module(CORE,module);m.filename=CORE;m.paths=Module._nodeModulePaths(path.dirname(CORE));m._compile(src,CORE);const SUC=m.exports.create(depsFor(loadDeps()));
const {engine,catalog}=bl.load();const GAME=require(T+'game-fight.js').makeGameFight(catalog);
const K=['life','pow','wise','hit','eva','tough'];const SP=['Mocchi','Golem','Tiger','Pixie'];
const REAL={B:{sum:2600,techs:4,loy:70,pop:40},A:{sum:3400,techs:6,loy:80,pop:55}};
const teamOf=(rk,asst)=>{const p=REAL[rk];return['Undine','Mocchi','Golem','Pixie','Tiger','Kyubi'].map((x,i)=>{const st={};K.forEach((k,j)=>{st[k]=Math.round(p.sum/6*(0.7+((i+j)%4)*0.2))});return{kind:'raised',species:x,name:'箱'+(i+1),stats:st,lv:30,loy:p.loy,pop:p.pop,techs:SUC.techsOf(x).slice(0,p.techs).map(t=>t.id),...(asst?{assists:asst.map(a=>({...a}))}:{})}})};
const perms=n=>n<=1?[[0]]:perms(n-1).flatMap(p=>Array.from({length:n},(_,i)=>[...p.slice(0,i),n-1,...p.slice(i)]));const P=[0,1,2,3,4].map(n=>n?perms(n):[]);
function run(species,rk,aid,plan,smart,cfg,seed){
 let s=SUC.newRun({id:`a3-${species}-${rk}-${seed}`,species,aid,team:teamOf(rk,cfg.asst),aidBondLv:3,assistFit:true,hpAssist3:true,...(plan==='own'?(aid==='atsu'?{atsuArrange3:true}:aid==='mua'?{aidSkill3:true,muaHalf:true}:{aidSkill3:true}):{})});
 let r=(seed*2654435761+7)>>>0;const rnd=()=>{r=(r*1103515245+12345)&0x7fffffff;return r/0x7fffffff};let lastUse=null;const o={used:0,rest:0,fail:0,train:0};
 const top3=SUC.top3Of(s.stats,species);const fight=()=>{const f=GAME.msxR3Fight(engine,SUC,{s,nick:''});lastUse=f?f.use:null;return!!(f&&f.won)};
 let sheet=null,sheetN=0,look=null,lookP='',lastHelp=-9,allN=0,arrT=0,callP='';let step=0,planStat=null,block=null,prev=[],chain=0,helped=new Set(),fav=0,guest=-1,seat=0,rot=0,nTrain=0,guard=0;
 const byBond=()=>[0,1,2,3,4,5].sort((a,b)=>s.bond[b]-s.bond[a]||a-b);
 while(!s.over&&guard++<260){
  if(s.battle){const opps=SUC.opponents(s),w=[];for(let j=0;j<opps.length;j++){const x=fight();w.push(x);if(!x)break}s=SUC.settle(s,w,lastUse).state;if(s.mealReady&&!s.over){const q=SUC.mealOpts(s);if(q[0])s=SUC.meal(s,q[0]).state}continue}
  if(SUC.storyDue(s)!==null)s=SUC.storyStep(s,rnd()<.5?'a':'b').state;
  delete s.mk;const mk={};const at=(x)=>SUC.peek({...s,mk:x});let vw=SUC.peek(s),a;
  const sort=(v)=>K.map(k=>({k,c:v.cards['train:'+k]})).sort((p,q)=>(q.c.members.length-p.c.members.length)||((top3.indexOf(q.k)<0?-1:3-top3.indexOf(q.k))-(top3.indexOf(p.k)<0?-1:3-top3.indexOf(p.k))));
  const best=v=>sort(v||vw)[0].k;const usual=()=>smart||rnd()<.6?best():top3[Math.floor(rnd()*3)];
  const frac=s.hp/s.hpMax;const cup=vw.cups.find(c=>c.entry.ok);
  if(vw.can.includes('cond'))a={kind:'cond'};else if(vw.can.includes('retry'))a={kind:'retry'};else if(vw.can.includes('clinic'))a={kind:'clinic'};
  else{
   const lowLine=(plan==='favor'||plan==='favor2')&&smart&&fav>0?.2:.35;
   const cupR=rnd(),goCup=cup&&cupR<(smart&&plan!=='off'?.15:.15);
   if(plan==='favor2'&&s.turn%(cfg.every||3)===0&&frac>.3){let i=[0,1,2,3,4,5].find(i=>!helped.has(i));if(i===undefined){helped=new Set();i=0}helped.add(i);fav=Math.min(6,fav+1);o.used++;s.hp-=cfg.cost;s.bond[i]=Math.min(100,s.bond[i]+cfg.bond);guest=i;seat=(cfg.stay||1);if(helped.size===6&&allN<(cfg.all??1)){allN++;o.big=1}}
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
       if(!cfg.per||sheetN<cfg.per){sheetN++;const bb=byBond();let q=0;sheet={end:s.turn+cfg.calls.length,d:cfg.calls.map((n,j)=>{const m=bb.slice(q,q+n);q+=n;return n?{t:s.turn+j,m,k:smart?(top3.slice().sort((x,y)=>m.filter(i=>s.team[i].top[0]===y).length-m.filter(i=>s.team[i].top[0]===x).length)[0]):top3[Math.floor(rnd()*3)]}:null}).filter(Boolean)}}
       else sheet={end:99,d:[]};if(sheet.end===99)sheet.end=s.turn+1}
     const d=sheet.d.find(x=>x.t===s.turn);const nx=sheet.d.find(x=>x.t===s.turn+1);
     if(d&&!rest&&!play){mk.add=d.m;mk.stat=d.k;a={kind:'train',stat:d.k};o.used++}
     else if(rest||(smart&&nx&&frac<.5))a={kind:'rest'};else if(play)a={kind:'play'};else if(goCup)a={kind:'cup',id:cup.id};else a={kind:'train',stat:usual()};
   }else if(plan==='look'){ // 期に1回、3ターン先まで見る。gain>1 なら1日だけ「勝負」
     const pk=vw.period.key,left=vw.period.left;const val=t=>{const v=t===s.turn?vw:at({src:t});return K.map(k=>({k,n:v.cards['train:'+k].members.length,m:v.cards['train:'+k].mult||(1+v.cards['train:'+k].add)*(1+v.cards['train:'+k].tag)})).sort((x,y)=>smart?y.m-x.m:y.n-x.n||y.m-x.m)[0]};
     if(lookP!==pk&&!look&&left>=3&&(!smart||frac>.5||left<=4)){lookP=pk;const ts=[s.turn,s.turn+1,s.turn+2].map(t=>({t,...val(t)}));const best=ts.slice().sort((x,y)=>smart?y.m-x.m:y.n-x.n||y.m-x.m)[0];const worst=ts.slice().sort((x,y)=>x.m-y.m)[0];look={end:s.turn+2,best,worst,ts};o.used++}
     if(look&&s.turn>look.end)look=null;const isB=look&&look.best.t===s.turn;const L=look&&look.ts.find(x=>x.t===s.turn);
     if(isB&&!rest){a={kind:'train',stat:look.best.k};mk.mul=cfg.gain||1;if(cfg.nofail)mk.save=1}
     else if(rest||(smart&&look&&look.worst.t===s.turn&&frac<.65))a={kind:'rest'};else if(play||(smart&&look&&look.worst.t===s.turn&&s.stress>=40))a={kind:'play'};
     else if(goCup)a={kind:'cup',id:cup.id};else{a={kind:'train',stat:L?L.k:usual()};if(L&&cfg.each)mk.mul=cfg.each}
   }else if(plan==='own'){const cd=aid!=='atsu'?SUC.ax3Can(s):null;const ok=cd&&cd.ok;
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
       if(plan==='favor2'){if(seat>0){mk.add=[guest];const c=K.map(k=>({k,n:new Set([...vw.cards['train:'+k].members,guest]).size})).sort((x,y)=>y.n-x.n)[0];if(smart||rnd()<.6)a.stat=c.k;mk.stat=a.stat;seat--}
         if(o.big&&(!smart||frac>.4)){mk.add=byBond().slice(0,cfg.big||6);mk.stat=a.stat=top3[0];o.big=0}if((vw.cards['train:'+a.stat].fail||0)>.05&&fav>0)mk.save=1}
       if(plan==='book'){if(nTrain%3===2&&(smart||rnd()<.5)){mk.mul=cfg.mul;o.used++}}}
   }}
  if(a.kind==='train')nTrain++;
  s.mk=mk;let x=SUC.act(s,a);if(!x.out.ok){delete s.mk;x=SUC.act(s,{kind:'rest'})}s=x.state;delete s.mk;
  if(s.dsEv){const c=SUC.dscChoices(s);if(c.length){const p=c.map(x=>typeof x==='string'?x:x.key);s=SUC.dscChoose(s,p.includes('trust')?'trust':p[0]).state}}
  if(mk.save&&x.out.result==='ok'&&fav>0&&rnd()<.35)fav--;
  if(s.last){if(s.last.kind==='rest')o.rest++;if(s.last.kind==='train'){o.train++;if(s.last.res==='fail')o.fail++}}
  if(s.last&&['train','shugyo'].includes(s.last.kind))s=SUC.react(s,SUC.reactOf(s)?'praise':null).state;
  if(SUC.issaComes(s))s=SUC.issa(s,'none').state;s=SUC.endTurn(s).state;}
 s=SUC.autoPts(s).state;return{power:SUC.evaluate(s).power,...o}}
const [,,aid,plan,mode,cfg,n]=process.argv;const C=JSON.parse(cfg||'{}');const N=+n||10;const R=[];
for(const rk of['B','A'])for(const sp of SP)for(let i=1;i<=N;i++)R.push(run(sp,rk,aid,plan,mode==='上手',C,i));
const av=k=>R.reduce((t,x)=>t+(x[k]||0),0)/R.length;console.log([aid,plan,mode,cfg,Math.round(av('power')),'使',av('used').toFixed(1),'休',av('rest').toFixed(1),'練',av('train').toFixed(1),'失',av('fail').toFixed(2)].join('\t'));
