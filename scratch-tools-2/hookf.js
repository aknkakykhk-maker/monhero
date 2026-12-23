// 1手ごとに、始める計算・空回し・最初の数コマにかかった時間を出す
window.__t=[];const w=(o,k,n)=>{const f=o[k];o[k]=function(...a){const t=performance.now();try{return f.apply(this,a)}finally{window.__t.push([n,Math.round(performance.now()-t)])}}};
w(BEAT_QUEST_FX_STAGE,'start','start');

const lt=new PerformanceObserver(l=>l.getEntries().forEach(e=>window.__t.push(['長い仕事@'+Math.round(e.startTime),Math.round(e.duration)])));lt.observe({entryTypes:['longtask']});
const g=HTMLCanvasElement.prototype.getContext;
const R=BATTLE_FX_BOOST.renderer;if(R)for(const k of ['actor','flush','begin','resize'])w(R,k,k);
const L=window.__t,p=L.push.bind(L);L.push=(x)=>{if(x[1]>=15)p([...x,Math.round(performance.now())])};

// 本物と同じく、場面が終わるたびに描く面を手放す(次の場面は、用意から始まる)
{let was=false;BEAT_QUEST_FX_STAGE.close();new MutationObserver(()=>{const on=!!document.querySelector('[data-beat-quest-scene],.bqx-gate');if(was&&!on)setTimeout(()=>{if(!document.querySelector('[data-beat-quest-scene],.bqx-gate'))BEAT_QUEST_FX_STAGE.close()},60);was=on}).observe(document.body,{childList:true,subtree:true});
const w0=BEAT_QUEST_FX_STAGE.waited;BEAT_QUEST_FX_STAGE.waited=function(ms){window.__t.push(['待ち',Math.max(15,Math.round(ms)),Math.round(performance.now())]);return w0(ms)}}
