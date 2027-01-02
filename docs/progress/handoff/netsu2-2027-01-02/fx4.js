await fresh(5);await until('ally');await calm();
await ev(()=>{window.__m='';window.__n=[0,0,0];for(const C of [window.WebGLRenderingContext,window.WebGL2RenderingContext])if(C)for(const k of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){const o=C.prototype[k];if(o)C.prototype[k]=function(...a){__n[0]++;if(__m==='描かない')return;return o.apply(this,a);};}
const raf=window.requestAnimationFrame.bind(window);let odd=0,Q=null;window.requestAnimationFrame=(f)=>{if(__m!=='半分')return raf(f);return raf(()=>raf(f));};
const ti=WebGLRenderingContext.prototype.texImage2D;for(const C of [window.WebGLRenderingContext,window.WebGL2RenderingContext])if(C)for(const k of ['texImage2D','texSubImage2D']){const o=C.prototype[k];C.prototype[k]=function(...a){__n[1]++;return o.apply(this,a);};}});
await T(300);await done(.9);await T(2600);
const one=async(n,m)=>{await until('ally');await calm();await ev((m)=>{window.__m=m;window.__n=[0,0,0];},m);await T(400);await stage(n,()=>done(0.9),2700);console.log('   描く命令・絵を送る',JSON.stringify(await ev(()=>{const r=__n;window.__m='';return r;})));};
for(const k of [1,2,3])for(const m of ['今','描かない','半分'])await one(m+k,m==='今'?'':m);
