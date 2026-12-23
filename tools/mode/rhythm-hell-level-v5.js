// HELL の Lv. の測り方 v5(2026-12-22 社長「実際遊んでるのと難易度があってない」→ 一覧を見て「この並びでいい」)。
//
// 【分かったこと】遊んだ記録(4,158回・押す時刻のばらつきと見逃し。上手さの違いを引いた値)と突き合わせると、v3 はノーツの多い HELL を高く、
//   同じ手で空中と地上を行き来する HELL を低く出していた。行き来の割合を足すと、当てるのに使わない曲での順番の合い方が 0.52 → 0.67 になった。
//   調べた数字と道具: docs/progress/beat/chart-gen-v2-20261222/ ・ tools/mode/level-review/(枝 claude/chart-gen-v2-20261222)
// 【式】Lv. = √( v3 の Lv. × 記録に合わせた値 )。半分ずつなのは、記録に合わせた値だけだと動きすぎるため(Grievous Lady 64 → 116)。
//   記録に合わせた値 = exp(定数 + Σ 重み × 特徴)。係数は承認された一覧を出したときの物で固定する(計算し直すと1ずれる曲が出る)。
//   v3 から動かす幅は CAP まで(記録の無い譜面を式だけで大きく動かさない)
'use strict';
const V5=Object.freeze({base:.960,peak:.645,average:.179,sky:.339,handSwitch:7.532,scroll:.141,CAP:12,SWITCH_MS:600});

const centerOf=(n,shift)=>(n.type==='SLIDE'?Number(n.slidePoints[0].lane)+.5:(Number(n.subLane)+(Number(n.subLaneWidth)||2)/2)/2)+shift;
const skyOf=n=>Number(n.skyHeight)>0||(n.slidePoints||[]).some(p=>Number(p.sky??p.skyHeight)>0)?1:0;
// 空中のノーツの割合と、同じ手が600ms以内に空中⇔地上を行き来するノーツの割合。手は「近い方・空いている方」で決める
const hellFeatures=chart=>{
  const shift=(Number(chart.laneCount)||5)>=6?0:.5,notes=chart.notes.slice().sort((a,b)=>a.timeMs-b.timeMs);
  const hand={L:{t:-9e9,x:1.5,until:-1},R:{t:-9e9,x:4.5,until:-1}},last={L:0,R:0};let sky=0,handSwitch=0;
  for(const n of notes){const x=centerOf(n,shift),t=n.timeMs,s=skyOf(n);
    const cost=h=>{const o=hand[h];return Math.abs(x-o.x)*.6+(t-o.t<140?3*(1-(t-o.t)/140):0)+(o.until>t?9:0)+((h==='L'&&x>4)||(h==='R'&&x<2)?.8:0);};
    const h=cost('L')<=cost('R')?'L':'R',o=hand[h];
    if(t-o.t<V5.SWITCH_MS&&s!==last[h])handSwitch++;sky+=s;last[h]=s;
    o.t=n.endTimeMs||t;o.x=n.slidePoints?Number(n.slidePoints[n.slidePoints.length-1].lane)+.5+shift:x;o.until=n.endTimeMs||-1;}
  return {sky:sky/notes.length,handSwitch:handSwitch/notes.length,scroll:Array.isArray(chart.scrollChanges)&&chart.scrollChanges.length?1:0};
};
// strain … v1 の数え方の山と平均(chartStrain(chart,{formula:'v1'}))。base … v3 の Lv.
const hellLevelV5=(chart,{strain,base})=>{
  const f=hellFeatures(chart),measured=Math.exp(V5.base+V5.peak*Math.log(strain.peak)+V5.average*Math.log(strain.average)+V5.sky*f.sky+V5.handSwitch*f.handSwitch+V5.scroll*f.scroll);
  const mixed=Math.sqrt(base*measured);
  return {level:Math.max(1,Math.round(Math.max(base-V5.CAP,Math.min(base+V5.CAP,mixed)))),measured,features:f};
};
module.exports={V5,hellFeatures,hellLevelV5};
