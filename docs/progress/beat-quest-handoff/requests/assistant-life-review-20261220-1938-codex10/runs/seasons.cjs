'use strict';
// HOMEの季節抽選と、友情のアルバムでの再生は別々に調べる。
const {browser,boot}=require('./common.cjs'),path=require('node:path');
function datesAndTalks(){
 const date=d=>Date.parse(d+'T00:00:00+09:00');
 const dates={winter:['2026-12-01','2027-03-01'],christmas:['2026-12-20','2026-12-26'],newyear:['2027-01-01','2027-01-08']};
 const boundaries=Object.entries({...dates,leap:['2027-12-01','2028-03-01']}).map(([k,[a,b]])=>{
   const when=k==='leap'?'winter':k;
   const test=[date(a)-1,date(a),date(b)-1,date(b)].map(now=>assistantPeerWhenOk(when,{now}));
   return {k,a,b,test,ok:test.join(',')==='false,true,true,false'};
 });
 const st={...ASSISTANT_PEER_STORE.state,bond:{},daily:null,log:[],special:[],special2:[],quarrel:{pending:null,done:[]},talkDay:{day:'',home:0,other:0},lastShownAt:0,gen:null};
 const talks=assistantPeerTalkList().filter(t=>Object.keys(dates).includes(t.when));
 const records=talks.map(t=>{
   const [a,b]=dates[t.when].map(date);
   // 1回目の乱数でHOMEを通し、2回目で「今の様子」以外の台本へ。3回目で重みに沿って選ぶ。
   const draw=(now,r,metIds=t.pair)=>{
     const seq=[0,0.85,r];const rand=()=>seq.length?seq.shift():0.25;
     return assistantPeerPickTalk(st,{scene:'home',metIds,selectedId:t.pair[0],now,rand})?.talk?.id;
   };
   const at=(time,met)=>{for(let i=0;i<64;i++)if(draw(time,(i+0.5)/64,met)===t.id)return i;return -1};
   const result=[at(a-1),at(a),at(b-1),at(b),at(a,t.pair.slice(0,1))];
   const ok=result[0]===-1&&result[1]>=0&&result[2]>=0&&result[3]===-1&&result[4]===-1;
   const key=assistantPeerPairKey(...t.pair);
   if(result[1]>=0){assistantPeerAlbumAdd(t);assistantPeerAlbumAdd(t)}
   const added=(ASSISTANT_PEER_STORE.state.album?.[key]||[]).filter(id=>id===t.id).length;
   return {id:t.id,key,when:t.when,ok:ok&&added===1,added,result,lines:t.lines.map(l=>({who:assistantById(l.who).name,text:assistantPeerLineText(l,t)}))};
 });
 return {boundaries,records};
}
function read(){
 return {bond:ASSISTANT_PEER_STORE.state.bond,hold:JSON.parse(localStorage.getItem('mh_owned_items')||'{}'),seen:ASSISTANT_PEER_STORE.state.album,log:ASSISTANT_PEER_STORE.state.log.map(x=>x.id),watched:ASSISTANT_LIFE_STORE.state.life?.watched};
}
const norm=s=>(s||'').replace(/[\s\u200b\u2060\ufeff]/g,'').normalize('NFC');
async function check(b,w){
 const s=await boot(b,{w,out:path.resolve(process.env.OUT||__dirname,'season-'+w)});
 const {p,log,wait,tap,start,save,close,snapshot}=s;
 const visible=async sel=>p.locator(sel).first().isVisible();
 const icon='[data-assistant-life-icon="friends"]',all='[data-assistant-life-friends-all]',row='[data-assistant-peer-row]',exit='[data-assistant-life-scene-back]',back='[data-assistant-life-roomview-close]',ready='[data-assistant-life-scene-done]',line='[data-assistant-peer-line]',view='[data-assistant-peer-talk]';
 log.issues=[];log.shown=[];let at='';
 const requireOk=(flag,key,data)=>{if(!flag){log.issues.push({key,data});console.log('NG',w,key,JSON.stringify(data)?.slice(0,102))}};
 try{
  at='boot';await start();
  at='calendar';log.calendar=await p.evaluate(datesAndTalks);const {boundaries,records}=log.calendar;
  requireOk(boundaries.every(d=>d.ok),'日本時間の日付',boundaries);
  requireOk(records.length===12&&records.every(t=>t.ok),'季節の抽選と記録',records.filter(t=>!t.ok).map(t=>[t.id,t.result]));
  console.log(w,'seasonal',records.length,boundaries.filter(d=>d.ok).length);
  const first=new Set();
  log.before=await p.evaluate(read);
  for(const t of records){
   if(t.added!==1)continue;
   at=t.id+':friends';
   if(await visible(back))await tap(back);
   if(!await visible(all))await tap(icon);
   await wait(all);
   if(!log.shown.length)await snapshot('friends');
   await tap(all);await wait(row);
   await tap('[data-assistant-peer-more]',260);
   const n=await p.locator(row).count();
   requireOk(n===28,at+' 28組',n);
   if(!log.shown.length)await snapshot('all');
   at=t.id+':row';await tap('[data-assistant-peer-row="'+t.key+'"]');await wait('[data-assistant-peer-album="'+t.key+'"]');
   const replay='[data-assistant-peer-replay="'+t.id+'"]';
   if(!first.has(t.when))await snapshot('album-'+t.when);
   at=t.id+':replay';await tap(replay,320);await wait(view);
   for(let j=0;j<t.lines.length;j++){
     const ref=t.lines[j];at=t.id+':'+j;
     await wait(line);await p.waitForTimeout(100);
     const out=await p.locator(line).last().evaluate(e=>{
       const talk=e.closest('[data-assistant-peer-talk]'),range=document.createRange();
       range.selectNodeContents(e);const r=range.getBoundingClientRect(),rect=talk.getBoundingClientRect();
       const text=e.innerText,who=e.previousElementSibling?.innerText;
       return {id:talk.dataset.assistantPeerTalk,step:Number(talk.dataset.assistantPeerStep),who,text,rect:[r.x,r.y,r.width,r.height].map(Math.round),font:parseFloat(getComputedStyle(e).fontSize),
        visible:r.width>0&&r.height>0&&r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1&&r.bottom<=rect.bottom+1&&document.documentElement.scrollWidth<=innerWidth+1&&talk.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};
     });
     log.shown.push(out);
     requireOk(out.id===t.id&&out.step===j&&norm(out.text)===norm(ref.text)&&norm(out.who)===norm(ref.who)&&out.visible,at,[out,ref]);
     if(!first.has(t.when))await snapshot(t.when+'-'+j);
     await tap(p.locator(view).last(),290);
   }
   first.add(t.when);
   at=t.id+':end';
   await p.locator(ready).waitFor({state:'attached',timeout:4500});await tap(exit,480);
   if(await visible('[data-alu-result-next]'))await tap(p.locator('[data-alu-sheet-close]').last());
   save();console.log('read',w,t.id);
  }
  log.after=await p.evaluate(read);
  for(let key of Object.keys(log.before))requireOk(JSON.stringify(log.before[key])===JSON.stringify(log.after[key]),'回想で変わらない '+key,[log.before[key],log.after[key]]);
  requireOk(!log.errors.length&&!log.responses.length,'ページの例外と読込失敗',[log.errors,log.responses]);
  requireOk(log.shown.length===24,'全24行',log.shown.length);
  log.complete=true;
 }catch(e){log.failed={at,reason:e.stack?.slice(0,1700)};console.log('ERR',w,at,log.failed.reason.slice(0,270));await snapshot('stop').catch(()=>{})}
 finally{save();await close()}
 console.log('END',w,log.shown.length,log.issues.length,log.complete);
 if(!log.complete||log.issues.length)process.exitCode=1;
}
(async()=>{const b=await browser();try{for(const w of (process.env.WIDTHS||'320,390,844').split(','))await check(b,+w)}finally{await b.close()}})().catch(e=>{console.error(e.stack);process.exitCode=1});
