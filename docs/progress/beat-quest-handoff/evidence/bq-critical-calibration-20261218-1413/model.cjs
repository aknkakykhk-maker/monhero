'use strict';
// 比較専用。モード外・UI・保存には渡さない。確定は生の判定数、スーパーはゲームの既存「オール」の意味。
function candidate({j,complete,all,atk=true,bonus=0,extra=0,expectedCount=undefined,boost=1.8,p50=.10,p80=.50}){
  const none={prob:0,coef:1,kind:'never'};
  if(!atk||!complete||!j||!Object.keys(j).every(k=>['MARVELOUS','EXCELLENT','GREAT','GOOD','BAD','MISS'].includes(k)))return none;
  const v=Object.values(j);
  if(v.some(x=>!Number.isSafeInteger(x)||x<0))return none;
  const n=v.reduce((p,a)=>p+a,0), m=j.MARVELOUS||0;
  if(!n||(expectedCount!==undefined&&(!Number.isSafeInteger(expectedCount)||expectedCount!==n))||2*m<n)return none;
  if(m===n&&all===true) return {prob:1,coef:boost,kind:'super'};
  if(100*m>=95*n)return {prob:1,coef:1.3+extra,kind:'crit'};
  const pct=100*m/n, base=pct<=80?p50+(p80-p50)*(pct-50)/30:p80+(1-p80)*(pct-80)/15;
  return {prob:Math.max(0,Math.min(.99,base+bonus)),coef:1.3+extra,kind:'roll'};
}
module.exports={candidate};
