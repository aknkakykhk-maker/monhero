// 第5章(第50話)で入れたLv1の1体が、共通経験値だけで何話で隊に追いつくか。案1の表。共通経験値は「1体分と同じ量」がたまる所: 修行・周回だけ(物語の初クリアではたまらない)
const {Q,base}=require('./life.js');const fs=require('fs');
const c1=L=>Math.round(base(L)*(L<=10?1:1+1.5*Math.sqrt((L-10)/10)));const lv=e=>{let l=1;while(e>=c1(l)){e-=c1(l);l++;}return l;};
const tg=t=>t<=10?1:t>=20?.5:1-.05*(t-10);
const go=({per=0,lap=0,rate=.8,join=50,storyShare=0,mul=1,bank0=true,useNew=true})=>{let A=0,B=0,S=0,hit5=null,hit0=null,log={};
 for(let n=1;n<=120;n++){if(n===join){B=0;if(!bank0)S=0;log.s0=Math.round(S);log.lvA=lv(A);}
  const g=base(n)*rate/.8;A+=g;S+=g*storyShare;if(n>=join&&useNew)B+=g;
  for(let k=0;k<per;k++){const L=lv(A),t=Math.max(1,Math.min(n+1,Math.round(L*1.05))),f=Math.max(.05,Math.min(1,1-.2*(L-t-2)));const e=base(t)*tg(t)*f*rate/.8;A+=e;S+=e*mul;if(n>=join&&useNew)B+=e;}
  for(let k=0;k<lap;k++){const L=lv(A),f=Math.max(.05,Math.min(1,1-.2*(L-n-2)));const e=base(n)*.25*f*rate/.8;A+=e;S+=e*mul;if(n>=join&&useNew)B+=e;}
  if(n>=join){B+=S;S=0;const top=lv(A);let l=lv(B);if(l>top){/* 隊の最高Lvまで */let cap=0;for(let i=1;i<top;i++)cap+=c1(i);S=B-cap;B=cap;l=top;}
   if(hit5===null&&l>=top-5)hit5=n-join;if(hit0===null&&l>=top-1)hit0=n-join;if([join,join+5,join+10].includes(n))log['n'+n]=l+'/'+top;}}
 return {hit5,hit0,...log};};
module.exports={go,c1,lv};
if(require.main===module){for(const bank0 of [true,false])for(const [per,lap] of [[0,0],[1,0],[3,0],[5,0],[0,3],[1,1]])console.log(bank0?'ためた分も使う':'第50話から数える','修行'+per,'周回'+lap,JSON.stringify(go({per,lap,bank0})));}
