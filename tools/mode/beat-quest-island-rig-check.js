#!/usr/bin/env node
// 動く9体は足や支えた荷物を固定し、網目の反転と局所的な伸びを港と同じ基準で止める。
// 第30話は敵を波に置き換えるのでチェレの絵をこの網に載せない。
'use strict';
const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs'), vm = require('node:vm');
const read = n => fs.readFileSync(path.resolve(__dirname, '../../monster-hero/src/parts/39-beat-quest-'+n+'.jsx'), 'utf8');
const stage=read('island-stage'), look=read('foe-look');
const part=look.slice(look.indexOf('const beatQuestFoeEase'),look.indexOf('const BEAT_QUEST_FOE_GL'));
const include='...beatQuestIslandRigs(portRig, E, joint, tide, puff),';
const code=process.argv.includes('--source-only') ? part.slice(0,part.indexOf('  return {\n    // 波止'))+'  return {'+include+'};})();' : part;
const rigs=vm.runInNewContext(stage.slice(stage.indexOf('const beatQuestIslandRigs ='))+'\n'+code+'\nBEAT_QUEST_FOE_RIG');
assert.equal(rigs.island30,undefined);
const g=Number(look.match(/\bG = (\d+);/)[1]), unit=1000/g, grid=Array.from({length:(g+1)**2},()=>[0,0]);
assert(g>=40);
for(let no=21;no<=29;no++){
  const rig=rigs['island'+no];
  assert(rig?.port && rig.period>0,no);
  let areaMin=1,areaMax=1,lengthMin=1,lengthMax=1,moved=0;
  const check = (u,v,w)=>{
    const a=v[0]-u[0], b=v[1]-u[1], c=w[0]-u[0], d=w[1]-u[1];
    const area=(a*d-b*c)/(unit*unit);
    areaMin=Math.min(areaMin,area); areaMax=Math.max(areaMax,area);
    const x=Math.hypot(a,b)/unit, y=Math.hypot(c,d)/unit;
    lengthMin=Math.min(lengthMin,x,y);lengthMax=Math.max(lengthMax,x,y);
  };
  for(let k=0;k<60;k++)for(const charge of [0,.5,1]){
    const p=rig.pose(k*rig.period/60,{charge,weak:0,rage:0});
    for(let y=0;y<=g;y++)for(let x=0;x<=g;x++){
      const i=y*(g+1)+x, point=grid[i];
      point[0]=x*unit;point[1]=y*unit;
      rig.move(point,point[0],point[1],p);
      moved=Math.max(moved,Math.hypot(point[0]-x*unit,point[1]-y*unit));
      if(!x||!y)continue;
      check(grid[i-g-2],grid[i-g-1],grid[i-1]);check(point,grid[i-1],grid[i-g-1]);
    }
  }
  const stats=[areaMin,areaMax,lengthMin,lengthMax,moved].map(n=>n.toFixed(3)).join(' ');
  const ok=areaMin>.58 && areaMax<1.50 && lengthMin>.68 && lengthMax<1.42 && moved>8;
  if(!ok) process.exitCode=1;
  console.log(ok?'OK':'NG',no,stats);
}
