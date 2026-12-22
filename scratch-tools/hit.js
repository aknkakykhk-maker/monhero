window.__t=[];const K=BEAT_QUEST_FX_STAGE,r0=K.ready;let n=-1;const T=()=>Math.round(performance.now());let z=0;const P=(...a)=>window.__t.push(a.concat(T()-z));
K.ready=function(b){if(b.log.length!==n){n=b.log.length;z=performance.now();K.close();P('手放す');return false}return r0(b)};
const w=(o,k,name)=>{const f=o[k];if(!f)return;o[k]=function(...a){const t=performance.now();const v=f.apply(this,a);const d=performance.now()-t;if(d>=3)P(name,Math.round(d));return v}};
w(K,'start','始める');w(BATTLE_FX_BOOST,'open','面を開く');
const G=WebGLRenderingContext.prototype;for(const k of ['linkProgram','getProgramParameter','texImage2D','compileShader','getShaderParameter','drawElements'])w(G,k,k);
w(HTMLCanvasElement.prototype,'getContext','getContext');
new PerformanceObserver(l=>l.getEntries().forEach(e=>window.__t.push(['長い仕事',Math.round(e.duration),'@'+Math.round(e.startTime-z)]))).observe({entryTypes:['longtask']});
let lt=0;const F=(t)=>{if(lt&&t-lt>45)window.__t.push(['★コマの間',Math.round(t-lt),'終わり@'+Math.round(t-z),document.querySelector('.bqx-gate')?'待ち':'',document.querySelector('[data-beat-quest-scene]')?'場面':'']);lt=t;requestAnimationFrame(F)};requestAnimationFrame(F);
