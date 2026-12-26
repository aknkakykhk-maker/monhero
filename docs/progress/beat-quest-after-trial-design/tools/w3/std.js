// 推奨の隊が持つ「その章でふつうに手に入る装備」(仮)と、推奨の総合力の案
const L=require('./life.js');const {Q,force,need,FORMS,expOfLv}=L;
const SET=['leather_vest','plain_charm','metronome','feather_charm'];
// [話, 装備ランク, レア度, 強化, 重ね, 防具の強化]
const ANCH=[[10,1,'N',5,0,0],[20,2,'U',5,1,2],[30,3,'U',5,2,3],[40,4,'U',6,3,3],[50,5,'U',6,4,4],[60,6,'U',7,5,4],[70,7,'U',7,5,4],[80,8,'U',7,5,5],[90,9,'U',8,5,5],[100,10,'U',8,5,5],[110,11,'U',8,5,5],[120,12,'U',8,5,5]];
const mk=(a,{dTier=0,dPlus=0,armor=true,rar=null,dDup=0}={},gear=true)=>{const [,t,r,p,d,gp]=a,tier=Math.max(1,Math.min(14,t+dTier)),R=rar||r,arms={};FORMS.forEach(f=>arms[f]={rarity:R,tier,plus:Math.max(0,p+dPlus),dup:Math.max(0,Math.min(6,d+dDup))});
 const wear=armor&&gear?[0,1,2].map(i=>{const it=SET.map((b,k)=>({from:'quest',...Q.beatQuestGcMake(b,R,tier,'bqa-s'+i+'-'+k,()=>.5),plus:Math.max(0,gp+dPlus)}));it.forEach(x=>{delete x.insc;});return {armor:it[0],acc:it.slice(1)};}):null;return {arms,wear};};
const cache=new Map();
const at=(n,lv,o={})=>{const key=n+'|'+lv+'|'+JSON.stringify(o);if(cache.has(key))return cache.get(key);let v;if(n<=10&&lv===n){v=need(n,3);if(o.armor!==false){const e=[10,10,10].map(x=>expOfLv(x)),g=mk(ANCH[0],{}),k=force(e,g.arms,g.wear,4,true)/need(10,3);v*=1+(k-1)*Math.max(0,(n-2)/8);}}else{const i=Math.max(0,Math.min(ANCH.length-2,Math.ceil(n/10)-2)),A=ANCH[i],B=ANCH[i+1],t=Math.max(0,Math.min(1,(n-A[0])/10)),e=[1,1,1].map(()=>expOfLv(lv));
  const fa=(()=>{const g=mk(A,i===0?{...o,dTier:0,dPlus:0,rar:null}:o,true);return force(e,g.arms,g.wear,4,!!g.wear);})(),fb=(()=>{const g=mk(B,o);return force(e,g.arms,g.wear,4,!!g.wear);})();v=fa+(fb-fa)*t;}cache.set(key,v);return v;};
const need2=(n)=>at(n,n);
module.exports={...L,ANCH,mk,at,need2,SET};
if(require.main===module){const ns=[10,15,20,25,30,40,50,60,70,80,90,100,110,120];
 const row=(nm,f)=>console.log(nm.padEnd(16),ns.map(n=>n+':'+f(n)).join(' '));
 row('今の推奨',n=>need(n,3));row('案(武器だけ)',n=>Math.round(at(n,n,{armor:false})));row('案(防具も)',n=>Math.round(need2(n)));
 row('案÷今 武器だけ',n=>(at(n,n,{armor:false})/need(n,3)).toFixed(2));row('案÷今 防具も',n=>(need2(n)/need(n,3)).toFixed(2));
 row('装備ランク+1',n=>(at(n,n,{dTier:1})/need2(n)).toFixed(3));row('装備ランク−1',n=>(at(n,n,{dTier:-1})/need2(n)).toFixed(3));row('強化+3',n=>(at(n,n,{dPlus:3})/need2(n)).toFixed(3));row('レア度エピック',n=>(at(n,n,{rar:'R'})/need2(n)).toFixed(3));
 row('1話ごとの伸び今%',n=>((need(n,3)/need(n-1,3)-1)*100).toFixed(1));row('1話ごとの伸び案%',n=>((need2(n)/need2(n-1)-1)*100).toFixed(1));
 for(const per of [0,1,3,5]){const m=JSON.parse(require('fs').readFileSync('m'+per+'.json'));row('修行'+per+' 今 比',n=>(m[n].f/need(n,3)).toFixed(2));row('修行'+per+' 案 比',n=>(m[n].f/need2(n)).toFixed(2));row('  防具なし 案(武器だけ)',n=>(m[n].f0/at(n,n,{armor:false})).toFixed(2));}
}
