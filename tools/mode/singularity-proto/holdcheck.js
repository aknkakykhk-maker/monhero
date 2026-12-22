// ホールドを「指を止めたまま」押さえ続けたら切れるか(全曲・縦横)。切れる = 帯の外に 120ms 以上
const fs=require('fs'),vm=require('vm');const ROOT=require('path').resolve(__dirname,'../../..');const src=fs.readFileSync(ROOT+'/monster-hero/data/rhythm-mode.js','utf8');const ctx={Object,Number,Math,JSON,Array,String,Date,Float32Array,Uint8Array,Map,Set,console};
vm.runInNewContext(src+`\nthis.out={RHYTHM_HELL_CHARTS,RHYTHM_DEMO_SONG_IDS,cam:rhythmSingularityCamera,mat:rhythmSingularityMatrix,onRoad:rhythmChartOnRoad,hasSky:rhythmChartHasSky,boundary:rhythmProjectBoundary,laneAt:rhythmLaneCoordinateAtPoint,held:rhythmHoldTrackedLane,margin:rhythmHoldTrackingMarginLanes,LINE:RHYTHM_JUDGMENT_LINE_Y,LIFT:RHYTHM_SKY_LIFT,lift:rhythmSkyLiftRatio};`,ctx);const o=ctx.out;
for(const s of [{n:'縦',w:390,h:797,g:.8,l:.25},{n:'横',w:844,h:390,g:.8,l:.39}]){o.LINE.ratio=s.g;o.LIFT.ratio=o.LIFT.base=s.l;let N=0,cut=0,cutF=0;const by={},kinds={};
 for(const id of o.RHYTHM_DEMO_SONG_IDS){const raw=o.RHYTHM_HELL_CHARTS[id];if(!raw)continue;const c=o.onRoad(raw);if(!o.hasSky(c.notes))continue;const cam=o.cam(id,c.notes,'strong',raw);
  for(const n of c.notes){if(n.type!=='HOLD')continue;const t0=n.timeMs,t1=(n.endTimeMs||t0)-100;if(t1<=t0)continue;N++;const sky=Number(n.skyHeight)>0;const M=t=>{const p=cam.at(t);return o.mat(p,s.w,s.h,s.g,p.free,s.l);};
   const pos=t=>{const h=o.held(n,t),x=o.boundary(h.center+.5,s.g)*s.w,y=(s.g-(sky?s.l:0))*s.h;return [x,y];};const m0=M(t0),[x0,y0]=pos(t0),X=m0[0]*x0+m0[2]*y0+m0[4],Y=m0[1]*x0+m0[3]*y0+m0[5];
   let off=0,mx=0;for(let t=t0;t<=t1;t+=16){const m=M(t),det=m[0]*m[3]-m[1]*m[2],a=X-m[4],b=Y-m[5],x=(m[3]*a-m[2]*b)/det,y=(-m[1]*a+m[0]*b)/det;const h=o.held(n,t),lim=h.half+o.margin(h.half*4);
    // 地上の帯だけレーンの座標で見る(空中は判定線の高さのまま x で)
    const v=o.laneAt(x,sky?s.g*s.h:y,{left:0,top:0,width:s.w,height:s.h,right:s.w,bottom:s.h}),q=sky?((x/s.w-o.boundary(0,s.g))/(o.boundary(6,s.g)-o.boundary(0,s.g))*6-.5):v;const bad=q===null||Math.abs(q-h.center)>lim;off=bad?off+16:0;mx=Math.max(mx,off);}
   if(mx>120){cut++;by[id]=(by[id]||0)+1;}}}
 console.log(s.n,'ホールド',N,'指を止めたままで切れる',cut,(cut/N*100).toFixed(1)+'%',Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,6).map(e=>e.join(':')).join(' '));}
