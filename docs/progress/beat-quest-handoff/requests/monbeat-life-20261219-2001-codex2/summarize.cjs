// Pure example for a single build, platform and launch type. No file, database or network access.
'use strict';
const assert=require('node:assert/strict');
function life(stats){
  if(!Array.isArray(stats?.scr))return null;
  const text=stats.scr.at(-1);
  if(typeof text!=='string'||text.length>60)return null;
  const parts=text.match(/^\d+(?:\.\d)?:life1:g(\d{1,2}),m(\d{1,5}),h(\d{1,2}),p(\d{1,2}),e(\d{1,2}),u(\d{1,2}),r(\d{1,2}),q([012])$/);
  if(!parts)return null;
  const [g,m,h,p,e,u,r,q]=parts.slice(1).map(Number);
  if(g===0?m!==0:m<1000||m>60000)return null;
  return {g,m,h,p,e,u,r,q};
}
function summarize(rows){
  const totals={plays:0,known:0,unknown:0,groups:[]};
  const groups=new Map();
  for(const row of rows){
    if(!row||!row.stats||typeof row.stats!=='object'||row.stats.kind)continue;
    totals.plays++;
    const s=life(row.stats);
    if(!s){totals.unknown++;continue}
    totals.known++;
    const rotated=s.r>0,key=s.q+'-'+rotated;
    if(!groups.has(key)){
      const counts={q:s.q,rotated,plays:0,foreground:0,background:0,exception:0,longestMs:0};
      groups.set(key,counts);totals.groups.push(counts);
    }
    const x=groups.get(key);
    x.plays++;
    if(s.g)x.foreground++;
    if(s.h||s.p)x.background++;
    if(s.e||s.u)x.exception++;
    x.longestMs=Math.max(x.longestMs,s.m);
  }
  return totals;
}
module.exports={summarize};
if(require.main===module){
  const gap='17.5:life1:g2,m1501,h1,p1,e1,u1,r1,q2',clean='28:life1:g0,m0,h0,p0,e0,u0,r0,q0';
  const rows=[gap,clean,clean,gap.replace('m1501','m1'),gap.replace('q2','q3'),'0:play:start:demo'].map(line=>({stats:{scr:[line]}}));
  rows.push({stats:{}},{stats:{kind:'report'}},{stats:{kind:'stray'}});
  const result=summarize(rows);
  assert.deepEqual(result,{plays:7,known:3,unknown:4,groups:[
    {q:2,rotated:true,plays:1,foreground:1,background:1,exception:1,longestMs:1501},
    {q:0,rotated:false,plays:2,foreground:0,background:0,exception:0,longestMs:0}
  ]});
  console.log(JSON.stringify(result,null,2));
}
