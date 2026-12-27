// reward.js: イベントと週間の報酬を、前の文(rhythmEventRewardText)と受け取りの計算(rhythmEventGiftRewards)で1行ずつ比べる。ROOT=<写し> OUT=<置き場> node reward.js
const L=require('../kensa-tools-51/lib');
(async()=>{const o=await L.start({view:{width:390,height:844}});await L.seed(o.ctx,5,{});const p=await o.ctx.newPage();await L.home(p,o.url);
 const r=await p.evaluate(()=>{const strip=s=>s.replace(/[^\d]/g,'');const out={events:0,rows:0,bad:[],mixed:[],weekly:null,part:0,safe:null};
  const nums=t=>t?t.split(' ／ ').map(x=>[x.replace(/×[\d,]+$/,'').replace(/^\S+\s/,'').trim(),Number(x.match(/×([\d,]+)$/)[1].replace(/,/g,''))]):[];
  const its=a=>a.map(i=>[rfRewardName(i),i.amount]);const key=a=>JSON.stringify(a.slice().sort());
  const walk=(ev,label)=>{out.events++;const seen=new Set();const go=(x,path)=>{if(!x||typeof x!=='object'||seen.has(x))return;seen.add(x);
     if(!Array.isArray(x)&&('psyche' in x||'count' in x||'gold' in x||'beatPoint' in x)){const isPart='plays' in x||'songs' in x||'heroProof' in x;const t=isPart?rhythmEventParticipationText(x):rhythmEventRewardText(x);const g=isPart?rhythmEventGiftRewards({event:ev,prizes:[],participation:x}):rhythmEventGiftRewards({event:ev,prizes:[{reward:x}]});out.rows++;if(isPart)out.part++;if(key(nums(t))!==key(its(g)))out.bad.push([label,path,t,JSON.stringify(its(g))]);return;}
     for(const k of Object.keys(x))go(x[k],path+'.'+k);};go(ev,'');};
  const all=[...RHYTHM_EVENTS.map(e=>[e,e.id]),[rhythmWeeklyEvent(Date.now()),'weekly']];out.per=[];
  for(const [e,l] of all){let w=null;try{w=rhythmEventWindow(e,l==='weekly'?rhythmWeekWindow?.(Date.now()):undefined);}catch(x){try{w=rhythmEventWindow(e);}catch(y){w=null;}}
   const ev=e&&w?{...e,startMs:w.startMs}:e;const divs=(typeof rhythmEventDivisions==='function'?rhythmEventDivisions(e):[{id:'total'}]);let n=0,bad=0;
   for(const d of divs)for(let r=1;r<=30;r++){const x=rhythmEventRewardForRank(e,d.id,r);if(!x)continue;n++;const t=rhythmEventRewardText(x),g=rhythmEventGiftRewards({event:ev,prizes:[{reward:x}]});if(key(nums(t))!==key(its(g))){bad++;if(out.bad.length<6)out.bad.push([l,d.id,r,t,JSON.stringify(its(g))]);}}
   const pt=rhythmEventParticipationReward(e);let pb=null;if(pt)pb=key(nums(rhythmEventParticipationText(pt)))===key(its(rhythmEventGiftRewards({event:ev,prizes:[],participation:pt})));out.per.push([l,'部門',divs.length,'順位の行',n,'違い',bad,'参加',pb,'始まり',w&&w.startMs]);}
  const V=(typeof rhythmWeeklyRewards!=='undefined')?1:0;const cs=getComputedStyle(document.documentElement);out.safe=['top','right','bottom','left'].map(k=>cs.getPropertyValue('--mh-sa-'+k));out.bad=out.bad.slice(0,8).concat(out.bad.length);return out;});
 console.log(JSON.stringify(r,null,1));process.exit(0);})().catch(e=>{console.log('ERR',e.message.slice(0,400));process.exit(1);});
