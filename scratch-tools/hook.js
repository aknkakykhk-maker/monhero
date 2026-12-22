// 1手ごとに、始める計算・空回し・最初の数コマにかかった時間を出す
window.__t=[];const w=(o,k,n)=>{const f=o[k];o[k]=function(...a){const t=performance.now();try{return f.apply(this,a)}finally{window.__t.push([n,Math.round(performance.now()-t)])}}};
w(BEAT_QUEST_FX_STAGE,'start','start');

const lt=new PerformanceObserver(l=>l.getEntries().forEach(e=>window.__t.push(['長い仕事@'+Math.round(e.startTime),Math.round(e.duration)])));lt.observe({entryTypes:['longtask']});
const g=HTMLCanvasElement.prototype.getContext;
const R=BATTLE_FX_BOOST.renderer;if(R)for(const k of ['actor','flush','begin','resize'])w(R,k,k);
const L=window.__t,p=L.push.bind(L);L.push=(x)=>{if(x[1]>=15)p([...x,Math.round(performance.now())])};
